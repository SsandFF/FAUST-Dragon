import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
import {SessionControl} from '../src/runtime/SessionControl.mjs';

// Transport faults that would be unsafe to inject into a user's session.
// Separate real process and packaged window tests cover the supported path.
const id='00aa0000-00aa-00aa-00aa-00aa00000000';
const url='codex://threads/'+id;
function bench(scope='released'){
 const ctx={now:0,epoch:0,effort:'high',tier:'default',launches:0,writes:[],links:[],fault:''};
 const model='gpt-6.3-astra';
 function launch(file,args){
   assert.deepEqual(args,['app-server',scope==='shared'?'proxy':'--stdio']);
   const io=Object.assign(new EventEmitter(),{stdin:new PassThrough(),stdout:new PassThrough(),kill(){}});
   const seq=++ctx.launches;
   let attached=false;
   io.stdin.on('data',buf=>{
     const q=JSON.parse(buf);
     if(q.method==='initialized')return;
     const thread=()=>({id,model,turns:[],reasoningEffort:ctx.effort,status:{type:attached||scope==='shared'?'idle':'notLoaded'}});
     if(q.method.startsWith('thread/'))assert.equal(q.params.threadId,id);
     let result,error;
     switch(q.method){
       case 'initialize':result={userAgent:'fixture'};break;
       case 'thread/read':
         assert.equal(q.params.includeTurns,false);
         result={thread:thread()};
         if(ctx.fault==='late'&&ctx.writes.length)error={code:-32601};
         break;
       case 'model/list':
         result={data:[{id:model,supportedReasoningEfforts:['low','high'].map(reasoningEffort=>({reasoningEffort})),serviceTiers:[{id:'priority'}]}]};break;
       case 'thread/resume':
         assert.equal(q.params.excludeTurns,true);
         attached=true;
         result={model,thread:thread(),reasoningEffort:ctx.effort,serviceTier:ctx.fault==='stale'&&seq===3?'default':ctx.tier};
         break;
       case 'thread/settings/update':
         ctx.writes.push(q.params);
         if(q.params.effort)ctx.effort=q.params.effort;
         if(q.params.serviceTier)ctx.tier=q.params.serviceTier;
         result={};break;
       case 'thread/unsubscribe':
         attached=false;result={status:'unsubscribed'};break;
       default:assert.fail('Unexpected call '+q.method)
     }
     io.stdout.write(JSON.stringify({id:q.id,result,error})+'\n')
   });
   return io
 }
 const c=new SessionControl({cli:async()=>'fixture',launch,now:()=>ctx.now,epoch:()=>ctx.epoch,
   openLink:async link=>ctx.links.push(link),timeout:250});
 return {ctx,c,bind:()=>c.connect({scope,url}),fast:ticket=>c.change({ticket,key:'speed',value:'fast'})}
}
test('only a local technical link is accepted, no arbitrary parameters or model overrides',async()=>{
 const {c,ctx,bind}=bench();
 for(const candidate of ['https://example.org',url+'?other=true',id,url+'/x']){
   assert.equal((await c.connect({scope:'released',url:candidate})).code,'INVALID_LINK')
 }
 assert.equal(ctx.launches,0);
 const {ticket}=await bind();
 for(const patch of [{key:'effort',value:'max'},{key:'speed',value:'fast',id},{key:'model',value:'gpt-6'}]){
   assert.equal((await c.change({ticket,...patch})).code,'INVALID')
 }
 assert.equal(ctx.writes.length,0);
 assert.ok((await c.open(ticket)).ok);
 assert.equal((await c.open(ticket)).code,'EXPIRED');
 assert.deepEqual(ctx.links,[url]);c.close()
});
test('expired selection and switching away from the shared tab block dispatch',async()=>{
 for(const scope of ['released','shared']){
   const {ctx,c,bind,fast}=bench(scope);
   const {ticket}=await bind();
   ctx.epoch++;if(scope==='released')ctx.now+=600001;
   assert.equal((await fast(ticket)).code,scope==='released'?'EXPIRED':'WRONG_THREAD');
   assert.equal(ctx.writes.length,0);c.close()
 }
});
test('settings changed since binding never overwritten',async()=>{
 const {ctx,c,bind,fast}=bench();
 const {ticket}=await bind();ctx.effort='low';
 assert.equal((await fast(ticket)).code,'CHANGED');
 assert.equal(ctx.writes.length,0);c.close()
});
test('failure after server acknowledgment or stale independent reader never reports success or retries',async()=>{
 for(const fault of ['late','stale']){
   const {ctx,c,bind,fast}=bench();
   const {ticket}=await bind();ctx.fault=fault;
   assert.equal((await fast(ticket)).code,'UNCONFIRMED');
   assert.deepEqual(ctx.writes,[{threadId:id,serviceTier:'priority'}]);
   assert.equal((await fast(ticket)).code,'EXPIRED');c.close()
 }
});
test('same effort, repeated dispatch and concurrent operations are guarded',async()=>{
 const {ctx,c,bind,fast}=bench();
 const b=await bind();
 const a=await c.change({ticket:b.ticket,key:'effort',value:'high'});
 assert.equal(a.code,'UNCHANGED');assert.equal(ctx.writes.length,0);
 const first=fast(a.ticket);
 assert.equal((await fast(a.ticket)).code,'BUSY');
 assert.equal((await first).code,'APPLIED');
 assert.equal((await fast(a.ticket)).code,'EXPIRED');
 assert.equal(ctx.writes.length,1);c.close()
});
