import test from 'node:test';
import assert from 'node:assert/strict';
import {PassThrough} from 'node:stream';
import {EventEmitter} from 'node:events';
import {normalizeLimits} from '../src/runtime/limits.mjs';
import {makeStatus,parseTop} from '../src/runtime/status.mjs';
import {getQuota,QuotaFeed} from '../src/runtime/quota.mjs';
const raw=(m,n,r=null)=>({windowDurationMins:m,usedPercent:n,resetsAt:r});
const weekly={rateLimits:{primary:raw(10080,100)}};
test('zero remaining is real, no invented 5-hour window',()=>{
 const q=normalizeLimits(weekly);
 assert.equal(q.ok,true);assert.deepEqual(q.windows.map(a=>a.remaining),[0])
});
test('prefer explicit codex bucket and order windows by duration',()=>{
 const q=normalizeLimits({...weekly,rateLimitsByLimitId:{codex:{secondary:raw(300,.5),primary:raw(10080,14)}}});
 assert.deepEqual(q.windows.map(w=>w.remaining),[99.5,86]);
});
test('a different product bucket must never be attributed to Codex',()=>{
 assert.equal(normalizeLimits({...weekly,rateLimitsByLimitId:{sora:weekly.rateLimits}}).ok,false)
});
test('stale data stays unknown when a value is missing',()=>{
 for(const v of [undefined,null,{},'44',NaN,101,-1,Infinity])assert.equal(normalizeLimits({rateLimits:{primary:raw(300,v)}}).ok,false);
 assert.equal(normalizeLimits({rateLimits:{primary:raw(300,5),secondary:raw(300,100)}}).queryOk,false);
 assert.equal(normalizeLimits({rateLimits:{primary:raw(0,1)}}).ok,false);
});
test('limited config reads stop at tables and never select unrelated strings',()=>{
 assert.deepEqual(parseTop('model_reasoning_effort = "ultra" # comment\nservice_tier = \'priority\'\n[tools]\nmodel_reasoning_effort = "low"'),{effort:'ultra',speed:'fast'});
 assert.deepEqual(parseTop('api = "high"\n# service_tier = "fast"\n[model]\nservice_tier="standard"'),{effort:null,speed:null});
});
test('native labels override defaults, including standard after acceleration',()=>{
 let q=makeStatus({state:'live',effort:'persistent',via:'composer',speed:'standard'},{effort:'xhigh',speed:'fast'});
 assert.equal(q.effort,'persistent');assert.equal(q.accelerated,false);assert.equal(q.speedVia,'control');
 q=makeStatus({state:'live',effort:'ultra',via:'slider',speed:'fast15'},{effort:'max',speed:'standard'});
 assert.equal(q.effort,'ultra');assert.equal(q.accelerated,true);
});
test('window transitions, ambiguity and explicit status provenance',()=>{
 const s=makeStatus({state:'live',effort:'high',via:'composer'}, {},null,1234);
 assert.equal(makeStatus({state:'no-label'},{effort:'low'},s,2000).via,'last');
 assert.equal(makeStatus({state:'no-label'},{effort:'low'},s,5000).via,null);
 assert.equal(makeStatus({state:'ambiguous'},{effort:'xhigh'},s,2000).effort,null);
 assert.equal(makeStatus({state:'closed'},{},s,2300).effort,null);
 assert.equal(makeStatus({state:'minimized'},{},s,2300).via,'last');
 assert.equal(makeStatus({state:'minimized'},{},s,990000).effort,null);
 assert.equal(makeStatus({state:'live',effort:'invalid',via:'composer'}).effort,null);
 assert.equal(makeStatus({state:'live',effort:'high',via:'composer'},{speed:'fast'}).speedVia,null);
});
function rpc(answer){
 let sent=[],closed=false;
 const mock=new EventEmitter();mock.stdout=new PassThrough();mock.stdin=new PassThrough();mock.kill=()=>{closed=true};
 mock.stdin.on('data',buf=>{
   const q=JSON.parse(buf.toString());sent.push(q.method);
   if(q.id)queueMicrotask(()=>{
     mock.stdout.write('bad JSON\n');mock.stdout.write('{"id":99,"error":{"code":400}}\n');
     mock.stdout.write(JSON.stringify({id:q.id,...(q.id===1?{result:{}}:answer)})+'\n')
   });
 });
 return {get closed(){return closed},spawnProcess:()=>mock,sent}
}
test('only initializes and reads limits, never leaks unrelated RPC fields',async()=>{
 const f=rpc({result:{...weekly,planType:'no',privateField:'omit'}});
 const q=await getQuota('mock',{spawnProcess:f.spawnProcess});
 assert.equal(q.ok,true);assert.equal(f.closed,true);
 assert.deepEqual(f.sent,['initialize','initialized','account/rateLimits/read']);
 assert.ok(!JSON.stringify(q).includes('omit'));
});
test('no raw error text, cancellation or missing CLI never fabricate quota',async()=>{
 const f=rpc({error:{code:1,message:'omit'}});
 const q=await getQuota('mock',{spawnProcess:f.spawnProcess});
 assert.equal(q.ok,false);assert.ok(!JSON.stringify(q).includes('omit'));
 assert.equal((await getQuota(null)).errorCode,'CLI_MISSING');
 const stop=new AbortController();stop.abort();
 assert.equal((await getQuota('mock',{signal:stop.signal})).errorCode,'CANCELLED')
});
test('timeout closes unresponsive reader',async()=>{
 const f=rpc({});f.spawnProcess().stdin.removeAllListeners('data');
 const q=await getQuota('mock',{spawnProcess:f.spawnProcess,timeout:50});
 assert.equal(q.errorCode,'TIMEOUT');assert.equal(f.closed,true)
});
test('parallel refreshes deduplicate and scheduled work stops on close',async()=>{
 let hits=0,count=0;
 const feed=new QuotaFeed(()=>count++,async()=>{hits++;return normalizeLimits(weekly)});
 await Promise.all([feed.refresh(),feed.refresh(),feed.refresh()]);await feed.refresh();feed.close();await feed.refresh();
 assert.equal(hits,1);assert.equal(count,1)
});
test('announce the actual in-flight job and ignore a late result after exit',async()=>{
 const events=[];let finish;
 const feed=new QuotaFeed(q=>events.push(q.ok),()=>new Promise(resolve=>{finish=resolve}),60000,
   until=>events.push(until>Date.now()?'started':'bad'));
 const p=feed.refresh();
 await feed.refresh();
 assert.deepEqual(events,['started']);
 feed.close();finish(normalizeLimits(weekly));await p;
 assert.deepEqual(events,['started']);
});
test('refresh failure terminates the busy state without reusing a stale percentage',async()=>{
 const events=[];
 const feed=new QuotaFeed(q=>events.push([q.ok,q.windows.length]),async()=>{throw Error('offline')},60000,()=>events.push('started'));
 await feed.refresh();feed.close();
 assert.deepEqual(events,['started',[false,0]]);
});
