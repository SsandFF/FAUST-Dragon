import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,appendFile,rm,utimes,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {LocalActivity,newestMarker} from '../src/runtime/activity.mjs';
import {sanitize} from '../src/runtime/preferences.mjs';

const record=(type,extra={},ordinal=1)=>JSON.stringify({timestamp:new Date().toISOString(),ordinal,
  type:'event_msg',payload:{type,...extra}})+'\n';
const started=record('task_started'),done=record('task_complete'),abort=record('turn_aborted');
const name=i=>'rollout-2026-12-18T00-00-00-00000000-0000-4000-b000-00000000000'+i+'.jsonl';
const event=txt=>newestMarker(Buffer.from(txt));
test('only complete, top-level lifecycle records can change activity',()=>{
  assert.equal(event(started),true);
  assert.equal(event(started+done),false);
  assert.equal(event(done+started+abort),false);
  assert.equal(event(done+started.slice(0,-1)),false);
  assert.equal(event(JSON.stringify({nested:JSON.parse(started)})+'\n'),null);
  assert.equal(event(record('item_completed',{text:started})),null);
  assert.equal(event(record('task_started_elsewhere')),null);
  assert.equal(event(JSON.stringify({type:'event_msg',payload:{type:'task_started'}})+'\n'),null);
  assert.equal(event(record('turn_started',{},undefined).replace('"ordinal":1,','')),true);
});
test('appearance preferences survive unrelated edits and reject malformed input',()=>{
  const a=sanitize({poseMode:'rest',heroMode:'codex',localActivity:false});
  const b=sanitize({quality:'eco',poseMode:'bad',heroMode:'foo',localActivity:0},a);
  assert.equal(b.heroMode,'codex');assert.equal(b.poseMode,'rest');assert.equal(b.localActivity,false);
  const c=sanitize({poseMode:'auto',heroMode:'auto',localActivity:true},b);
  assert.equal(c.heroMode,'auto');assert.equal(c.poseMode,'auto');assert.equal(c.localActivity,true);
  assert.ok(!('threadId' in sanitize({threadId:'never'})));
});
async function fixture(t){
  const root=await mkdtemp(join(tmpdir(),'faust-events-'));
  const dir=join(root,'2026','12','18');
  await mkdir(dir,{recursive:true});
  const events=[];
  const observer=new LocalActivity(s=>events.push(s),{root,settleMs:90});
  t.after(async()=>{observer.stop();await rm(root,{recursive:true,force:true})});
  return {events,observer,file:n=>join(dir,name(n)),async write(n,data){
    await appendFile(join(dir,name(n)),data);
    observer.dirty.add('2026/12/18/'+name(n));await observer.drain();
  }};
}
test('two real temporary files: first completion and duplicate completion do not cause rest',async t=>{
  const {events,observer,file,write}=await fixture(t);
  await writeFile(file(1),started);await writeFile(file(2),started);
  await observer.start();
  assert.ok(events.at(-1).localWatching&&events.at(-1).localConcurrent);
  await write(1,done);await write(1,done);await delay(140);
  assert.equal(events.at(-1).localBusy,true);assert.equal(events.at(-1).localConcurrent,false);
  await write(2,abort);await delay(35);await write(1,started);await delay(140);
  assert.ok(!events.some(s=>s.localEnded));
  await write(1,done);await delay(145);
  assert.deepEqual(events.at(-1),{localWatching:true,localBusy:false,localConcurrent:false,localEnded:true});
  assert.ok(!JSON.stringify(events).includes('rollout'));
});
test('real file notification, partial line and end marker after a long tool record',async t=>{
  const {events,observer,file}=await fixture(t);
  await observer.start();
  const until=async f=>{for(let i=0;i<60&&!f();i++)await delay(100);assert.ok(f())};
  await appendFile(file(1),started);
  await until(()=>events.at(-1).localBusy);
  await appendFile(file(1),record('item_completed',{value:'x'.repeat(360000)})+done.slice(0,-1));
  await delay(650);assert.equal(events.at(-1).localBusy,true);
  await appendFile(file(1),'\n');
  await until(()=>events.at(-1).localEnded);
  assert.equal(events.at(-1).localBusy,false);
});
test('do not resurrect an abandoned log, ignore unrelated jsonl, and recheck fresh updates',async t=>{
  const {observer,file,write}=await fixture(t);
  await writeFile(file(1),started);
  const old=new Date(Date.now()-600000);
  await utimes(file(1),old,old);
  await writeFile(file(2)+'.bak',started);
  await writeFile(file(3),started+record('item_completed',{value:'x'.repeat(350000)})+done);
  await writeFile(file(4),started+record('task_complete',{padding:'z'.repeat(300000)}));
  await observer.start();assert.equal(observer.busy,false);
  await write(1,record('token_count'));assert.equal(observer.busy,true);
  await write(1,done);await delay(140);assert.equal(observer.busy,false);
  observer.stop();assert.equal(observer.active.size,0);
});
