// The Windows observer and manual checks stay read-only. Only explicit
// SessionControl operations can write next-turn settings for a bound ID.
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {codexCli} from './quota.mjs';
import {SessionControl} from './SessionControl.mjs';
import {Sensor,efforts,validId,validModel,makeStatus} from './status.mjs';

const fail=errorCode=>({ok:false,errorCode});
const normalizedEffort=v=>v==='none'?'off':efforts.includes(v)?v:null;
const speed=v=>v==='fast15'?'fast':v;
const same=(sample,target)=>Object.entries(target).every(([k,v])=>k==='speed'?speed(sample.speed)===v:sample[k]===v);
const opaqueScope=s=>s.tab?'tab-'+s.tab:s.threadId?'thread-'+s.threadId:null;
const cleanTarget=t=>{
  if(!t||typeof t!=='object'||Array.isArray(t))return null;
  const keys=Object.keys(t);
  if(!keys.length||keys.some(k=>!['model','effort','speed'].includes(k)))return null;
  if(keys.includes('model')&&!validModel(t.model))return null;
  if(keys.includes('speed')&&!['fast','standard'].includes(t.speed))return null;
  if(keys.includes('effort')&&!efforts.includes(t.effort))return null;
  return Object.freeze({...t});
};
function catalog(result){
  if(!Array.isArray(result?.data))return fail('INVALID_REPLY');
  const models=[], seen=new Set();
  for(const m of result.data.slice(0,100)){
    if(!m||m.hidden||!validModel(m.id)||seen.has(m.id))continue;
    const list=Array.isArray(m.supportedReasoningEfforts)?m.supportedReasoningEfforts:[];
    const tiers=Array.isArray(m.serviceTiers)?m.serviceTiers:[];
    const names=list.map(e=>normalizedEffort(e?.reasoningEffort)).filter(Boolean);
    const speeds=tiers.map(t=>t?.id).filter(id=>['priority','fast','standard','default','ultrafast','flex'].includes(id));
    models.push({id:m.id,efforts:[...new Set(names)],tiers:[...new Set(speeds)]});
    seen.add(m.id);
  }
  return {ok:true,models,partial:!!result.nextCursor};
}
function metadata(result,id){
  const t=result?.thread;
  if(!validId(t?.id)||t.id.toLowerCase()!==id)return fail('MISMATCH');
  // Expose only validated scalar fields. Never keep the rest of the RPC
  // result, which can contain a path, preview, or other descriptive fields.
  return {ok:true,model:validModel(t.model)?t.model:null,effort:normalizedEffort(t.reasoningEffort)};
}

// A one-shot, independent stdio server. Its loaded threads and runtime status
// cannot attest to what the *desktop* is executing. No renderer-supplied method.
function probe(cli,id,signal,spawnProcess,timeout){
  if(!cli||signal.aborted)return Promise.resolve(fail(cli?'CANCELLED':'CLI_MISSING'));
  return new Promise(resolve=>{
    let child,lines,done=false,seq=1;
    function stop(){
      try{child?.stdin.end()}catch{}
      try{child?.kill()}catch{}
    }
    function finish(value){
      if(done)return;
      done=true;
      clearTimeout(timer);
      signal.removeEventListener('abort',abort);
      process.removeListener('exit',stop);
      lines?.close();
      stop();
      resolve(value);
    }
    const abort=()=>finish(fail('CANCELLED'));
    const unavailable=()=>finish(fail('UNAVAILABLE'));
    const timer=setTimeout(()=>finish(fail('TIMEOUT')),timeout);
    signal.addEventListener('abort',abort,{once:true});
    try{
      child=spawnProcess(cli,['app-server','--stdio'],{windowsHide:true,stdio:['pipe','pipe','ignore']});
    }catch{return finish(fail('CLI_MISSING'))}
    process.once('exit',stop);
    child.on('error',unavailable).on('close',unavailable);
    child.stdin.on('error',unavailable);
    child.stdout.on('error',unavailable);
    const send=data=>{if(!done)try{child.stdin.write(JSON.stringify(data)+'\n')}catch{unavailable()}};
    lines=createInterface({input:child.stdout});
    lines.on('line',line=>{
      if(done||line.length>2*1024*1024)return;
      let m;
      try{m=JSON.parse(line)}catch{return}
      if(m?.id!==seq || Object.hasOwn(m,'method'))return;
      if(m.error)return finish(fail(seq===1?'HANDSHAKE':id?'THREAD_UNAVAILABLE':'MODELS_UNAVAILABLE'));
      if(seq===1){
        if(!m.result?.userAgent)return finish(fail('HANDSHAKE'));
        seq=2;
        send({method:'initialized',params:{}});
        send(id?{id:2,method:'thread/read',params:{threadId:id,includeTurns:false}}:
                {id:2,method:'model/list',params:{includeHidden:false,limit:100}});
        return;
      }
      finish(id?metadata(m.result,id):catalog(m.result));
    });
    send({id:1,method:'initialize',params:{clientInfo:{name:'faust_dragon',title:'FAUST DRAGON',version:'2.0.0'}}});
  });
}

const EMPTY=Object.freeze({state:'connecting',via:null,effort:null,speed:null,speedVia:null,
  model:null,task:null,when:null,accelerated:false,activity:'unknown',resting:false,
  connected:false,tabKnown:false,threadKnown:false,sessionEpoch:0,canCheck:false,
  canWrite:false,nextTurn:false,pending:null,outcome:null,confirmed:false,pose:null});
export class CodexBridge {
  #control; #sensor; #closed=false; #started=false; #emit; #now; #scope=null; #thread=null;
  #clock; #idle=null; #live=EMPTY; #scan=null; #epoch=0; #signature='';
  #portrait=null; #quietSince=null;
  #pending=null; #outcome=null; #observed=null; #alarm; #abort=new AbortController();
  #jobs={}; #cli; #spawn; #probeMs; #waitMs; #idleMs;
  constructor(emit,{SensorClass=Sensor,now=Date.now,clock=globalThis,cli=codexCli,spawnProcess=spawn,
                    probeMs=16000,waitMs=60000,idleMs=3850,allowControl=()=>false,openLink=null}={}){
    this.#control=new SessionControl({
      cli,launch:spawnProcess,now,openLink,
      active:()=>this.#live.confirmed?this.#thread:null,
      epoch:()=>this.#epoch,
      canContinue:()=>!this.#closed&&!this.#pending&&allowControl()
    });
    this.#emit=emit;this.#now=now;this.#clock=clock;
    this.#cli=cli;this.#spawn=spawnProcess;this.#probeMs=probeMs;
    this.#waitMs=waitMs;this.#idleMs=idleMs;
    this.current=EMPTY;
    this.#sensor=new SensorClass(s=>this.#accept(s),{heartbeats:true});
  }
  start(){
    if(!this.#closed&&!this.#started){this.#started=true;this.#sensor.start()}
  }
  #publish(){
    if(this.#closed)return;
    const {when,...visible}=this.#live;
    const pending=this.#pending?Object.freeze({target:this.#pending.target,until:this.#pending.until}):null;
    const status={...visible,pending,outcome:this.#outcome};
    const signature=JSON.stringify(status);
    if(signature===this.#signature)return;
    this.#signature=signature;
    this.current=Object.freeze({...status,when});
    this.#emit(this.current);
  }
  #finish(outcome){
    this.#clock.clearTimeout(this.#alarm);
    if(this.#pending)this.#observed=this.#pending.target;
    this.#pending=null;
    this.#outcome=outcome;
    if(outcome!=='matched'&&outcome!=='unchanged')this.#observed=null;
  }
  // Presentation only. No control, verification or quota code consumes this.
  // A missing toolbar cannot confirm either completion or the current speed.
  #appearance(s,confirmed,activity,now){
    const old=this.#portrait;
    const sameTab=s.tab&&s.tab===old?.tab;
    const sameThread=s.threadId&&s.threadId===old?.thread;
    // A toolbar rebuild can briefly expose zero or two candidates. Freeze
    // artwork only; the verification state is revoked on the first lost read.
    if(old?.busy && (this.#live.confirmed||this.#live.pose?.source==='gap') &&
       ['unavailable','ambiguous'].includes(s.state)){
      this.#quietSince??=now;
      if(now>=this.#quietSince&&now-this.#quietSince<5000){
        return Object.freeze({effort:old.effort,model:old.model,rest:false,
          wait:old.wait,boost:old.boost,source:'gap'});
      }
    }
    if(old && (
      (s.tab&&!sameTab&&(old.tab||!sameThread)) || (s.threadId&&!sameThread) ||
      (s.state==='live' && !sameTab&&!sameThread && (old.tab||old.thread)) ||
      (this.#live.state==='closed' && s.state!=='closed') ||
      ['unavailable','ambiguous'].includes(s.state)
    )){
      this.#portrait=null;this.#quietSince=null;
    }
    if(confirmed){
      const previous=this.#portrait;
      const keep=previous?.rest===true && (activity==='settling'||activity==='unknown');
      const busy=['working','tool','approval'].includes(activity)||
        (previous?.busy===true&&['unknown','settling'].includes(activity));
      this.#portrait={tab:s.tab,thread:s.threadId,effort:s.effort,model:s.model,busy,rest:activity==='rest'||keep,
        boost:s.accelerated,wait:activity==='approval'};
      this.#quietSince=null;
      return keep?Object.freeze({effort:s.effort,model:s.model,rest:true,source:'held'}):null;
    }
    let last=this.#portrait;
    const menu=s.state==='live' && (s.via==='slider'||s.menu);
    if(menu){
      if(!last||last.hint||(!sameTab&&!sameThread))return null;
      return Object.freeze({effort:last.effort,model:last.model,rest:last.rest,
        boost:last.boost,wait:last.wait,source:'menu'});
    }
    if(!['minimized','no-label','closed'].includes(s.state))return null;
    // A single label can be read even at startup with the window minimized.
    // Use it for artwork only. Never turn it into a confirmed session.
    const hint=s.state==='minimized'&&s.via==='minimized'&&s.effort;
    if(hint&&(!last||hint!==last.effort||(s.model&&s.model!==last.model))){
      this.#portrait=last={effort:hint,model:s.model||last?.model,rest:true,hint:true};
    }
    if(!last)return null;
    if(this.#quietSince===null||now<this.#quietSince)this.#quietSince=now;
    // On a visible, still selected working tab, absence of a label is
    // not an idle signal. Wait for a fresh Ready reading or minimization.
    if(s.state==='no-label'&&last.busy&&(sameTab||sameThread)){
      return Object.freeze({effort:last.effort,model:last.model,rest:false,
        wait:last.wait,boost:last.boost,source:'gap'});
    }
    if(s.state==='closed'||now-this.#quietSince>=this.#idleMs)last.rest=true;
    if(last.rest)last.busy=false;
    return Object.freeze({effort:last.effort,model:last.model,rest:last.rest,
      source:hint||last.hint?'minimized':'previous'});
  }
  #accept(sample){
    if(this.#closed)return;
    const now=this.#now();
    const s=makeStatus(sample,{},null,now);
    const connected=s.state==='live' && !!s.effort;
    const scope=connected?opaqueScope(s):null;
    const switched=connected && (scope!==this.#scope || this.#thread!==s.threadId);
    if(connected&&(!this.#live.connected||switched))this.#epoch++;
    if(switched||!connected){
      this.#idle=null;
      if(this.#pending)this.#finish(switched&&scope?'switched':'disconnected');
      else if(this.#observed)this.#finish(null);
    }
    this.#scope=scope;this.#thread=connected?s.threadId:null;this.#scan=s.scan;
    const confirmed=connected&&s.via==='composer'&&!s.menu;
    const canCheck=!!(confirmed&&scope&&s.scan);
    // Idle must survive multiple fresh toolbar scans. Repeated messages from
    // an old control or a stalled reader do not count as new observations.
    let activity='unknown';
    if(!connected&&['closed','unavailable'].includes(s.state))activity='offline';
    if(s.task==='idle' && confirmed && s.scan){
      if(!this.#idle||now<this.#idle.since)this.#idle={since:now,scan:s.scan};
      activity=s.scan>this.#idle.scan && now-this.#idle.since>=this.#idleMs?'rest':'settling';
    }else{
      this.#idle=null;
      if(s.task==='active')activity='working';
      if(s.task==='tool'||s.task==='approval')activity=s.task;
    }
    this.#live={
      state:s.state,via:s.via,effort:s.effort,model:s.model,speed:s.speed,speedVia:s.speedVia,when:s.when,
      accelerated:s.accelerated,task:s.task,activity,connected,confirmed,resting:activity==='rest',
      pose:this.#appearance(s,confirmed,activity,now),
      tabKnown:connected&&!!s.tab,threadKnown:connected&&!!s.threadId,sessionEpoch:this.#epoch,canCheck,canWrite:false,
      nextTurn:['active','tool','approval'].includes(s.task)
    };
    const q=this.#pending;
    if(q){
      if(now>=q.until || now<q.start)this.#finish('timeout');
      else if(!canCheck||!same(s,q.target))q.seen=null;
      else if(s.scan>q.initial){
        if(!q.seen)q.seen={scan:s.scan,at:now};
        else if(s.scan>q.seen.scan&&now-q.seen.at>=350)this.#finish('matched');
      }
    }else if(this.#observed && !same(s,this.#observed))this.#finish(null);
    this.#publish();
  }
  // Begin manual verification only. Return codes describe the local check,
  // never success or failure of a model/effort change request to Codex.
  request(input){
    if(this.#closed)return {ok:false,code:'CLOSED'};
    const target=cleanTarget(input);
    if(!target)return {ok:false,code:'INVALID_TARGET'};
    if(this.#pending)return {ok:false,code:'PENDING'};
    if(!this.#live.canCheck)return {ok:false,code:'UNAVAILABLE'};
    this.#finish(null);
    if(same(this.#live,target)){
      this.#observed=target;this.#outcome='unchanged';this.#publish();
      return {ok:true,code:'UNCHANGED'};
    }
    const start=this.#now();
    const q=this.#pending={target,start,until:start+this.#waitMs,initial:this.#scan,seen:null};
    this.#alarm=this.#clock.setTimeout(()=>{
      if(this.#pending===q){this.#finish('timeout');this.#publish()}
    },this.#waitMs);
    this.#alarm?.unref?.();
    this.#publish();
    return {ok:true,code:'WAITING'};
  }
  cancel(){
    if(this.#closed)return;
    this.#finish(this.#pending?'cancelled':null);
    this.#publish();
  }
  async #read(id){
    try{return await probe(await this.#cli(),id,this.#abort.signal,this.#spawn,this.#probeMs)}
    catch{return fail('UNAVAILABLE')}
  }
  models(){
    if(this.#closed)return Promise.resolve({...fail('CLOSED'),models:[]});
    if(!this.#jobs.models)this.#jobs.models=this.#read(null)
      .then(q=>q.ok?q:{...q,models:[]})
      .finally(()=>{this.#jobs.models=null});
    return this.#jobs.models;
  }
  async verifyLink(url){
    if(this.#closed)return fail('CLOSED');
    if(this.#jobs.link)return fail('BUSY');
    const token=typeof url==='string'&&url.length<100&&/^codex:\/\/threads\/([a-f0-9-]{36})$/i.exec(url.trim());
    if(!token||!validId(token[1]))return fail('INVALID_LINK');
    const id=token[1].toLowerCase(),epoch=this.#epoch;
    const observed=this.#thread===id && this.#live.confirmed;
    this.#jobs.link=true;
    try{
      const data=await this.#read(id);
      if(!data.ok)return data;
      const active=observed&&this.#thread===id&&this.#live.confirmed&&epoch===this.#epoch;
      return {...data,foreground:active?true:null};
    }finally{this.#jobs.link=false}
  }
  connectSettings(payload){return this.#control.connect(payload)}
  changeSettings(payload){return this.#control.change(payload)}
  openSettingsTarget(ticket){return this.#control.open(ticket)}
  clearSettings(){this.#control.clear()}
  close(){
    if(this.#closed)return;
    this.#control.close();
    this.#closed=true;this.#finish(null);this.#abort.abort();
    this.#scope=this.#thread=this.#idle=this.#portrait=this.#quietSince=null;
    this.#sensor.close();
  }
}
