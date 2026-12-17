// Deliberately isolated observations. These do not assert an actual desktop change.
import test from 'node:test';
import assert from 'node:assert/strict';
import {PassThrough} from 'node:stream';
import {EventEmitter} from 'node:events';
import {CodexBridge} from '../src/runtime/CodexBridge.mjs';

const tab='aaaabbbbccccdddd',other='1111222233334444',uuid='00000000-0000-4000-b000-000000000001';
const url='codex://threads/'+uuid;
const model='gpt-6.3-astra',base={state:'live',via:'composer',effort:'high',model,task:'active',tab};
function harness(options={}){
  let report,scan=0,now=100000,starts=0,ends=0;
  const events=[],alarms=new Map();
  const clock={
    clearTimeout(id){alarms.delete(id)},
    setTimeout(fn,ms){const token={};alarms.set(token,{fn,time:now+ms});return token}
  };
  class Fixture{
    constructor(emit,{heartbeats}){report=emit;assert.equal(heartbeats,true)}
    start(){starts++}
    close(){ends++}
  }
  const b=new CodexBridge(s=>events.push(s),{SensorClass:Fixture,now:()=>now,clock,...options});
  const tick=dt=>{
    now+=dt;
    for(const [k,{fn,time}] of alarms)if(time<=now){alarms.delete(k);fn()}
  };
  const send=(patch={},dt=750)=>{
    tick(dt);report({...base,scan:++scan,...patch});return b.current;
  };
  return {b,events,tick,send,alarms,counts:()=>[starts,ends]};
}
test('only a change of observations emits a fresh snapshot, no raw identifiers',()=>{
  const {b,events,send,counts}=harness();
  b.start();b.start();
  const s=send({threadId:uuid});
  assert.equal(s.canWrite,false);assert.equal(s.canCheck,true);
  assert.equal(s.threadKnown,true);assert.equal(s.tabKnown,true);
  assert.equal(s.activity,'working');assert.equal(s.nextTurn,true);
  assert.equal(s.speed,null);assert.equal(s.speedVia,null);
  for(let i=0;i<120;i++)send({threadId:uuid,privateText:'hidden'});
  assert.equal(events.length,1);
  const value=JSON.stringify({events,b});
  for(const forbidden of [uuid,tab,'hidden'])assert.ok(!value.includes(forbidden));
  b.close();b.close();b.start();send();
  assert.deepEqual(counts(),[1,1]);assert.equal(events.length,1);
  assert.equal(b.request({effort:'low'}).code,'CLOSED');
});
test('manual verification does not submit input, assume speed, or change a task',()=>{
  const {b,send}=harness({cli:()=>{assert.fail('manual verification never invokes app-server')}});
  send();
  const target={model,effort:'persistent',speed:'fast'};
  assert.deepEqual(b.request(target),{ok:true,code:'WAITING'});
  assert.equal(b.current.effort,'high');assert.equal(b.current.speed,null);
  assert.equal(b.current.accelerated,false);assert.equal(b.current.task,'active');
  target.effort='low';assert.equal(b.current.pending.target.effort,'persistent');
  assert.equal(b.request({effort:'max'}).code,'PENDING');
  const next={effort:'persistent',speed:'fast15'};
  send({...next,via:'slider'});send({...next,via:'slider'});
  assert.equal(b.current.confirmed,false);assert.equal(b.current.outcome,null);
  send({...next,menu:true});send({...next,menu:true});
  assert.equal(b.current.outcome,null);
  send({effort:'persistent'});send({effort:'persistent'});
  assert.equal(b.current.outcome,null);
  send(next);send({...next,scan:8});
  assert.equal(b.current.outcome,null);
  const s=send({...next,speed:'fast'});
  assert.equal(s.outcome,'matched');assert.equal(s.pending,null);
  assert.equal(s.accelerated,true);assert.equal(s.nextTurn,true);
  assert.equal(send({...next,speed:'other'}).outcome,null);
  assert.equal(b.current.accelerated,false);assert.equal(b.current.speed,'other');
  b.close();
});
test('stale and transient scans cannot complete a manual check',()=>{
  const {b,send}=harness();
  send();b.request({effort:'medium'});
  for(let i=0;i<4;i++)send({scan:1,effort:'medium'});
  assert.ok(b.current.pending);
  send({effort:'medium'});send({effort:'medium'},100);
  assert.ok(b.current.pending);
  send();send({effort:'medium'});assert.ok(b.current.pending);
  send({effort:'medium'});assert.equal(b.current.outcome,'matched');
  assert.equal(b.request({effort:'medium'}).code,'UNCHANGED');
  assert.equal(b.current.outcome,'unchanged');assert.equal(b.current.pending,null);
});
test('new tabs and identity changes invalidate checks even if the setting matches',()=>{
  for(const change of [{tab:other},{threadId:uuid},{tab:null}]){
    const {b,send}=harness();const a=send();
    b.request({speed:'standard'});send({speed:'standard'});
    const next=send({...change,speed:'standard'});
    assert.notEqual(next.sessionEpoch,a.sessionEpoch);
    assert.equal(next.pending,null);
    assert.equal(next.outcome,change.tab===null?'disconnected':'switched');
  }
});
test('connection loss, ambiguity, and minimize cancel pending checks and invalidate live readings',()=>{
  for(const state of ['closed','no-label','ambiguous','unavailable','minimized']){
    const {b,send}=harness();const a=send({speed:'fast'});
    b.request({effort:'max'});
    const s=send({state});
    assert.equal(s.connected,false);assert.equal(s.confirmed,false);
    assert.equal(s.pending,null);assert.equal(s.outcome,'disconnected');
    assert.equal(s.speed,null);assert.equal(s.task,null);
    assert.equal(s.resting,false);assert.equal(s.canCheck,false);
    const c=send();
    assert.ok(c.sessionEpoch>a.sessionEpoch);
    assert.equal(c.connected,true);assert.equal(c.canCheck,true);
  }
});
test('manual checks require a tagged input bar and well-formed targets only',()=>{
  const {b,send}=harness();
  for(const q of [null,[],{},{speed:'priority'},{model:'bad/path'},{effort:[]},
    {effort:'max',session:uuid},{speed:'1.5×'},{threadId:uuid}]){
    assert.equal(b.request(q).code,'INVALID_TARGET');
  }
  for(const source of [{via:'slider'},{tab:null},{tab:[tab]},{scan:null},{state:'closed'}]){
    send(source);assert.equal(b.request({effort:'low'}).code,'UNAVAILABLE');
  }
  send({tab:null,threadId:uuid});assert.equal(b.current.canCheck,true);
  b.request({speed:'standard'});b.cancel();
  assert.equal(b.current.pending,null);assert.equal(b.current.outcome,'cancelled');
  b.cancel();assert.equal(b.current.outcome,null);
});
test('timeout and shutdown clear alarms even when the UI makes no further observations',()=>{
  const {b,send,tick,alarms}=harness();
  send();b.request({effort:'low'});assert.equal(alarms.size,1);
  tick(59999);assert.ok(b.current.pending);
  tick(1);assert.equal(b.current.outcome,'timeout');assert.equal(b.current.pending,null);
  assert.equal(b.current.effort,'high');
  b.request({effort:'medium'});b.close();assert.equal(alarms.size,0);
});
test('rest requires stable independent observations and is interrupted immediately by actual work',()=>{
  const {b,send}=harness();
  send();
  const idle={task:'idle'};
  assert.equal(send(idle).activity,'settling');
  assert.equal(send({...idle,scan:2},7000).activity,'settling');
  assert.equal(send(idle).activity,'rest');
  assert.equal(send({...idle,tab:other}).activity,'settling');
  assert.equal(send(idle).activity,'settling');
  assert.equal(send({task:'tool'}).activity,'tool');
  assert.equal(send({task:'approval'}).activity,'approval');
  assert.equal(send({task:'guess'}).activity,'unknown');
  assert.equal(send(idle,8000).activity,'settling');
  assert.equal(send(idle,3700).activity,'settling');
  assert.equal(send(idle,151).resting,true);
  assert.equal(send().activity,'working');
  assert.equal(send({state:'closed'}).activity,'offline');
  b.close();
});

function rpc(reply){
  const sent=[],processes=[];
  let closed=0;
  function spawnProcess(path,args,options){
    assert.equal(path,'mock');assert.deepEqual(args,['app-server','--stdio']);
    assert.equal(options.windowsHide,true);assert.equal(options.stdio[2],'ignore');
    const p=new EventEmitter();p.stdin=new PassThrough();p.stdout=new PassThrough();
    p.kill=()=>{closed++};
    processes.push(p);
    p.stdin.on('data',buf=>{
      const m=JSON.parse(buf.toString());sent.push(m);
      if(!m.id)return;
      queueMicrotask(()=>{
        const send=q=>p.stdout.write(JSON.stringify({id:m.id,...q})+'\n');
        p.stdout.write('malformed\n');send({id:99,error:{message:'drop'}});
        send({method:'ask',params:{private:'discard'}});
        if(m.id===1)return send({result:{userAgent:'fixture'}});
        reply(m,send);
      });
    });
    return p;
  }
  return {opts:{spawnProcess,cli:async()=>'mock'},sent,processes,get closed(){return closed}};
}
test('official model metadata is filtered, simultaneous calls use one independent reader',async()=>{
  const raw={id:model,serviceTiers:[{id:'priority'},{id:'other secret'}],private:'discard',
    supportedReasoningEfforts:[{reasoningEffort:'medium'},{reasoningEffort:'persistent'},{reasoningEffort:'unknown'}]};
  const f=rpc((m,send)=>send({result:{data:[raw,{...raw,id:'gpt-6.1-sol',hidden:true},{id:'unsafe title'},raw]}}));
  const {b}=harness(f.opts);
  const [a,c]=await Promise.all([b.models(),b.models()]);
  assert.deepEqual(a,{ok:true,models:[{id:model,efforts:['medium','persistent'],tiers:['priority']}],partial:false});
  assert.equal(a,c);assert.equal(f.closed,1);
  assert.deepEqual(f.sent.map(m=>m.method),['initialize','initialized','model/list']);
  assert.deepEqual(f.sent[2].params,{includeHidden:false,limit:100});b.close();
});
test('only an explicit exact local chat link is accepted, never a URL for starting a conversation',async()=>{
  const f=rpc(()=>assert.fail('no probe'));
  const {b}=harness(f.opts);
  for(const v of [uuid,'codex://threads/new','https://example.org',url+'?q=a',url+'#x',
    url+'/..',url+'/',null,{},'codex://threads/-------------------------------11111']){
    assert.equal((await b.verifyLink(v)).errorCode,'INVALID_LINK');
  }
  assert.equal(f.sent.length,0);b.close();
});
test('stored thread metadata cannot change live task, speed, or effort and never returns private fields',async()=>{
  const meta={thread:{id:uuid,model:'gpt-6.2-sol',reasoningEffort:'medium',
    status:{type:'notLoaded'},serviceTier:'priority',title:'discard',preview:'discard',turns:[{text:'discard'}]}};
  const f=rpc((m,send)=>send({result:meta}));
  const {b,send}=harness(f.opts);const before=send({speed:'standard'});
  const p=b.verifyLink(url);
  assert.equal((await b.verifyLink(url)).errorCode,'BUSY');
  const r=await p;
  assert.deepEqual(r,{ok:true,model:'gpt-6.2-sol',effort:'medium',foreground:null});
  assert.equal(b.current,before);
  assert.deepEqual(f.sent.map(m=>m.method),['initialize','initialized','thread/read']);
  assert.deepEqual(f.sent[2].params,{threadId:uuid,includeTurns:false});
  send({threadId:uuid});assert.equal((await b.verifyLink(url)).foreground,true);
  const q=b.verifyLink(url);send({...base,tab:other});
  assert.equal((await q).foreground,null);
  assert.equal(f.closed,3);b.close();
});
test('an unrelated ID or server error cannot verify a link and error text is scrubbed',async()=>{
  for(const reply of [{result:{thread:{id:uuid.replace(/1$/,'2')}}},{error:{message:'discard'}}]){
    const f=rpc((m,send)=>send(reply));const {b}=harness(f.opts);
    const value=await b.verifyLink(url);
    assert.equal(value.ok,false);
    assert.ok(!JSON.stringify(value).includes('discard'));
    assert.equal(f.closed,1);b.close();
  }
});
test('close cancels in-flight readers and does not start new ones',async()=>{
  let resolveReady;
  const ready=new Promise(r=>resolveReady=r);
  const f=rpc(()=>resolveReady()),{b}=harness(f.opts);
  const job=b.models();
  await ready;b.close();
  assert.equal((await job).errorCode,'CANCELLED');assert.equal(f.closed,1);
  assert.equal((await b.verifyLink(url)).errorCode,'CLOSED');
  assert.equal((await b.models()).errorCode,'CLOSED');
});
test('offline CLI, timeout and unrecognized responses stay unavailable',async()=>{
  const f=rpc(()=>{}),{b}=harness({...f.opts,probeMs:50});
  assert.equal((await b.models()).errorCode,'TIMEOUT');assert.equal(f.closed,1);b.close();
  const offline=harness({cli:async()=>null}).b;
  assert.deepEqual(await offline.models(),{ok:false,errorCode:'CLI_MISSING',models:[]});offline.close();
  const bad=harness(rpc((m,send)=>send({result:{wrong:'discard'}})).opts).b;
  assert.equal((await bad.models()).errorCode,'INVALID_REPLY');bad.close();
});
