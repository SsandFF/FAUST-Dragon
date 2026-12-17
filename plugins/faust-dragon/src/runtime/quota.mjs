// Minimal read-only Codex RPC. No thread, token, identity, browser or transcript access.
import {spawn,execFile} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import {normalizeLimits} from './limits.mjs';
import {promisify} from 'node:util';
const runFile = promisify(execFile);
const isExe = file=>{try{return fs.statSync(file).isFile()}catch{return false}};
let cached=null;
export async function codexCli() {
  if(cached && isExe(cached))return cached;
  // Prefer the packaged Windows desktop CLI, including after a store update.
  const valid = p=>!!p && /[\\/]WindowsApps[\\/]OpenAI\.Codex_[\w.]+[\\/]app[\\/]resources[\\/]codex\.exe$/i.test(p) && isExe(p);
  for(const p of (process.env.PATH||'').split(';')) {
    const file=path.join(p.replace(/^"|"$/g,''),'codex.exe');
    if(valid(file))return cached=file;
  }
  if(process.platform==='win32'){
    try{
      const ps=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
      const {stdout}=await runFile(ps,['-NoProfile','-NonInteractive','-Command',"[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false);(Get-AppxPackage -Name OpenAI.Codex | Select-Object -First 1).InstallLocation"],{windowsHide:true,timeout:6500,maxBuffer:8192});
      const file=path.join(stdout.trim(),'app','resources','codex.exe');
      if(valid(file))return cached=file;
    }catch{}
  }
  const root=path.join(process.env.LOCALAPPDATA||'','OpenAI','Codex','bin');
  if(process.env.LOCALAPPDATA && path.isAbsolute(root)){
    try{
      const files=[root,...fs.readdirSync(root,{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>path.join(root,e.name))]
        .map(p=>path.join(p,'codex.exe')).filter(isExe).sort((a,b)=>fs.statSync(b).mtimeMs-fs.statSync(a).mtimeMs);
      if(files.length)return cached=files[0];
    }catch{}
  }
  return null;
}
export function getQuota(cli,{spawnProcess=spawn,timeout=18000,signal}={}) {
  const fail=(code)=>({ok:false,queryOk:false,windows:[],errorCode:code});
  if(!cli || signal?.aborted)return Promise.resolve(fail(!cli?'CLI_MISSING':'CANCELLED'));
  return new Promise(resolve=>{
    let child,lines,done=false,expected=1;
    const abort=()=>finish(fail('CANCELLED'));
    const close=()=>{try{child?.stdin.end()}catch{}try{child?.kill()}catch{}};
    function finish(data){
      if(done)return;
      done=true;
      clearTimeout(timer);
      signal?.removeEventListener('abort',abort);
      process.removeListener('exit',close);
      lines?.close();
      close();
      resolve(data);
    }
    const timer=setTimeout(()=>finish(fail('TIMEOUT')),timeout);
    signal?.addEventListener('abort',abort,{once:true});
    try{child=spawnProcess(cli,['app-server','--stdio'],{windowsHide:true,stdio:['pipe','pipe','ignore']});}
    catch{return finish(fail('CLI_MISSING'))}
    process.once('exit',close);
    const unavailable=()=>finish(fail('UNAVAILABLE'));
    child.on('error',unavailable).on('close',unavailable);
    child.stdin.on('error',unavailable);
    child.stdout.on('error',unavailable);
    const send=m=>{if(!done)try{child.stdin.write(JSON.stringify(m)+'\n')}catch{unavailable()}};
    lines=readline.createInterface({input:child.stdout});
    lines.on('line',s=>{
      if(done||s.length>2*1024*1024)return;
      let msg;try{msg=JSON.parse(s)}catch{return}
      if(msg?.id!==expected)return;
      if(msg.error)return finish(fail(expected===1?'HANDSHAKE':'CHECK_LOGIN'));
      if(expected===1){
        expected=2;
        send({method:'initialized',params:{}});
        send({id:2,method:'account/rateLimits/read',params:{}});
      } else {
        const {ok,planLabel,queryOk,windows,observedAt,errorCode}=normalizeLimits(msg.result);
        finish({ok,queryOk,windows,observedAt,errorCode,...(planLabel&&planLabel!=='未知套餐'&&/^[a-z0-9_ -]{1,24}$/i.test(planLabel)?{planLabel}:{})});
      }
    });
    send({id:1,method:'initialize',params:{clientInfo:{name:'faust_dragon',title:'星翎',version:'2.0.0'}}});
  });
}
export class QuotaFeed {
  constructor(publish,read=async(signal)=>getQuota(await codexCli(),{signal}),interval=60000,onStart=()=>{}){
    this.publish=publish;this.read=read;this.interval=interval;this.next=0;this.fails=0;
    this.onStart=onStart;
  }
  async refresh(){
    if(this.job || Date.now()<this.next || this.closed)return;
    this.next=Date.now()+10000;clearTimeout(this.timer);
    const job=this.job=new AbortController();
    this.onStart(this.next);
    let data;
    try{data=await this.read(job.signal)}catch{data={ok:false,windows:[],errorCode:'UNAVAILABLE'}}
    if(job.signal.aborted || this.closed)return;
    this.job=null;
    this.fails=data.ok?0:Math.min(this.fails+1,3);
    // Do not mix a previous login's quota with a failed read.
    this.publish(data);
    let delay=Math.min(300000,this.interval*2**this.fails);
    for(const w of data.windows)if(w.resetsAt && w.resetsAt*1000>Date.now())delay=Math.min(delay,Math.max(this.next-Date.now()+200,w.resetsAt*1000-Date.now()+1800));
    this.timer=setTimeout(()=>this.refresh(),delay);
  }
  close(){this.closed=true;clearTimeout(this.timer);this.job?.abort()}
}
