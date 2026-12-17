// This option belongs to the current Windows user, not display.json.
// Only the main process chooses the program, arguments and login item name.
import {win32 as path} from 'node:path';

export const loginFlag='--faust-login';
const name='FAUST Dragon';
const same=(a,b)=>typeof a==='string'&&path.normalize(a).toLowerCase()===path.normalize(b).toLowerCase();
export function windowsStartup(app,exe){
  const options={path:exe,args:[loginFlag]};
  const read=()=>{
    try{
      if(!app||!path.isAbsolute(exe)||!same(path.basename(exe),'FAUST-Dragon.exe'))return 'unknown';
      const {launchItems:items}=app.getLoginItemSettings(options);
      if(!Array.isArray(items))return 'unknown';
      const ours=items.find(i=>i.scope==='user'&&i.name===name);
      if(!ours){
        if(items.some(i=>same(i.path,exe)&&i.enabled))return 'external';
        return 'off';
      }
      // Windows Electron may omit the first argument in launchItems even
      // when the exact command has been registered. Match the scoped app,
      // name and executable first, then reject any reported foreign flags.
      if(!same(ours.path,exe)||!Array.isArray(ours.args)||ours.args.length>1||
         (ours.args.length===1&&ours.args[0]!==loginFlag))return 'conflict';
      return ours.enabled===true?'on':ours.enabled===false?'disabled':'unknown';
    }catch{return 'unknown'}
  };
  function change(enabled,expected){
    const current=read(),target=enabled?'on':'off';
    if(typeof enabled!=='boolean'||!['off','on','disabled'].includes(current))return {ok:false,state:current};
    if(current===target)return {ok:true,state:current};
    if(current!==expected)return {ok:false,state:current};
    try{
      app.setLoginItemSettings({...options,name,openAtLogin:enabled,enabled});
    }catch{return {ok:false,state:read()}}
    const state=read();
    return {ok:state===target,state};
  }
  return {read,change};
}
