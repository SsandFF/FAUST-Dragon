// Launch only the bundled offline gallery. No server and no model request.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {buildGallery} from './preview.mjs';

export function preset(args) {
  const [hero='astra',tier='persistent',mode='work',fast='on']=args;
  if (!['astra','machina'].includes(hero)) throw Error('Expected astra or machina');
  if (tier==='tour'&&args.length===2) return new URLSearchParams({hero,tour:'on'}).toString();
  if (args.length>4 || !['low','medium','high','xhigh','max','ultra','persistent'].includes(tier)
       || !['work','rest','wait'].includes(mode) || !['on','off'].includes(fast))
    throw Error('Usage: show.mjs [astra|machina] [tier] [work|rest|wait] [on|off]');
  return new URLSearchParams({hero,tier,mode,fast}).toString();
}
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function ensure(dir,name,body){
  const dest=path.join(dir,name);
  try {fs.writeFileSync(dest,body,{flag:'wx',mode:0o600})}
  catch(e){
    if(e.code!=='EEXIST') throw e;
    const info=fs.lstatSync(dest);
    if (!info.isFile()||info.size!==Buffer.byteLength(body)||hash(fs.readFileSync(dest))!==hash(body))
      throw Error('Unexpected cache contents. Inspect '+dest);
  }
  return dest;
}
export function prepare(args,dir) {
  const query=preset(args);
  const body=buildGallery(),id=hash(body).slice(0,20);
  fs.mkdirSync(dir,{recursive:true,mode:0o700});
  if(!fs.lstatSync(dir).isDirectory())throw Error('Expected a local directory');
  const gallery='gallery-'+id+'.html';
  ensure(dir,gallery,body);
  // A small local redirect preserves a validated fragment even on file
  // associations that silently discard fragments passed to the OS.
  const ref=gallery+'#'+query.replaceAll('&','&amp;');
  const link='<!doctype html><html lang="zh-CN"><meta charset="utf-8">'+
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\';base-uri \'none\'">'+
    '<meta http-equiv="refresh" content="0;url='+ref+'"><title>FAUST</title>'+
    '<a href="'+ref+'">打开龙神图鉴</a></html>';
  return ensure(dir,'show-'+hash(link).slice(0,20)+'.html',link)
}
function open(file){
  const windows=process.platform==='win32';
  const exe=windows?path.join(process.env.SystemRoot,'explorer.exe'):
    process.platform==='darwin'?'/usr/bin/open':'xdg-open';
  const child=spawn(exe,[file],{stdio:'ignore',shell:false,windowsHide:true,detached:true});
  child.on('error',e=>{console.error(e.message);process.exitCode=1});
  child.unref()
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2),dry=args[0]==='--prepare';
  const file=prepare(dry?args.slice(1):args,path.join(os.homedir(),'.faust-dragon','gallery'));
  console.log(file);
  if(!dry)open(file)
}
