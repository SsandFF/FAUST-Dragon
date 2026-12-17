// The plugin never installs or opens the Windows companion on discovery.
// This helper is for explicit desktop requests and the exact tagged release.
import fs from 'node:fs';
import path from 'node:path';
import {spawn,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {pipeline} from 'node:stream/promises';
import {fileURLToPath} from 'node:url';

const sum='2ee3f676dfab20de42dfc1a1c44d60a65597c9b6f50ccaad9f32a68604fad598';
const archive='https://github.com/SsandFF/FAUST-Dragon/releases/download/v2.1.2/FAUST-Dragon-windows-x64.zip';
const manifest=JSON.parse(fs.readFileSync(new URL('./windows-2.1.json',import.meta.url)));
async function digest(file){
 const h=createHash('sha256');
 for await(const data of fs.createReadStream(file))h.update(data);
 return h.digest('hex')
}
export async function verify(folder){
 const app=path.join(folder,'App');
 if(!fs.lstatSync(folder).isDirectory()||!fs.lstatSync(app).isDirectory())throw Error('Expected local directories');
 const files=new Set(Object.keys(manifest));
 if(files.size!==146)throw Error('Incomplete manifest');
 for(const entry of fs.readdirSync(app,{recursive:true,withFileTypes:true})){
   const filename=path.join(entry.parentPath,entry.name);
   const key=path.relative(app,filename).split(path.sep).join('/');
   if(entry.isSymbolicLink())throw Error('Unexpected link');
   if(entry.isDirectory()||key==='debug.log')continue;
   if(!entry.isFile()||!files.delete(key)||await digest(filename)!==manifest[key])throw Error('Unexpected file: '+key);
 }
 if(files.size)throw Error('Missing files: '+[...files].join(', '));
 return path.join(app,'FAUST-Dragon.exe')
}
async function main(args){
 if(process.platform!=='win32'||!path.isAbsolute(process.env.LOCALAPPDATA||'')||!path.isAbsolute(process.env.SystemRoot||''))throw Error('Windows x64 required');
 const start=args.at(-1)==='--start';
 if(start)args.pop();
 const local=args.length===2&&args[0]==='--archive';
 const online=args.length===1&&args[0]==='--download';
 if(!local&&!online&&args.length)throw Error('Usage: desktop.mjs [--archive ZIP | --download] [--start]');
 const base=path.join(process.env.LOCALAPPDATA,'FAUST-Dragon');
 const dest=path.join(base,'2.1.2');
 if(!fs.existsSync(dest)){
   if(!local&&!online)throw Error('Not installed. Provide --archive with the release zip, or explicitly allow --download.');
   fs.mkdirSync(base,{recursive:true});
   if (!fs.lstatSync(base).isDirectory())throw Error('Unexpected install directory');
   const tmp=fs.mkdtempSync(path.join(base,'setup-'));
   const zip=path.join(tmp,'faust.zip');
   if(local)fs.copyFileSync(args[1],zip,fs.constants.COPYFILE_EXCL);
   else{
     const response=await fetch(archive,{credentials:'omit',signal:AbortSignal.timeout(300000)});
     if(!response.ok||!response.url.startsWith('https://'))throw Error('Unable to download Windows archive');
     await pipeline(response.body,fs.createWriteStream(zip,{flags:'wx'}))
   }
   if(await digest(zip)!==sum)throw Error('Archive verification failed. Nothing launched.');
   const tar=path.join(process.env.SystemRoot,'System32','tar.exe');
   execFileSync(tar,['-xf',zip,'-C',tmp],{shell:false,windowsHide:true});
   const extracted=path.join(tmp,'FAUST-Dragon');
   await verify(extracted);
   if(fs.existsSync(dest))throw Error('Another installation finished first');
   fs.renameSync(extracted,dest);
   fs.unlinkSync(zip);
   fs.rmdirSync(tmp)
 }
 const exe=await verify(dest);
 console.log(exe);
 if(start){
   const app=spawn(exe,[],{cwd:path.dirname(exe),stdio:'ignore',shell:false,detached:true});
   app.on('error',e=>{console.error(e.message);process.exitCode=1});
   app.unref()
 }
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await main(process.argv.slice(2))
