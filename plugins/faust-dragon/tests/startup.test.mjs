import test from 'node:test';
import assert from 'node:assert/strict';
import {windowsStartup,loginFlag} from '../src/runtime/startup.mjs';
import {sanitize} from '../src/runtime/preferences.mjs';

const exe='C:\\用户\\FAUST 龙娘\\App\\FAUST-Dragon.exe';
const item={scope:'user',name:'FAUST Dragon',path:exe,args:[loginFlag],enabled:true};
function fixture(items=[],ignore=false){
 const writes=[];
 const app={
  getLoginItemSettings(opts){
   assert.deepEqual(opts,{path:exe,args:[loginFlag]});
   return {launchItems:items};
  },
  setLoginItemSettings(opts){
   writes.push(opts);
   if(ignore)return;
   items=items.filter(i=>i.name!==opts.name||i.scope!=='user');
   if(opts.openAtLogin)items.push({...opts,scope:'user'});
  }
 };
 return {writes,login:windowsStartup(app,exe),app};
}

test('startup defaults off, verifies changes and is independent from display.json',()=>{
 const {login,writes}=fixture();
 assert.equal(login.read(),'off');assert.equal(writes.length,0);
 assert.equal('startup' in sanitize({startup:true}),false);
 assert.deepEqual(login.change(true,'off'),{ok:true,state:'on'});
 assert.equal(login.change(true,'on').ok,true);
 assert.deepEqual(writes,[{name:item.name,path:exe,args:[loginFlag],enabled:true,openAtLogin:true}]);
 assert.deepEqual(login.change(false,'on'),{ok:true,state:'off'});
 assert.equal(writes.length,2);assert.equal(writes[1].name,item.name);
 assert.equal(writes[1].openAtLogin,false);
});
test('Windows can omit the registered switch from its launch item report',()=>{
 const {login,writes}=fixture([{...item,args:[]}]);
 assert.equal(login.read(),'on');assert.equal(writes.length,0);
 assert.deepEqual(login.change(false,'on'),{ok:true,state:'off'});
 assert.equal(fixture([{...item,args:[],enabled:false}]).login.read(),'disabled');
 assert.equal(fixture([{...item,args:[],path:'C:/Different/App/FAUST-Dragon.exe'}]).login.read(),'conflict');
});
test('Windows controls and other apps are never silently changed',()=>{
 for(const [overrides,value] of [[{name:'another'},'external'],[{scope:'machine'},'external'],
   [{args:['--other']},'conflict'],[{path:'C:\\unrelated.exe'},'conflict'],[{enabled:false},'disabled']]){
  const {login,writes}=fixture([{...item,...overrides}]);
  assert.equal(login.read(),value);
  assert.equal(login.change(true,'off').ok,false);
  assert.equal(writes.length,0);
 }
 const {login,writes}=fixture([{...item,name:'Codex DragonGirl Startup',path:'C:\\DragonGirl.exe'}]);
 assert.equal(login.read(),'off');assert.equal(writes.length,0);
});
test('invalid input, stale changes, read errors and silent write failures fail closed',()=>{
 const {login,app,writes}=fixture([],true);
 for(const v of [0,1,'yes',{},null])assert.equal(login.change(v,'off').ok,false);
 assert.equal(login.change(true,'on').ok,false);
 assert.equal(writes.length,0);
 assert.deepEqual(login.change(true,'off'),{ok:false,state:'off'});
 app.setLoginItemSettings=()=>{throw Error('denied')};
 assert.deepEqual(login.change(true,'off'),{ok:false,state:'off'});
 app.getLoginItemSettings=()=>{throw Error('unavailable')};
 assert.equal(login.read(),'unknown');
 assert.equal(login.change(true,'off').ok,false);
 assert.equal(windowsStartup(null,exe).read(),'unknown');
 assert.equal(windowsStartup(app,'electron.exe').read(),'unknown');
});
