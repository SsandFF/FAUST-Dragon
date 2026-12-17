// Build from source without installing npm scripts or changing system settings.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
const hashes=JSON.parse(fs.readFileSync(path.join(root,'tools/windows-2.1.json')));
const sha=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
if(process.platform!=='win32'||process.argv.length!==3)throw Error('Usage on Windows x64: node tools/build-windows.mjs path-to-original-App');
const runtime=path.resolve(process.argv[2]);
const dir=path.join(root,'dist','App');
const app=path.join(dir,'resources','app');
const original=Object.entries(hashes).filter(([key])=>!key.startsWith('resources/app/'));
if(original.length!==72)throw Error('Missing runtime entries');
if(fs.existsSync(dir))throw Error('Choose a clean checkout. Will not overwrite dist/App.');
for(const [key,digest] of original){
  const source=path.join(runtime,key);
  if(sha(source)!==digest)throw Error('Runtime mismatch '+key);
}
for(const [key] of original){
  const target=path.join(dir,key);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.copyFileSync(path.join(runtime,key),target,fs.constants.COPYFILE_EXCL)
}
for(const key of Object.keys(hashes)){
  if(!key.startsWith('resources/app/')||key.endsWith('/Flow.exe'))continue;
  const rel=key.slice('resources/app/'.length);
  const target=path.join(app,rel);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.copyFileSync(path.join(root,'src',rel),target,fs.constants.COPYFILE_EXCL)
}
const dot=path.join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319');
const wpf=path.join(dot,'WPF');
const flow=path.join(app,'runtime','Flow.exe');
const cmd=['/nologo','/codepage:65001','/optimize+','/target:exe','/platform:x64',
 '/r:System.Web.Extensions.dll',...['UIAutomationClient','UIAutomationTypes','WindowsBase'].map(k=>'/r:'+path.join(wpf,k+'.dll')),
 '/out:'+flow,...['Checks','Flow','Signals'].map(k=>path.join(root,'native',k+'.cs'))];
execFileSync(path.join(dot,'csc.exe'),cmd,{stdio:'inherit',windowsHide:true});
execFileSync(flow,['--self-test'],{stdio:'inherit',windowsHide:true});
console.log('Built '+path.join(dir,'FAUST-Dragon.exe'));
