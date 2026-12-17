// Loaded as a plain script for the offline viewer, and as a dedicated local
// Worker for the desktop. Both paths share precisely the same pixel kernel.
(()=>{
'use strict';
const abs=Math.abs;
const smooth=t=>{const x=Math.min(1,Math.max(0,t));return x*x*(3-2*x)};
const costs=Uint8Array.from({length:25},(_,n)=>n<7?5:n<15?3:1);
function create(pixels,key) {
  const {width:w,height:h,data:p}=pixels, stride=w*4;
  const input=new Uint8ClampedArray(p);
  const dragon=key==='dragon';
  const lo=key==='tearest'||key==='silkseat'||key==='sleeveflounce'?220:key==='drink'?124:dragon?78:key==='plume'?42:14;
  const hi=key==='tearest'||key==='silkseat'||key==='sleeveflounce'?249:dragon?235:240;
  const alpha=Uint8ClampedArray.from({length:256},(_,a)=>Math.round(255*smooth((a-lo)/(hi-lo))));
  const stats={width:w,height:h,cleared:0,changed:0};
  let row=0;
  function advance(rows){
    const end=Math.min(row+rows,h);
    let changed=0,cleared=0;
    for(;row<end;row++){
      const offset0=row*stride+3;
      for(let x=0,j=offset0;x<w;x++,j+=4){
        const a=input[j];
        if(a<=lo){if(a)cleared++;p[j]=0;continue}
        // Feather the guardian texture on all four sides to remove its straight crop.
        p[j]=dragon?alpha[a]*smooth((Math.min(x,row,w-x-1,h-row-1)-1)/18):alpha[a];
        if(a<228||!row||row===h-1||!x||x===w-1)continue;
        const r=input[j-3],g=input[j-2],b=input[j-1];
        let rr=r*14,gg=g*14,bb=b*14,s=14;
        for(let offset=-stride;offset<=stride;offset+=stride){
          for(let dx=-4;dx<=4;dx+=4){
            if(!offset&&!dx)continue;
            const i=j+offset+dx;if(input[i]<224)continue;
            const dist=abs(input[i-3]-r)+abs(input[i-2]-g)+abs(input[i-1]-b);
            if(dist>=25)continue;
            const weight=costs[dist];
            rr+=input[i-3]*weight;gg+=input[i-2]*weight;bb+=input[i-1]*weight;s+=weight
          }
        }
        p[j-3]=rr/s;p[j-2]=gg/s;p[j-1]=bb/s;
        if(p[j-3]!==r||p[j-2]!==g||p[j-1]!==b)changed++
      }
    }
    stats.cleared+=cleared;stats.changed+=changed;
    return row>=h;
  }
  return {advance,stats}
}
// Never accept an arbitrary URL. Both sides validate the basename and the
// worker only resolves it relative to its own installed UI directory.
const bundled=new Set(('idle low scholar high archer moonveil sovereign mother plume dragon doze sirius parfait orrery nocturne folio tearest tealift teasip drink cuddle windup canary puzzle rhythm microcosm descend horology bobbin spinner chime bobbinbow luthier archivist silkseat sleeveflounce').split(' '));
const approved=id=>bundled.has(id);
if(typeof window!=='undefined'){
  window.TextureKernel=Object.freeze({create,approved});return
}
self.onmessage=async({data})=>{
  const {key,id}=data;
  let img=data.img,surface,bitmap;
  try{
    if(id){
      if(!approved(id))throw Error('Unknown asset');
      const url=new URL('../art/'+id+'.png',self.location.href);
      if(url.protocol!=='file:'||url.host)throw Error('Not local');
      const res=await fetch(url,{credentials:'omit',mode:'same-origin',redirect:'error'});
      if(!res.ok)throw Error('No art');
      img=await createImageBitmap(await res.blob())
    }
    const w=img.width,h=img.height;
    surface=new OffscreenCanvas(w,h);
    const ctx=surface.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(img,0,0);
    const pixels=ctx.getImageData(0,0,w,h);
    const job=create(pixels,key);
    job.advance(h);
    ctx.putImageData(pixels,0,0);
    bitmap=surface.transferToImageBitmap();
    self.postMessage({stats:{...job.stats,mode:'worker',transport:id?'package':'bitmap'},image:bitmap},[bitmap]);
  }catch{
    bitmap?.close();self.postMessage(null)
  }finally{
    img?.close();
    if(surface){surface.width=0;surface.height=0}
  }
};
})();
