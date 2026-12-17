// Replay toolbar snapshots through the actual observer normalizer, bridge,
// view selector and animation director. Does not touch the user's sessions.
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeStatus} from '../src/runtime/status.mjs';
import {CodexBridge} from '../src/runtime/CodexBridge.mjs';

const env={window:{},Path2D:class{},document:{body:{style:{setProperty(){}}}}};
for(const name of ['engrave','animation','display']){
  runInNewContext(readFileSync('src/ui/'+name+'.js','utf8'),env);
  Object.assign(env,env.window);
}
const {view}=env.View,{stages,Director,scene}=env.Dragon;
const tab='1234567812345678',other='fedcfedcfedcfedc';
const chat='00000000-0000-4000-b000-000000000001';
const live={state:'live',effort:'ultra',model:'gpt-6.3-astra',via:'composer',tab,task:'active'};
test('local work overrides the idle foreground, without faking its source or overriding a manual pose',()=>{
  const {bridge,send}=fixture();
  send({...live,task:'idle'});send({...live,task:'idle'},4500);
  const data={status:bridge.current,localActivity:true,localWatching:true,localBusy:true};
  assert.equal(view(data).rest,false);assert.equal(view(data).key,'ultra');
  assert.equal(view(data).stage,'本机工作中');assert.equal(bridge.current.resting,true);
  assert.equal(view({...data,localBusy:false}).rest,true);
  assert.equal(view({...data,localActivity:false}).rest,true);
  assert.equal(view({...data,poseMode:'rest'}).rest,true);
  assert.equal(view({...data,heroMode:'codex'}).machine,true);
  assert.equal(view({...data,localBusy:false,poseMode:'work'}).rest,false);
  const v=view({...data,heroMode:'codex',poseMode:'work',trial:'high',trialMode:'rest',trialFamily:'astra'});
  assert.equal(v.machine,false);assert.equal(v.key,'high');assert.equal(v.rest,true);
  send({...live,task:null});
  assert.equal(view({...data,status:bridge.current,localEnded:true,localBusy:false}).rest,true);
  send({...live,task:'active'});
  assert.equal(view({...data,status:bridge.current,localEnded:true,localBusy:false}).rest,false);
  bridge.close();
});
test('brief or repeated missing controls cannot shrink a working portrait',()=>{
  const {bridge,send}=fixture();
  send(live);
  for(const state of ['no-label','unavailable','ambiguous']){
    const v=send({state,tab},100);
    assert.equal(v.live,false);assert.equal(v.key,'ultra');assert.equal(v.rest,false);
    assert.equal(bridge.current.canCheck,false);
    send(live);
  }
  send({state:'no-label',tab});
  assert.equal(send({state:'no-label',tab},6500).rest,false);
  const v=view({status:{state:'unavailable'},localActivity:true,localBusy:true,localWatching:true,
    localLook:{effort:'ultra',model:live.model}});
  assert.equal(v.key,'ultra');assert.equal(v.live,false);
  bridge.close();
});
function fixture(){
  let now=50000,report,previous,n=0;
  class Fixture{constructor(fn){report=fn}close(){}}
  const bridge=new CodexBridge(()=>{},{SensorClass:Fixture,now:()=>now});
  function send(raw,dt=500){
    now+=dt;
    previous=makeStatus({scan:++n,...raw},{},previous,now);
    report(previous);
    return view({status:bridge.current});
  }
  return {send,bridge};
}
test('two families × seven tiers: work, verified rest, minimize, restore and work again',()=>{
  for(const model of ['gpt-6.3-astra','gpt-5.3-codex'])for(const effort of stages){
    const {send,bridge}=fixture(), d=new Director();
    const go=(raw,dt)=>{
      const v=send(raw,dt);
      assert.equal(v.key,effort);assert.equal(v.machine,model.endsWith('codex'));
      d.target(scene(v.key,v.machine,v.variant),v.visualBoost,false,v.rest,v.wait);
      return v;
    };
    const active={...live,model,effort,speed:'fast15'},idle={...active,task:'idle'};
    assert.equal(go(active).rest,false);
    assert.equal(go(idle).rest,false);
    assert.equal(go(idle,4000).rest,true);
    for(let i=0;i<200;i++)d.tick(1/60);
    assert.equal(d.rest,1);
    for(const read of [{state:'minimized'}, {state:'minimized',via:'minimized',effort,model},{state:'no-label',tab}]){
      const v=go(read,8000);
      assert.equal(v.rest,true);assert.equal(v.speed,false);
      assert.equal(v.live,false);assert.ok(v.fallback);
      assert.equal(bridge.current.resting,false);
      assert.equal(bridge.current.task,null);
      assert.equal(bridge.current.canCheck,false);
      d.tick(.1);assert.equal(d.rest,1);
    }
    assert.equal(go(idle).rest,true);
    assert.equal(bridge.current.activity,'settling');
    assert.equal(go(idle,4000).light,'休息中');
    assert.equal(go({...active,task:null}).rest,true);
    assert.equal(bridge.current.activity,'unknown');
    assert.equal(go(active).rest,false);
    assert.equal(d.wantRest,false);
    assert.equal(go({...active,task:'tool'}).rest,false);
    assert.equal(go({...active,task:'approval'}).wait,true);
    bridge.close();
  }
});
test('missing control retains a tier, then settles visually only; stale inputs cannot authorize a check',()=>{
  for(const state of ['minimized','no-label']){
    const {send,bridge}=fixture();
    send({...live,threadId:chat});
    const first=send({state});
    assert.equal(first.key,'ultra');assert.equal(first.rest,false);
    assert.equal(send({state},3800).rest,false);
    const v=send({state},100);
    assert.equal(v.key,'ultra');assert.equal(v.rest,true);
    assert.equal(bridge.current.effort,null);assert.equal(bridge.current.resting,false);
    assert.equal(bridge.request({effort:'low'}).code,'UNAVAILABLE');
    for(const key of [tab,chat])assert.ok(!JSON.stringify(bridge.current).includes(key));
    assert.equal(send(live).rest,false);
    bridge.close();
  }
});
test('a completed final local turn can release the working portrait during a label gap',()=>{
  const {send,bridge}=fixture();
  send({...live,task:'active'});
  send({state:'no-label',tab:live.tab},6500);
  const settings={status:bridge.current,localActivity:true,localWatching:true,localEnded:true};
  assert.equal(view({...settings,localBusy:true}).rest,false);
  assert.equal(view(settings).key,'ultra');assert.equal(view(settings).rest,true);
  assert.equal(view(settings).live,false);assert.equal(view(settings).wait,false);
  assert.equal(view({...settings,poseMode:'work'}).rest,false);
  bridge.close();
});
test('no guesses on cold start, a minimized label is only appearance evidence',()=>{
  const {send,bridge}=fixture();
  for(const state of ['closed','unavailable','no-label','minimized'])assert.equal(send({state}).key,'idle');
  const v=send({state:'minimized',via:'minimized',model:'gpt-5.3-codex',effort:'high'});
  assert.equal(v.key,'high');assert.equal(v.rest,true);assert.equal(v.machine,true);
  assert.equal(bridge.current.confirmed,false);assert.equal(bridge.current.canCheck,false);
  assert.equal(bridge.current.resting,false);
  assert.equal(send({state:'minimized'},950000).key,'high');
  assert.equal(send({state:'minimized'},950000).machine,true);
  send(live);
  assert.equal(send({state:'minimized',via:'minimized',effort:'high'}).key,'high');
  assert.equal(send({state:'minimized'}).key,'high');
  bridge.close();
});
test('same thread with a missing tab, menu while waiting: only the drawn pose is held',()=>{
  const {bridge,send}=fixture();
  send({...live,task:'approval',speed:'fast15',threadId:chat});
  const v=send({...live,threadId:chat,menu:true,effort:'low',via:'slider'});
  assert.equal(v.wait,true);assert.equal(v.visualBoost,true);assert.equal(v.speed,false);
  assert.equal(v.live,false);assert.equal(v.key,'ultra');
  assert.equal(send({state:'no-label',threadId:chat}).key,'ultra');
  assert.equal(send({state:'no-label',threadId:chat,tab:other}).key,'idle');
  bridge.close();
});
test('changed tabs, disconnection and conflicting observations cannot carry the old pose',()=>{
  for(const event of [{state:'no-label',tab:other},{state:'no-label',tab,threadId:chat},
    {state:'unavailable'},{state:'ambiguous'},{...live,via:'slider',tab:other}]){
    const {send,bridge}=fixture();
    send(live);send({state:'minimized'});
    assert.equal(send(event).key,'idle');
    assert.equal(send({state:'no-label'},5000).key,'idle');
    const next=send({...live,tab:other,effort:'medium',task:'idle'});
    assert.equal(next.key,'medium');assert.equal(next.rest,false);
    bridge.close();
  }
});
test('a menu or a preview cannot prime a different real tier, even if the preview ends while minimized',()=>{
  const {send,bridge}=fixture();
  send(live);
  assert.equal(send({...live,via:'slider',effort:'low',menu:true}).key,'ultra');
  send({state:'minimized'});
  const v=send({state:'minimized'},6000);
  const preview=view({status:bridge.current,trial:'max',trialBoost:true,trialFamily:'codex',trialMode:'work'});
  assert.equal(preview.key,'max');assert.equal(preview.rest,false);assert.equal(preview.machine,true);
  assert.equal(v.key,'ultra');assert.equal(v.machine,false);assert.equal(v.rest,true);
  assert.deepEqual(view({status:bridge.current}),v);
  assert.equal(send({state:'closed'}).rest,true);assert.equal(bridge.current.activity,'offline');
  assert.equal(send({state:'no-label'}).key,'idle');
  bridge.close();
});
