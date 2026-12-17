// Only the packaged local sibling file is eligible. An inline/offline viewer
// never tries to open a URL and uses bounded main-thread slices instead.
(()=>{
'use strict';
const src=document.currentScript?.src;
const url=src&&src.startsWith('file:')&&location.protocol==='file:'?new URL('./texture-worker.js',src):null;
let permitted=!!url&&typeof Worker==='function'&&typeof OffscreenCanvas==='function'&&typeof createImageBitmap==='function';
let thread=null,reclaim=null,tail=Promise.resolve();
function release(){
  clearTimeout(reclaim);
  if(thread){thread.terminate();thread=null}
}
function defer(){
  if(globalThis.scheduler?.yield)return scheduler.yield();
  return new Promise(resolve=>{
    const ch=new MessageChannel();
    ch.port1.onmessage=()=>{ch.port1.close();ch.port2.close();resolve()};
    ch.port2.postMessage(0)
  })
}
function identify(src){
  if(typeof src!=='string'||src.startsWith('data:')||!url||url.host)return null;
  const asset=new URL(src,document.baseURI),id=asset.pathname.split('/').pop().slice(0,-4);
  if(!TextureKernel.approved(id)||new URL('../art/'+id+'.png',url).href!==asset.href)return null;
  return id
}
async function onThread(image,key,id){
  clearTimeout(reclaim);
  const img=id?null:await createImageBitmap(image);
  return new Promise((resolve,reject)=>{
    let timer;
    function settle(result){
      clearTimeout(timer);
      if(thread)thread.onmessage=thread.onerror=thread.onmessageerror=null;
      img?.close();
      if(result?.image&&result?.stats){
         reclaim=setTimeout(release,18000);
         resolve(result)
      }else reject(Error('Texture worker unavailable'))
    }
    try{
      thread??=new Worker(url,{name:'FAUST textures'});
      thread.onerror=event=>{event.preventDefault();settle(null)};
      thread.onmessageerror=()=>settle(null);
      thread.onmessage=({data})=>settle(data);
      timer=setTimeout(()=>settle(null),15000);
      thread.postMessage({img,key,id},img?[img]:[]);
    }catch{settle(null)}
  })
}
async function slices(image,key){
  const w=image.naturalWidth,h=image.naturalHeight;
  const surface=document.createElement('canvas');
  surface.width=w;surface.height=h;
  const ctx=surface.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0);
  let pixels;
  try{pixels=ctx.getImageData(0,0,w,h)}
  catch{surface.width=surface.height=0;return {image,stats:{raw:true,mode:'raw'}}}
  const job=TextureKernel.create(pixels,key);
  let next=performance.now()+3;
  while(!job.advance(12)){
    if(performance.now()>=next){await defer();next=performance.now()+3}
  }
  ctx.putImageData(pixels,0,0);
  const rendered=document.createElement('canvas');
  rendered.width=w;rendered.height=h;rendered.getContext('2d').drawImage(surface,0,0);
  surface.width=surface.height=0;
  return {image:rendered,stats:{...job.stats,mode:'sliced'}}
}
async function prepare(image,key,src){
  const id=identify(src);
  if(permitted&&(id||image)){
    try{
      const output=await onThread(image,key,id);
      // Match the original drawing's GPU-resident final blit. Drawing a
      // software-backed bitmap directly would otherwise introduce a +/-1 RGB
      // rounding difference along a small number of translucent edge texels.
      try{
        const rendered=document.createElement('canvas');
        rendered.width=output.image.width;rendered.height=output.image.height;
        rendered.getContext('2d').drawImage(output.image,0,0);
        return {image:rendered,stats:output.stats}
      }finally{output.image.close()}
    }
    catch{release();permitted=false}
  }
  if(!image){
    if(!id&&!/^data:image\/png;base64,/i.test(src))throw Error('Texture source outside art catalog');
    image=new Image();image.src=src;await image.decode()
  }
  return slices(image,key)
}
function enqueue(image,key,src){
  // Bound decoded scratch allocations. A rejected job never blocks the next one.
  const result=tail.then(()=>prepare(image,key,src));
  tail=result.then(()=>{},()=>{});
  return result
}
window.TextureLoader=Object.freeze({clean:(img,key)=>enqueue(img,key,null),open:(src,key)=>enqueue(null,key,src)});
})();
