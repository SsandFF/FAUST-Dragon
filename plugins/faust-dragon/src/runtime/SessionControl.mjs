// Official Codex app-server transport. Only next-turn settings; never create,
// steer or interrupt a conversation. Never expose a procedure name to the UI.
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {validId,validModel} from './status.mjs';
import {codexCli} from './quota.mjs';

const steps=['low','medium','high','xhigh','max','ultra','persistent'];
const speeds=['standard','fast'];
const scopes=['shared','released'];
const reject=code=>Object.assign(new Error(code),{reason:code});
function requireValue(x,code){if(!x)throw reject(code)}
function linkId(link){
  const parsed=typeof link==='string'&&link.length<=99&&/^codex:\/\/threads\/([0-9a-f-]{36})$/i.exec(link.trim());
  return parsed&&validId(parsed[1])?parsed[1].toLowerCase():null
}
function fromError(error){
  const msg=String(error?.message||'');
  if(/active writer|write[r ]+lock|in use by another|already locked/i.test(msg))return 'OCCUPIED';
  if(/not loaded|thread not found|no rollout found|not persisted/i.test(msg))return 'NOT_LOADED';
  if(error?.code===-32601||/experimentalApi|unknown method/i.test(msg))return 'UNSUPPORTED';
  return 'REJECTED'
}
function protocol(cli,scope,signal,launch,timeout){
 const shared=scope==='shared',connectError=shared?'NO_PROXY':'NO_SERVER';
 const io=launch(cli,['app-server',shared?'proxy':'--stdio'],{windowsHide:true,stdio:['pipe','pipe','ignore']});
 const lines=createInterface({input:io.stdout});
 const pending=new Map();
 let stopped=false,seq=0;
 const lost=()=>close(connectError);
 const stop=()=>close('CANCELLED');
 function close(code='CLOSED'){
  if(stopped)return;
  stopped=true;
  signal.removeEventListener('abort',stop);
  process.removeListener('exit',stop);
  for(const p of pending.values()){clearTimeout(p.timer);p.fail(reject(code))}
  pending.clear();
  lines.close();
  try{io.stdin.end()}catch{}
  try{io.kill()}catch{}
 }
 signal.addEventListener('abort',stop,{once:true});
 process.once('exit',stop);
 io.once('error',lost).once('close',lost);
 io.stdin.on('error',lost);io.stdout.on('error',lost);
 lines.on('line',s=>{
   if(stopped||s.length>8*1024*1024)return;
   let msg;try{msg=JSON.parse(s)}catch{return}
   // Ignore notifications, unsolicited prompts, and requests with colliding IDs.
   if(!msg||Object.hasOwn(msg,'method')||!pending.has(msg.id))return;
   const p=pending.get(msg.id);pending.delete(msg.id);clearTimeout(p.timer);
   if(msg.error)p.fail(reject(fromError(msg.error)));
   else if(!msg.result||typeof msg.result!=='object')p.fail(reject('BAD_REPLY'));
   else p.done(msg.result)
 });
 function call(method,params){
  return new Promise((done,fail)=>{
    if(stopped||signal.aborted)return fail(reject('CLOSED'));
    const id=++seq;
    const timer=setTimeout(()=>close('TIMEOUT'),timeout);
    pending.set(id,{done,fail,timer});
    io.stdin.write(JSON.stringify({id,method,params})+'\n')
  })
 }
 return {call,close,async init(){
  const init=await call('initialize',{clientInfo:{name:'faust_dragon',title:'FAUST Dragon',version:'2.1.0'},capabilities:{experimentalApi:true}});
  requireValue(init.userAgent,'NO_SERVER');
  io.stdin.write('{"method":"initialized"}\n')
 }};
}
function summary(r,id){
 const t=r?.thread;
 requireValue(t?.id===id&&!t.parentThreadId&&!t.attachedToThreadId&&!t.ephemeral,'WRONG_THREAD');
 requireValue(!t.turns?.length,'BAD_REPLY');
 requireValue(validModel(t.model),'MODEL_UNKNOWN');
 return {model:t.model,status:t.status?.type,effort:steps.includes(t.reasoningEffort)?t.reasoningEffort:null}
}
function settings(r,id){
 const s=summary(r,id);
 requireValue(s.model===r.model,'CHANGED');
 const effort=steps.includes(r.reasoningEffort)?r.reasoningEffort:s.effort;
 requireValue(!s.effort||s.effort===effort,'CHANGED');
 const tier=r.serviceTier;
 const speed=tier==='priority'||tier==='fast'?'fast':tier==='default'||tier==='standard'?'standard':
     tier==null?null:'other';
 return {...s,effort,speed}
}
function capabilities(result,id){
 const model=result?.data?.find(m=>m.id===id&&!m.hidden);
 requireValue(model&&Array.isArray(model.supportedReasoningEfforts),'MODEL_UNKNOWN');
 const allowed=steps.filter(e=>model.supportedReasoningEfforts.some(a=>a.reasoningEffort===e));
 const tier=['priority','fast'].find(name=>model.serviceTiers?.some(a=>a.id===name));
 requireValue(allowed.length,'UNSUPPORTED');
 return {allowed,tier}
}
function same(a,b){return a.model===b.model&&a.effort===b.effort&&a.speed===b.speed}
const bad=code=>({ok:false,code});
export class SessionControl{
 #cli;#launch;#now;#timeout;#ticket=0;#bound=null;#pending=false;#closed=false;
 #abort=new AbortController();#active;#canContinue;#epoch;#open;
 constructor({cli=codexCli,launch=spawn,timeout=7800,now=Date.now,active=()=>null,epoch=()=>0,openLink=null,canContinue=()=>true}={}){
   this.#cli=cli;this.#launch=launch;this.#timeout=timeout;this.#now=now;
   this.#open=openLink;this.#active=active;this.#epoch=epoch;this.#canContinue=canContinue;
 }
 clear(){
   ++this.#ticket;this.#bound=null
 }
 close(){
   this.#closed=true;this.clear();this.#abort.abort()
 }
 async connect(input={}){
   if(this.#pending)return bad('BUSY');
   this.clear();
   if(!input||!scopes.includes(input.scope))return bad('INVALID');
   const tracked=input.scope==='shared'&&input.url==='';
   const id=tracked?this.#active():linkId(input.url);
   if(!validId(id))return bad(tracked?'NEED_LINK':'INVALID_LINK');
   return this.#operate({id,scope:input.scope,tracked,epoch:this.#epoch(),ticket:this.#ticket},null);
 }
 async open(ticket){
   if(this.#pending)return bad('BUSY');
   const b=this.#bound;
   if(!b||ticket!==b.ticket||b.scope!=='released'||!this.#open||this.#now()<b.at||this.#now()-b.at>600000)return bad('EXPIRED');
   try{
     this.#guard(b);
     this.clear();
     // Only a user-clicked, bound, validated technical link can be opened.
     await this.#open('codex://threads/'+b.id);
     return {ok:true,code:'OPEN_SENT'}
   }catch{return bad('OPEN_FAILED')}
 }
 async change(input){
   if(this.#pending)return bad('BUSY');
   const b=this.#bound;
   if(!b||!input||b.ticket!==input.ticket)return bad('EXPIRED');
   if(this.#now()<b.at||this.#now()-b.at>600000){this.clear();return bad('EXPIRED')}
   const {key,value}=input;
   if(Object.keys(input).length!==3||!(key==='effort'&&b.state.allowed.includes(value)||
     key==='speed'&&speeds.includes(value)&&(b.state.fast||value==='standard'&&b.state.speed==='fast')))return bad('INVALID');
   return this.#operate(b,{key,value});
 }
 #guard(b){
   requireValue(!this.#closed&&b.ticket===this.#ticket&&this.#canContinue(),'CANCELLED');
   if(b.scope==='shared')requireValue(this.#epoch()===b.epoch&&(!this.#active()||this.#active()===b.id),'WRONG_THREAD');
   requireValue(!b.tracked||this.#active()===b.id,'WRONG_THREAD');
   if(b.scope==='released')requireValue(this.#active()!==b.id,'OCCUPIED')
 }
 async #operate(b,patch){
   this.#pending=true;
   const {id,scope}=b,threadId=id;
   let io,attached=false,sent=false,ack=false;
   const release=async()=>{
     if(!attached)return;
     attached=false;
     const result=await io.call('thread/unsubscribe',{threadId});
     requireValue(['unsubscribed','notSubscribed','notLoaded'].includes(result.status),'UNRELEASED')
   };
   try{
     this.#guard(b);
     const cli=await this.#cli();requireValue(cli,'CLI_MISSING');
     this.#guard(b);
     io=protocol(cli,scope,this.#abort.signal,this.#launch,this.#timeout);
     await io.init();
     const read=async()=>summary(await io.call('thread/read',{threadId,includeTurns:false}),id);
     const initial=await read();
     if(scope==='shared')requireValue(['active','idle'].includes(initial.status),'NOT_SHARED');
     else requireValue(initial.status==='notLoaded','OCCUPIED');
     const cap=capabilities(await io.call('model/list',{limit:100,includeHidden:false}),initial.model);
     this.#guard(b);
     // Attach to this exact existing conversation. The isolated transport
     // must acquire the server's writer lease. Never steal or bypass a lock.
     const snapshot=async()=>{
       const response=await io.call('thread/resume',{threadId,excludeTurns:true});
       attached=true;
       const snap=settings(response,id);
       requireValue(snap.model===initial.model,'CHANGED');
       requireValue(snap.status==='idle'||scope==='shared'&&snap.status==='active','OCCUPIED');
       return snap;
     };
     let current=await snapshot();
     let outcome='BOUND';
     this.#guard(b);
     if(patch){
       const {key,value}=patch;
       requireValue(same(current,b.state),'CHANGED');
       if(key==='effort')requireValue(cap.allowed.includes(value),'UNSUPPORTED');
       if(key==='speed'&&value==='fast')requireValue(cap.tier,'UNSUPPORTED');
       if(current[key]===value)outcome='UNCHANGED';
       else{
         const changed=key==='speed'?{serviceTier:value==='fast'?cap.tier:'default'}:{effort:value};
         this.#guard(b);
         sent=true;
         await io.call('thread/settings/update',{threadId,...changed});
         ack=true;
         // An empty ACK is insufficient. Fetch effective settings and check the
         // independent thread metadata before showing any "saved" message.
         const verify=await snapshot();
         const check=await read();
         requireValue(same({...current,[key]:value},verify)&&check.model===verify.model&&
            (!verify.effort||check.effort===verify.effort),'UNCONFIRMED');
         current=verify;outcome='APPLIED';
       }
     }
     await release();
     this.#guard(b);
     // In released mode verify durability, including the tier that is
     // missing from thread/read. The second process never sends a write.
     if(ack&&scope==='released'){
       io.close();
       io=protocol(cli,scope,this.#abort.signal,this.#launch,this.#timeout);
       await io.init();
       const disk=await read();
       requireValue(disk.status==='notLoaded'&&disk.model===current.model&&(!current.effort||disk.effort===current.effort),'UNCONFIRMED');
       this.#guard(b);
       const reopened=await snapshot();
       requireValue(same(reopened,current),'UNCONFIRMED');
       await release();
       this.#guard(b)
     }
     const state={...current,allowed:cap.allowed,fast:!!cap.tier};
     const ticket=++this.#ticket;
     this.#bound={...b,state,ticket,at:this.#now()};
     return {ok:true,code:outcome,ticket,scope,tail:id.slice(-8),...state}
   }catch(e){
     this.clear();
     if(ack||sent&&!['REJECTED','UNSUPPORTED','OCCUPIED','NOT_LOADED'].includes(e?.reason))return bad('UNCONFIRMED');
     return bad(e?.reason||'NO_SERVER')
   }finally{
     try{await release()}catch{}
     io?.close();this.#pending=false
   }
 }
}
