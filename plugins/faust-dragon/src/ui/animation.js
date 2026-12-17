(()=>{
'use strict';
const {sin,cos,PI,abs,sqrt}=Math,TAU=PI*2;
const {star,glow,clamp:bound,S,step,local,opacity,rand,make}=window.Cel;
const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
const stages=['low','medium','high','xhigh','max','ultra','persistent'];
const labels={idle:'待机',off:'关闭',minimal:'最小',low:'低',medium:'中',high:'高',xhigh:'极高',max:'Max',ultra:'Ultra',persistent:'Persistent'};
const colors=['#a8b8ff','#b5baff','#b3bfff','#c1b5ff','#dbc0ff','#c8beff','#c5c7ff'];
const files={idle:'idle',low:'low',medium:'scholar',high:'high',xhigh:'archer',max:'moonveil',ultra:'sovereign',persistent:'mother'};
// Uniform-scale placement in the original 1024 x 1536 source plane.
const shape={
  idle:[550,94,[452,347,32,12,-.17],[559,332,31,12,-.07],[514,483]],
  low:[527,117,[453,338,32,17,-.15],[559,324,31,17,-.10],[516,483]],
  medium:[550,100,[474,286,27,14,-.28],[553,271,26,14,-.21],[540,412]],
  high:[588,77,[465,275,22,9,-.15],[543,263,22,9,-.12],[518,401]],
  xhigh:[609,62,[499,225,18,8,-.18],[562,212,18,9,-.12],[574,339]],
  max:[616,60,[495,224,18,9,-.12],[557,220,18,9,-.1],[534,343]],
  ultra:[587,95,[486,212,17,8,-.1],[543,203,16,7,-.14],[523,339]],
  persistent:[575,110,[485,185,14,7,-.08],[536,179,14,7,-.08],[518,397]]
};
const clockDress={low:'bobbin',medium:'spinner',high:'chime',xhigh:'bobbinbow',max:'luthier',ultra:'archivist',persistent:'horology'};
const watchLoc={low:[516,508],medium:[534,435],high:[514,413],xhigh:[584,357],max:[535,354],ultra:[524,338],persistent:[516,310]};
const layer=new Map(),jobs=new Map(),telemetry={};
function fetchArt(key){
  if(!jobs.has(key)){
    const f=files[key]||key;
    jobs.set(key,TextureLoader.open(window.DragonAssets?.[f]||'../art/'+f+'.png',key).then(({image,stats})=>{
      telemetry[key]=stats;layer.set(key,image);return key
    }).catch(error=>{jobs.delete(key);throw error}));
  }
  return jobs.get(key);
}
function load(key,machine=false,rest=false){
  if(!Object.hasOwn(files,key))throw Error('Unknown form');
  const n=stages.indexOf(key);
  const extra=rest&&n>=0?[Reverie.keys(n,machine),...(n===6?['tealift','teasip','silkseat','descend','sleeveflounce']:[])]:[];
  return Promise.all([fetchArt(machine&&clockDress[key]||key),...extra.map(fetchArt),...(n>=0?[fetchArt('plume')]:[]),...(n>=5?[fetchArt('dragon')]:[])]);
}
async function preload(){
  for(const k of [...stages,'idle']){
    await load(k,false,true);
    if(clockDress[k])await fetchArt(clockDress[k]);
    const id=Reverie.keys(stages.indexOf(k),true);
    if(id&&Reverie.info[id]&&(!window.DragonAssets||window.DragonAssets[id]))await fetchArt(id);
    await new Promise(r=>setTimeout(r,32))
  }
}
function blink(t){
  const r=t%9.67;
  return Math.max(0,1-abs(r-2.13)/.115,1-abs(r-5.88)/.135,1-abs(r-6.17)/.085);
}
function eye(c,e,gaze,fx,t){
  const [x,y,w,h,a]=e;
  c.save();c.translate(x,y);c.rotate(a);
  // A tiny solid spindle ensures the vertical pupil survives downsampling.
  c.save();c.translate(gaze*w*.055,0);c.beginPath();c.moveTo(0,-h*.76);
  c.bezierCurveTo(-w*.155,-h*.35,-w*.102,h*.25,0,h*.69);
  c.bezierCurveTo(w*.102,h*.25,w*.155,-h*.35,0,-h*.76);
  c.fillStyle='#32205d';c.fill();c.restore();
  c.fillStyle='#fff';c.beginPath();c.arc(-w*.17,-h*.33,h*.115,0,TAU);c.fill();
  if(fx)star(c,w*.25,h*.23,h*.22,'#fff',.53+.37*sin(t*2.2));
  c.restore();
}
// Eyelids traced in a local facial coordinate system (326 × 111). Each
// portrait has distinct lash tails, tilt and curvature. The lid starts above
// the upper ink, not at the pupil. A single tapered lash follows the fold.
const eyes={
  idle:[[55,68,134,52,45,79],[272,37,191,43,30,61]],
  low:[[46,64,130,52,39,84],[278,37,190,41,23,70]],
  medium:[[54,70,144,56,44,89],[272,36,183,51,27,71]],
  high:[[50,68,130,55,47,81],[273,34,193,45,26,61]],
  xhigh:[[57,71,141,58,51,82],[268,36,185,53,30,65]],
  max:[[56,59,139,56,43,79],[270,41,190,56,37,67]],
  ultra:[[54,68,141,55,42,80],[267,34,187,51,27,62]],
  persistent:[[49,65,137,56,45,83],[269,35,191,49,32,68]]
};
function lids(c,key,le,re,amount){
  if(amount<.035)return;
  const u=smooth(Math.min(1,amount*1.21));
  const span=eyeSpan(key);
  c.save();
  c.translate((le[0]+re[0])*.5,(le[1]+re[1])*.5);c.scale(span/326,span*.34/111);c.translate(-163,-55.5);
  for(const [x0,y0,x1,y1,top,base] of eyes[key]){
    const w=abs(x1-x0),dir=Math.sign(x1-x0),edge=y0+(base-y0)*u*.35,inner=y1+(base-y1)*u*.38;
    const apex=top+(base-top)*u;
    const p1=apex*1.36-edge*.36,p2=apex*1.36-inner*.36;
    c.save();c.translate(x0,0);c.scale(dir,1);
    const skin=c.createLinearGradient(0,top-12,0,base+7);skin.addColorStop(0,'#ffefe600');skin.addColorStop(10/(base+19-top),'#ffede4');skin.addColorStop(.63,'#fee7df');skin.addColorStop(1,'#ffe3dd');
    c.beginPath();c.moveTo(-1,y0-3);
    c.bezierCurveTo(.24*w,top-12,.79*w,top-9,w+1,y1-4);
    c.lineTo(w,inner+1);
    c.bezierCurveTo(.81*w,p2+3,.35*w,p1+3,0,edge+1);
    c.closePath();c.fillStyle=skin;c.fill();
    c.beginPath();c.moveTo(.01*w,edge-4);
    c.bezierCurveTo(.24*w,p1-4,.68*w,p2-4,.955*w,inner);
    c.bezierCurveTo(.7*w,p2+1,.33*w,p1+4,.07*w,edge+2);
    c.lineTo(.12*w,edge+.2);c.closePath();
    c.fillStyle='#553149';c.fill();
    c.restore();
  }
  c.restore();
}
const eyeSpan=key=>({idle:300,low:300,medium:244,high:218,xhigh:181,max:181,ultra:166,persistent:140}[key]);

function drift(key,t,motion=true){
 if(!motion)return [0,0];
 const n=stages.indexOf(key),i=n+1,u=t*[1.3,1.68,2.1,1.91,1.76,1.55,1.33,1.12][i]+.31*n;
 return [(1.26+i*.15)*sin(u*.68),[2.8,3.2,6.4,4.4,5.9,4.5,5.7,4.8][i]*sin(u)+1.3*sin(.84*u)]
}
function body(c,key,t,fx,look,motion,options){
 const [height,top,le,re,baseJewel]=shape[key],size=height/1536;
 const jewel=options.machine&&watchLoc[key]||baseJewel;
 const n=stages.indexOf(key),model=layer.get(options.machine&&clockDress[key]||key);
 if(!model)return;
 c.save();c.translate(0,top);c.scale(size,size);c.translate(-512,0);
 if(n===6&&fx)Reverie.aureole(c,model,0,0,1024,1536,.84+.08*sin(t*1.12));
 c.drawImage(model,0,0,1024,1536);
 const lid=motion?blink(t):0;
 eye(c,le,look,fx,t);eye(c,re,look,fx,t);lids(c,key,le,re,lid);
 if(key==='low'){
    const dx=1.25*sin(t*1.87),py=395+2.4*sin(t*1.64);
    c.save();c.translate(530+dx,py);c.rotate(-.24);
    c.beginPath();c.moveTo(0,-11);c.bezierCurveTo(-2,-7,-10,5,0,6);c.bezierCurveTo(9,5,2,-6,0,-11);
    c.fillStyle='#dae3ff';c.fill();c.strokeStyle='#8599cb';c.lineWidth=1.3;c.stroke();
    star(c,1,2.2,2.3,'#fff');c.restore();
  }

 if(fx){
   const [x,y]=jewel,q=.5+.49*cos(t*1.53),s=n===6?1.7:n>=4?.97:.81;
   glow(c,x,y,s*(41+13*q),'#a89fff',.35+.18*q);
   star(c,x,y,s*(11+q*8),'#fff',.92,t*.1)
 }
 c.restore();
 Cosmos.vestments(c,n,t,false,options.b,(jewel[0]-512)*size,top+jewel[1]*size,top,fx)
}
function center(key,m){
 const [height,top,,,j0]=shape[key],d=height/1536,j=m&&watchLoc[key]||j0;
 return [(j[0]-512)*d,top+j[1]*d]
}
function layerMagic(c,level,t,fx,b,d,spread,front,cheap){
 const {key,machine:m,variant:v}=level,n=stages.indexOf(key);
 if(n<0||d<=.001)return;
 c.save();c.globalAlpha*=S(d);
 if(!front){
   if(fx)Cosmos.dust(c,n,t,m,b,false,cheap);
   Cosmos.heavens(c,n,t,m,b,fx,cheap,v);
   if(fx)Cosmos.skyway(c,n,t,false,b,false,fx,cheap,v);
   Flight.wings(c,n,t,false,b,spread,layer.get('plume'),fx,cheap);
   if(n>=5)Cosmos.guardian(c,n,t,false,b,layer.get('dragon'),fx);
   if(n===5)Regalia.bladeArray(c,t,false,b,d,false);
 }else{
   if(fx)Cosmos.skyway(c,n,t,false,b,true,fx,cheap,v);
   if(n===5&&!m)Regalia.bladeArray(c,t,false,b,d,true);
   if(fx)Cosmos.dust(c,n,t,m,b,true,cheap);
 }
 c.restore();
}
function passage(c,t,x,y,p,up,cheap){
 const q=sin(PI*p),h=up?p:1-p;
 if(q<.001)return;
 const flare=1-step(abs(p-.46),.01,.205);
 glow(c,x,y,41+81*q,'#9685ff',q);
 glow(c,x,y,63+flare*284,'#d5ccff',.95*flare);
 glow(c,x,y-30,36+flare*173,'#fffaff',.95*flare);
 star(c,x,y,9+80*q,'#fffaff',q,.19*cos(t));
 const radius=24+304*step(h,.08,.87);
 local(c,x,y+123*S(h),t*.42,1,.89,c=>{
   c.globalAlpha*=q*.85;
   for(let i=0;i<6;i++){
    c.rotate(PI/3);
    Cel.arc(c,radius,.1,.64,'#ac9fff',2.3);
    Cel.arc(c,radius,.05,.84,'#fff8ff',1.1);
    star(c,radius,0,12,'#fff',1)
   }
 });
 opacity(c,q,c=>{
   for(let i=0;i<(cheap?15:34);i++){
     const a=2.4*i+t*.5+(up?1:-1)*p*1.69;
     const u=bound(h*1.28-rand(i)*.32);
     const rr=u*(155+rand(i*2)*192),dx=x+rr*cos(a),dy=y+rr*(.97*sin(a)+.46);
     if(i%4===0)local(c,dx,dy,a+.5,1,1,c=>Flight.down(c,.59+.31*rand(i)));
     else star(c,dx,dy,5+q*13*rand(i*5),'#fffaff',1,a)
   }
 })
}
function scene(key,machine=false,variant='astra'){return {key,machine:!!machine,variant}}
function weapon(c,n,t,m,b,d,fx,v){
 if(n<0||d<.001)return;
 (m&&window.Arsenal?Arsenal:Regalia).arm(c,n,t,m,b,d,fx,v)
}
function render(c,key,t=0,b=0,fx=true,look=0,motion=true,previous=null,phase=1,opts={}){
 const n=stages.indexOf(key);
 const cur=scene(key,opts.machine,opts.variant),old=typeof previous==='string'?scene(previous,opts.machine,opts.variant):previous;
 const transition=old&&phase<1,up=!old||n>=stages.indexOf(old.key);
 const p=transition?bound(phase):1,cheap=!!opts.cheap;
 if(!motion)t=.75;
 const [x,y]=drift(key,t,motion),[dx,dy]=transition?drift(old.key,t,motion):[x,y];
 const k=S(p),[w,h]=[c.canvas.width,c.canvas.height],scale=Math.min(w/764,h/764);
 c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
 c.setTransform(scale,0,0,scale,w/2,(h-764*scale)/2);
 c.lineJoin='round';c.lineCap='round';c.imageSmoothingEnabled=true;c.imageSmoothingQuality=opts.proof?'high':'low';
 if(opts.flip)c.scale(-1,1);
 c.translate(dx+(x-dx)*k,dy+(y-dy)*k+(opts.bounce||0));
 const [hx,hy]=center(key,cur.machine),[hx0,hy0]=transition?center(old.key,old.machine):[hx,hy];
 const cx=hx0+(hx-hx0)*k,cy=hy0+(hy-hy0)*k;
 const r=!transition&&n>=0?bound(opts.rest||0):0;
 const wait=bound(opts.wait||0);
 const quiet=step(r,.055,.76);
 const infoNow=Reverie.info[Reverie.keys(n,cur.machine)];
 const sitting=r>0&&infoNow&&layer.has(Reverie.keys(n,cur.machine));
 const eclipse=up?.46:.48;
 const oldFactor=1-step(p,.24,.55),newFactor=step(p,.33,.8);
 const drawLayers=front=>{
   if(transition)layerMagic(c,old,t,fx,b,oldFactor,1-.86*step(p,.06,.56),front,cheap);
   layerMagic(c,cur,t,fx,b,newFactor*(1-quiet-.33*wait*(1-quiet)),(.19+.81*step(p,.42,.95))*(1-.74*quiet-.2*wait),front,cheap);
   if(sitting){
      if(!front)Ritual.haven(c,n,t,cur.machine,b,r,layer,fx,cheap,cur.variant);
      Reverie.seat(c,n,t,cur.machine,b,r,fx,front);
   }
 };
 drawLayers(false);
 const paint=(lvl,ctx=c)=>body(ctx,lvl.key,t,fx,look,motion,{...lvl,b});
 if(sitting){
    Ritual.sit(c,n,t,cur.machine,b,r,layer,fx,look,motion,opts,shape[key],g=>paint(cur,g),eye,blink);
 }else if(transition&&p<.76&&(old.key!==cur.key||old.machine!==cur.machine)){
   // Keep a single face through the change; a wave of light is the moving seam.
   const edge=cy+(up?1:-1)*(p-eclipse)*2220;
   const cut=new Path2D();cut.moveTo(-413,edge-44);cut.quadraticCurveTo(0,edge+59,413,edge-44);
   const side=up?-1:1;
   const mask=new Path2D(cut);mask.lineTo(413,side*1800);mask.lineTo(-413,side*1800);mask.closePath();
   const rest=new Path2D(mask);rest.rect(-420,-1900,840,3800);
   c.save();c.clip(rest,'evenodd');paint(old);c.restore();
   c.save();c.clip(mask);paint(cur);c.restore();
   if(edge>60&&edge<701){
     const g=c.createLinearGradient(0,edge-40,0,edge+40);
     g.addColorStop(0,'#d9c9ff00');g.addColorStop(.5,'#fff8ffb9');g.addColorStop(1,'#c4c0ff00');
     c.fillStyle=g;c.fillRect(-128,edge-40,256,80)
   }
 }else paint(transition&&p<eclipse?old:cur);
 if(transition)weapon(c,stages.indexOf(old.key),t,old.machine,b,1-step(p,.02,.42),fx,old.variant);
 weapon(c,n,t,cur.machine,b,step(p,.43,.89)*(1-step(r,.02,.295))*(1-wait*.78),fx,cur.variant);
 drawLayers(true);
 if(wait>.01&&n>=0)Ritual.awaiting(c,n,t,cur.machine,wait*(1-quiet));
 if(transition)passage(c,t,cx,cy,p,up,cheap);
 if(opts.surge>.01)opacity(c,opts.surge,c=>{glow(c,hx,hy,93,'#bda0ff',.63);star(c,hx,hy,52,'#fffaff',.84,t*.27)});
 c.restore();
}

const equal=(a,b)=>!!a&&!!b&&a.key===b.key&&a.machine===b.machine&&a.variant===b.variant;
class Director{
 constructor(){
   this.form=null;this.from=null;this.queue=null;this.p=1;this.fast=0;this.raw=0;this.boost=0;this.version=0;
   this.rest=0;this.wantRest=false;this.lift=0;this.tip=0;this.ritual=0;this.round=0;this.wait=0;this.waiting=false;
 }
 target(next,b,immediate=false,rest=false,wait=false){
   if(!Object.hasOwn(files,next.key))throw Error('bad form');
   this.fast=b?1:0;this.waiting=!!wait;
   this.wantRest=!!rest&&!wait&&next.key!=='idle';
   if(!this.form||immediate){
    this.form=next;this.from=this.queue=null;this.p=1;this.fast=this.raw=this.boost=this.fast;
    this.rest=Number(this.wantRest);this.lift=this.tip=this.ritual=0;this.wait=Number(this.waiting);return
   }
   if(equal(next,this.form)){this.queue=null;return}
   if(this.rest>0){this.queue=next;return}
   this.shift(next)
 }
 shift(next){
   this.queue=null;
   if(equal(next,this.form))return;
   if(!this.from){this.from=this.form;this.form=next;this.p=0;return}
   if(this.p<.2){
      this.form=next;
      if(equal(next,this.from)){this.form=this.from;this.p=1;this.from=null}
   }else this.queue=next
 }
 tick(dt){
   if(!(dt>0)||!this.form)return;
   this.raw=bound(this.raw+Math.sign(this.fast-this.raw)*dt/.74);
   this.boost=S(this.raw);
   this.wait=bound(this.wait+(this.waiting?1:-1)*dt/.48);
   if(this.from){
    this.p=bound(this.p+dt/(this.queue?.54:1.42));
    if(this.p>=1){this.from=null;if(this.queue)this.shift(this.queue)}
    return
   }
   if(!this.wantRest||this.queue){
     // Interrupt from the current physical position. Clear the rim before lowering the wrist.
     if(this.tip>0){this.tip=Math.max(0,this.tip-dt/.3);return}
     if(this.lift>0){this.lift=Math.max(0,this.lift-dt/.63);return}
     this.ritual=0;this.rest=bound(this.rest-dt/(this.queue?1.14:2.07));
     if(this.rest<=0&&this.queue)this.shift(this.queue);
     return
   }
   if(this.rest<1){this.rest=bound(this.rest+dt/(this.form.key==='persistent'?2.87:2.14));return}
   this.ritual+=dt;
   if(this.form.key!=='persistent')return;
   const span=10.35+3.14*rand(11+this.round);
   if(this.ritual>=span){this.ritual-=span;this.round++}
   const u=this.ritual;
   const rise=step(u,.31,1.82)*(1-step(u,3.65,5.18));
   const pour=step(u,1.97,2.61)*(1-step(u,2.91,3.53));
   // Approach even during an interrupted wake/reseat. Never restart a sip from the wrong end.
   const approach=(v,target,d)=>v+bound(target-v,-dt/d,dt/d);
   if(this.tip>0&&rise<1){this.tip=Math.max(0,this.tip-dt/.39);return}
   this.lift=approach(this.lift,rise,.85);
   this.tip=this.lift>.999?approach(this.tip,pour,.4):0;
 }
}
const profiles={high:[60,1.84],balanced:[60,1.32],eco:[30,.98]};
class Muse {
 constructor(canvas,start=true){
  this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:true,desynchronized:false});
  this.d=new Director();this.key=null;this.fx=this.motion=true;this.last=0;this.next=0;this.t=0;this.dirty=true;
  this.gaze=0;this.target=0;this.pressAt=-5000;this.samples=[];this.times=[];this.total=0;this.since=0;
  this.profile='balanced';this.detail=0;this.struggle=0;this.range=420;this.limit=60;this.enabled=true;this.running=false;
  this.loop=now=>{if(!this.running)return;this.handle=requestAnimationFrame(this.loop);this.frame(now)};
  if(start)this.start()
 }
 start(){if(!this.running){this.running=true;this.since=this.struggle=0;this.samples=[];this.times=[];this.next=this.last=0;this.handle=requestAnimationFrame(this.loop)}}
 stop(){this.running=false;cancelAnimationFrame(this.handle);this.fps=0}
 active(on){if(on&&!this.running)this.start();else if(!on&&this.running)this.stop()}
 press(){this.pressAt=performance.now();this.dirty=true}
 size(width){
   this.range=width||this.range;
   const d=profiles[this.profile][1]*[1,.81,.67][this.detail];
   const px=Math.max(220,Math.min(1792,Math.round(this.range*d*Math.max(1,Math.min(1.62,devicePixelRatio)))));
   if(this.canvas.width!==px||this.canvas.height!==px){this.canvas.width=this.canvas.height=px;this.dirty=true}
 }
 options(o={}){
   const q=o.quality in profiles?o.quality:'balanced';
   if(this.profile!==q){this.profile=q;this.detail=0;this.times=[];this.since=this.next=this.struggle=0;this.samples=[]}
   this.limit=Math.min(profiles[q][0],o.fps||60);
   this.motion=o.motion!==false;this.fx=o.fx!==false;this.flip=!!o.flip;
   this.dirty=true;
   if(!this.motion&&this.d.form)this.d.target(this.d.queue||this.d.form,this.d.fast,true,this.d.wantRest,this.d.waiting);
   this.size(o.width)
 }
 async change(key,fast,machine=false,variant='astra',immediate=false,rest=false,wait=false){
   const id=++this.d.version;await load(key,machine,rest);
   if(id!==this.d.version)return false;
   this.key=key;this.d.target(scene(key,machine,variant),fast,immediate||!this.motion,rest,wait);
   this.dirty=true;return true
 }
 frame(now){
   if(!this.d.form||now<this.next-.8||!this.motion&&!this.dirty)return;
   const fps=this.detail===2?Math.min(this.limit,40):this.limit;
   const period=1000/fps,dt=this.last?Math.min(.15,(now-this.last)/1000):0;
   this.next=this.next&&now-this.next<period*1.5?this.next+period:now+period;
   this.last=now;this.t+=dt;this.d.tick(dt);this.dirty=false;
   const begin=performance.now(),x=this.d.form;
   const u=(now-this.pressAt)*.001,active=this.motion&&u>=0&&u<.56;
   this.gaze+=(this.target-this.gaze)*(1-Math.exp(-14*dt));
   const pulse=sin(PI*this.d.raw);
   render(this.c,x.key,this.t,this.d.boost,this.fx,this.gaze,this.motion,this.d.from,this.d.p,
    {machine:x.machine,variant:x.variant,flip:this.flip,cheap:this.detail>0||this.profile==='eco',bounce:active?sin(u*17)*10*Math.exp(-7*u):0,surge:pulse,rest:this.d.rest,lift:this.d.lift,tip:this.d.tip,ritual:this.d.ritual,wait:this.d.wait});
   this.total++;this.samples.push(now);this.times.push(performance.now()-begin);
   if(this.samples.length>180)this.samples.shift();
   if(!this.since)this.since=now;
   if(now-this.since>=1900){
     const a=this.samples.filter(v=>v>=this.since);
     this.fps=a.length>1?(a.length-1)*1000/(a.at(-1)-a[0]):0;
     this.ms=this.times.reduce((s,v)=>s+v,0)/Math.max(1,this.times.length);
     if(this.motion&&this.profile!=='eco'&&(this.fps<fps*.76||this.ms>period*.83)){
       if(++this.struggle>=2&&this.detail<2){this.detail++;this.size();this.struggle=0}
     }else this.struggle=0;
     this.since=now;this.times=[];
   }
 }
}
window.Dragon={Muse,Director,scene,stages,labels,colors,files,clockDress,load,preload,render,telemetry,shape,eyeSpan,drift};
})();
