// Aggregate local turn markers only. No JSON deserialization, no content,
// paths or IDs sent to either renderer. Do not infer work from file writes.
import fs from 'node:fs';
import {promises as io} from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const day=86400000,block=128*1024;
const entry=/^\d{4}\/\d{2}\/\d{2}\/rollout-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.jsonl$/i;
const event=Buffer.from('"type":"event_msg","payload":{"type":"');
const prefix=/^\{"timestamp":"[0-9TZ:.\-+]{18,35}",(?:"ordinal":[0-9]{1,20},)?$/;
const markers=['task_started','task_complete','turn_aborted','turn_started','turn_complete','turn_cancelled','task_cancelled']
  .map(name=>[Buffer.from(name+'"'),name.endsWith('_started')]);
export function newestMarker(buffer,atStart=true,completeBeyond=false){
  // A marker must start a complete top-level event header. A string in a
  // tool result, a truncated append or a nested object is never a signal.
  const end=completeBeyond?buffer.length:buffer.lastIndexOf(10);
  if(end<0)return null;
  for(let pos=end;pos>0;){
    pos=buffer.lastIndexOf(event,pos-1);
    if(pos<0)break;
    const off=pos+event.length;
    const mark=markers.find(([key])=>off+key.length<end&&buffer.subarray(off,off+key.length).equals(key)
      &&[44,125].includes(buffer[off+key.length]));
    if(!mark)continue;
    const start=buffer.lastIndexOf(10,pos)+1;
    if((start||atStart)&&pos-start<96&&prefix.test(buffer.toString('utf8',start,pos)))return mark[1];
  }
  return null;
}
async function readMarker(file,size,previous){
  const partial=previous&&size>previous.size;
  const limit=Math.max(0,size-32*1024*1024,partial?previous.boundary-256:0);
  const handle=await io.open(file,'r');
  let boundary=0;
  try{
    for(let end=size;end>limit;){
      const start=Math.max(limit,end-block);
      const buf=Buffer.alloc(end-start);
      const {bytesRead}=await handle.read(buf,0,buf.length,start);
      if(bytesRead!==buf.length)throw Error('changed');
      const completeBeyond=boundary>end;
      const nl=buf.lastIndexOf(10);
      if(!boundary&&nl>=0)boundary=start+nl+1;
      const found=newestMarker(buf,start===0,completeBeyond);
      if(found!==null)return {busy:found,boundary};
      if(start===limit)break;
      // Overlap by more than the longest accepted header. A newline
      // already found farther right also terminates a spanning record.
      end=start+256;
    }
    return {busy:partial?previous.busy:null,boundary:boundary||(partial?previous.boundary:0)};
  }finally{await handle.close()}
}
export class LocalActivity{
  constructor(emit,{root=path.join(process.env.CODEX_HOME||path.join(os.homedir(),'.codex'),'sessions'),
                    settleMs=3850}={}){
    this.root=root;this.emit=emit;this.settleMs=settleMs;
    this.files=new Map();this.dirty=new Set();this.active=new Set();
    this.closed=false;this.ready=false;this.busy=false;this.ended=false;
  }
  publish(){
    if(this.closed)return;
    const value={localWatching:this.ready,localBusy:this.busy,localEnded:this.ended,
      localConcurrent:this.active.size>1};
    const key=JSON.stringify(value);
    if(this.sig!==key){this.sig=key;this.emit(value)}
  }
  update(){
    if(this.closed)return;
    if(this.active.size){
      clearTimeout(this.finish);this.finish=null;this.busy=true;this.ended=false;
    }else if(this.busy&&!this.finish){
      this.finish=setTimeout(()=>{
        this.finish=null;
        if(this.closed||this.active.size)return;
        if(this.reading||this.dirty.size){this.update();return}
        this.busy=false;this.ended=this.sawEnd;this.publish();
      },this.settleMs);
      this.finish.unref?.();
    }
    this.publish()
  }
  async inspect(rel){
    const file=path.join(this.root,rel);
    const previous=this.files.get(rel);
    try{
      const stat=await io.lstat(file);
      // An abandoned log can end in a start record after a crash. Do not
      // resurrect long-silent sessions at launch. A fresh write rechecks it.
      if(!stat.isFile()||stat.nlink!==1||stat.mtimeMs<this.earliest()||
         (!previous&&Date.now()-stat.mtimeMs>180000)){
        this.forget(rel);return;
      }
      if(previous&&stat.size===previous.size&&stat.mtimeMs===previous.time)return;
      if(await io.realpath(file)!==file){this.forget(rel);return}
      const result=await readMarker(file,stat.size,previous);
      if(this.closed)return;
      this.files.set(rel,{...result,size:stat.size,time:stat.mtimeMs});
      if(result.busy){
        this.active.add(rel);this.sawEnd=false;
      }else if(this.active.delete(rel)&&!this.active.size){
        this.sawEnd=result.busy===false;
      }
    }catch(e){if(e.code==='ENOENT')this.forget(rel)}
  }
  // Abandoned starts are not completion evidence. Discard the stale
  // observation, allowing the live toolbar to take over.
  earliest(){return Date.now()-Math.min(day/32,os.uptime()*1000+5000)}
  forget(rel){
    this.files.delete(rel);
    if(this.active.delete(rel))this.sawEnd=false;
  }
  async drain(){
    if(this.reading||this.closed||!this.dirty.size)return;
    this.reading=true;
    try{
      const jobs=Array.from(this.dirty);
      this.dirty.clear();
      for(const rel of jobs){
        if(this.closed)return;
        await this.inspect(rel);
      }
    }finally{this.reading=false;this.update()}
  }
  async index(dir=this.root,depth=0){
    if(this.closed)return;
    for(const f of await io.readdir(dir,{withFileTypes:true})){
      if(this.closed)return;
      const file=path.join(dir,f.name);
      if(depth<3&&f.isDirectory()&&(depth===0?/^\d{4}$/:/^\d{2}$/).test(f.name)){
        await this.index(file,depth+1).catch(()=>{});
      }else if(depth===3&&f.isFile()){
        const rel=path.relative(this.root,file).split(path.sep).join('/');
        if(entry.test(rel))this.dirty.add(rel);
      }
    }
  }
  async start(){
    if(this.closed||this.watcher)return;
    try{
      if(!path.isAbsolute(this.root)||/^[/\\]{2}/.test(this.root))throw Error('local path required');
      this.root=await io.realpath(this.root);
      if(this.closed)return;
      if(/^[/\\]{2}/.test(this.root))throw Error('local path required');
      this.watcher=fs.watch(this.root,{recursive:true,persistent:false},(_,name)=>{
        if(!name||this.closed)return;
        const rel=name.replaceAll('\\','/');
        if(entry.test(rel))this.dirty.add(rel);
      });
      this.watcher.on('error',()=>this.stop());
      await this.index();
      await this.drain();
      if(this.closed)return;
      this.ready=true;this.publish();
      this.poll=setInterval(()=>this.drain(),450);this.poll.unref?.();
      this.refresh=setInterval(()=>{
        for(const rel of this.active)this.dirty.add(rel);
        for(const [rel,f] of this.files)if(f.time<this.earliest())this.forget(rel);
        this.update();
      },15000);this.refresh.unref?.();
    }catch{this.stop()}
  }
  stop(){
    if(this.closed)return;
    this.closed=true;this.watcher?.close();
    clearTimeout(this.finish);clearInterval(this.poll);clearInterval(this.refresh);
    this.files.clear();this.active.clear();this.dirty.clear();
    this.emit({localWatching:false,localBusy:false,localEnded:false,localConcurrent:false});
  }
}
