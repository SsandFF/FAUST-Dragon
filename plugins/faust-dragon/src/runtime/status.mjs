import readline from 'node:readline';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
export const efforts=['minimal','off','low','medium','high','xhigh','max','ultra','persistent'];
const words={priority:'fast',fast:'fast',default:'standard',standard:'standard',ultrafast:'other'};
const oneOf=(a,v)=>a.includes(v)?v:null;
export function parseTop(text) {
  // Only two whitelisted scalar values before the first TOML table.
  const out={effort:null,speed:null};
  for(const line of text.split(/\r?\n/)){
    if(/^\s*(?:\[|[^#]*['"]{3})/.test(line))break;
    const m=/^\s*(model_reasoning_effort|service_tier)\s*=\s*(['"])([a-z]{2,16})\2\s*(?:#.*)?$/.exec(line);
    if(!m)continue;
    if(m[1]==='model_reasoning_effort')out.effort=oneOf(efforts,m[3]==='none'?'off':m[3]);
    else out.speed=Object.hasOwn(words,m[3])?words[m[3]]:null;
  }
  return out;
}
export const validModel=id=>typeof id==='string'&&id.length<=67&&/^(?:gpt-\d+(?:\.\d+)?|codex)(?:-(?:astra|sol|luna|terra|codex|thinking|pro|mini|spark|[0-9]+))*$/.test(id);
export const validId=id=>typeof id==='string'&&/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id);
export function makeStatus(sample={},_ignored={},previous=null,now=Date.now()){
 const state=oneOf(['closed','minimized','live','ambiguous','no-label','unavailable'],sample.state)||'unavailable';
 // A tab can change before its input bar appears. Keep that identity only
 // inside the observer so the bridge can discard the previous character.
 const scoped=state==='live'||state==='no-label';
 const tab=scoped&&typeof sample.tab==='string'&&/^[a-f0-9]{16}$/.test(sample.tab)?sample.tab:null;
 const threadId=scoped&&validId(sample.threadId)?sample.threadId.toLowerCase():null;
 const source=state==='minimized'?['minimized']:state==='live'?['slider','composer']:[];
 let via=oneOf(source,sample.via),effort=via?oneOf(efforts,sample.effort):null;
 const model=effort&&validModel(sample.model)?sample.model:null;
 let when=effort?now:null;
 if(!effort&&previous?.effort&&previous.when&&['no-label','minimized'].includes(state)){
   const age=now-previous.when;
   if(age>=0&&age<(state==='minimized'?900000:1300)){
    via='last';when=previous.when;effort=previous.effort;
   }
 }
 const live=state==='live'&&!!effort&&!!via;
 const speed=live?oneOf(['fast15','fast','other','standard'],sample.speed):null;
 const speedVia=speed?'control':null;
 const task=live?oneOf(['active','idle','approval','tool'],sample.task):null;
 const scan=live&&Number.isSafeInteger(sample.scan)&&sample.scan>0?sample.scan:null;
 return {state,via:effort?via:null,effort,when,model,tab,threadId,speed,speedVia,task,scan,menu:live&&sample.menu===true,accelerated:speed==='fast15'||speed==='fast'};
}
export class Sensor {
  constructor(emit,{heartbeats=false}={}){this.emit=emit;this.heartbeats=heartbeats;this.current=null;this.quitting=false;this.fails=0}
  start(){
    if(this.quitting||this.proc)return;
    let last=Date.now(),liveAt=0;
    const file=fileURLToPath(new URL('./Flow.exe',import.meta.url));
    const proc=this.proc=spawn(file,[],{windowsHide:true,stdio:['pipe','pipe','ignore']});
    let observed={};
    const publish=()=>{
      const s=makeStatus(observed,{},this.current);
      const previous=this.current;
      this.current=s;
      if(!previous || this.heartbeats || ['via','effort','speed','speedVia','state','task','model','tab','threadId','menu'].some(key=>previous[key]!==s[key]))this.emit(s);
    };
    publish();
    const stream=readline.createInterface({input:proc.stdout});
    stream.on('line',line=>{
      if(this.quitting || this.proc!==proc || line.length>350)return;
      let sample;try{sample=JSON.parse(line)}catch{return}
      if(!sample||typeof sample!=='object')return;
      observed=sample;
      last=Date.now();liveAt ||=last;
      if(last-liveAt>20000)this.fails=0;
      publish();
    });
    const timer=setInterval(()=>{
      if(Date.now()-last>18000){proc.kill();return}
      if(this.current?.via==='last')publish();
    },750);
    const end=()=>{
      if(this.proc!==proc)return;
      this.proc=null;stream.close();clearInterval(timer);
      if(!this.quitting){
        observed={state:'unavailable'};this.current=null;publish();
        this.retry=setTimeout(()=>this.start(),Math.min(60000,1800*2**Math.min(this.fails++,5)));
      }
    };
    proc.on('error',end).on('close',end);
    proc.stdin.on('error',()=>{});proc.stdout.on('error',()=>proc.kill());
  }
  close(){this.quitting=true;clearTimeout(this.retry);this.current=null;this.proc?.stdin.end();this.proc?.kill()}
}
