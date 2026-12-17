// Shared rest staging. Coordinates are relative to the projected character.
(()=>{
'use strict';
const {pi,tau,sin,cos,clamp,S,step,line,ink,disk,arc,grad,local,opacity,glow,star,gem,cog,moon,prism,rand}=Cel;
const WHITE='#fffaff',ICE='#c7ceff',IRIS='#b394ef';
const mix=(x,y,k)=>x+(y-x)*k;
function awaiting(c,n,t,m,w){
 opacity(c,w,c=>local(c,116+3*n,152+5*sin(t*1.9),.07*sin(t),1,1,c=>{
    if(m)cog(c,0,0,24,12);
    disk(c,0,0,21,'#2b2544ee',ICE,1.45);
    for(let i=-1;i<2;i++){
      const u=(.5+.5*sin(t*3-i*1.45))**3;
      disk(c,i*9,1-u*3,2.6+u*.6,WHITE)
    }
 }))
}
function haven(c,n,t,m,b,r,layer,fx,cheap,variant){
 const u=step(r,.075,.84);
 if(u<=.001)return;
 opacity(c,u,c=>{
  if(n>=2){
    if(n===6)opacity(c,.69,c=>Cosmos.guardian(c,n,t,false,b,layer.get('dragon'),fx));
    const y=n===6?86:n===2?129:n===5?66:0;
    local(c,0,y,0,1,1,c=>opacity(c,n===6?.8:.49,c=>Cosmos.heavens(c,n,t*.44,m,b,fx,cheap,variant)));
  }
  if(fx)opacity(c,.5,c=>Cosmos.dust(c,n,t*.56,m,b,false,true));
 });
}

// Anchor the head, then let the skirt gather as the hips settle. The standing and
// seated drawings are placed by eye midpoint, not by the unrelated image bounds.
function anchor(shape,info,r){
 const [h,top,le,re]=shape;
 const [ih,it,x1,y1,x2,y2]=info;
 const ax=((le[0]+re[0])*.5-512)*h/1536,ay=top+(le[1]+re[1])*.5*h/1536;
 const bx=((x1+x2)*.5-512)*ih/1536,by=it+(y1+y2)*.5*ih/1536;
 const depth=step(r,.215,.887);
 const spring=sin(pi*step(r,.70,1))*clamp((by-ay)/17,-1,1)*3.4;
 const ex=mix(ax,bx,depth),ey=mix(ay,by,depth)+spring;
 const projected=clamp((re[0]-le[0])*h/((x2-x1)*ih),.91,1.09);
 const scale=1+(projected-1)*(1-depth);
 return {ex,ey,ax,ay,bx,by,scale,depth}
}
function lid(c,x,y,w,h,a,l){
 if(!h||l<=.04)return;
 local(c,x,y,a,w/22,h/10,c=>{
  const k=S(Math.min(1,l*1.37));
  const fold=new Path2D();fold.moveTo(-29,0);
  fold.bezierCurveTo(-22,-19,18,-25,25,-5);
  fold.bezierCurveTo(12,-12+33*k,-12,-12+34*k,-29,0);
  opacity(c,k,c=>ink(c,fold,grad(c,0,-24,0,9,['#ffede444','#ffede4','#ffe6dc'])));
  const p=new Path2D();p.moveTo(-29,-1);p.bezierCurveTo(-13,-19+33*k,11,-18+32*k,24,-6);
  p.bezierCurveTo(12,-14+32*k,-11,-13+32*k,-24,1);p.lineTo(-31,-5);
  opacity(c,k,c=>ink(c,p,'#553249'))
 })
}
function resting(c,n,t,m,b,r,layer,fx,look,motion,opts,eye,blink){
 const nm=Reverie.keys(n,m),img=layer.get(nm);
 const [height,top,x1,y1,x2,y2,w,h]=Reverie.info[nm],z=height/1536;
 const a=step(r,.33,.94),lever=opts.lift||0;
 c.save();c.translate(0,top);c.scale(z,z);c.translate(-512,0);
 if(n===6){
   if(fx)Reverie.aureole(c,img,0,0,1024,1536,.56+.066*sin(t*1.033));
   TeaArm.draw(c,layer.get('silkseat'),layer.get('sleeveflounce'),layer.get('tealift'),layer.get('teasip'),t,lever,m,fx,opts.tip||0,opts.ritual>3.65?1:0);
   if(m&&window.GearIdle)GearIdle.court(c,t,b,fx,lever);
 }else{
    const rig=m?window.GearIdle:window.RestFX;
    if(rig)rig.draw(c,img,n,t,b,fx,a,!!opts.cheap);else c.drawImage(img,0,0);
 }
 if(w&&lever<.8){
   const amount=motion?blink(t*1.07+.1*n):0,rot=Math.atan2(y2-y1,x2-x1);
   for(const [x,y] of [[x1,y1],[x2,y2]]){
     if(amount<.4)eye(c,[x,y,w,h,rot],look+.37*sin(t*.63),fx,t);
     lid(c,x,y,w,h,rot,amount)
   }
 }
 c.restore()
}
// At the instant the fingertips meet the saucer a moving oval of frost wraps the dress.
// The crescent reveals the new garment in front; the feet follow last.
function shade(c,n,m,t,r,e,front,fx){
 const k=step(r,.345,.618);
 const g=sin(pi*k);
 if(g<=.002)return;
 const radius=mix(136,216,k),y=e.ey-155+679*k;
 const q=front?1:-1;
 opacity(c,g,c=>{
  local(c,e.ex,y,0,1,1,c=>{
   const p=new Path2D();
   p.moveTo(-radius,-14);p.bezierCurveTo(-radius+43,q*33,radius-43,q*33,radius,-14);
   if(fx){
    const band=grad(c,-radius,0,radius,0,['#928bff00','#baa4ed83','#f4edffec','#abbcff9e','#afabed00']);
    line(c,p,band,22*g)
   }
   line(c,p,'#d3cbffaa',2.5);line(c,p,WHITE,1);
   for(let i=0;i<(m?8:12);i++){
     const u=(i*.618+k*.47)%1,dx=(2*u-1)*radius;
     const dy=-14+4*u*(1-u)*(14+q*31),sz=4+7*rand(i+n);
     if(m&&i%3===0)cog(c,dx,dy,sz,10);else star(c,dx,dy,sz,WHITE,.84,k+u*3);
   }
  })
 });
}
function cupArrival(c,t,r,e,shape,layer,m,fx){
 if(r<.115||r>.547)return;
 const u=step(r,.115,.326),v=step(r,.265,.475),z=shape[0]/1536;
 const x=e.ex+mix(2,6,v),y=e.ey+mix(205*z-36*(1-u),83,v);
 if(fx){
   const k=sin(pi*u);
   for(let i=0;i<13&&k>.002;i++){
     const ang=i*2.4+u*3.8,dist=(1-u)*(39+31*rand(i));
     star(c,x+cos(ang)*dist,y+sin(ang)*dist*.47,6+4*rand(i),WHITE,k,ang)
   }
   glow(c,x,y,17+41*k,'#c4b5ff',k);
 }
 const alpha=step(u,0,.71)*(1-step(r,.45,.55));
 opacity(c,alpha,c=>Reverie.stow(c,x,y,z*(1-.18*v),m,t,u,layer.get('tearest')));
}

// Feather the moving contact line in premultiplied alpha. Only the transition uses these
// two reusable surfaces, each registered in world space. The eyes and cup change within
// narrow independent time windows while the skirt is allowed to fall more slowly.
let mixer;
function reveal(c,k,eyeY,two,paintA,paintB){
 if(k<=.001){paintA(c);return}
 if(k>=.999){paintB(c);return}
 const size=Math.min(1950,c.canvas.width);
 if(!mixer||mixer.size!==size){
   const buffers=[0,1].map(()=>Cel.make(size,size).getContext('2d'));
   mixer={size,buffers}
 }
 const [q,g]=mixer.buffers,z=size/764;
 const y=eyeY-248+944*k;
 for(const [j,b] of [q,g].entries()){
   b.setTransform(z,0,0,z,size/2,0);b.clearRect(-383,-1,766,766);
   b.save();b.lineJoin=b.lineCap='round';(j?paintB:paintA)(b);b.restore();
   const w=two?Math.abs(y-eyeY)<35?24:148:Math.abs(y-eyeY)<48?42:135;
   // The shoes travel together with the hem; they cannot be revealed a frame
   // later than the cloth if the two drawings have different leg foreshortening.
   const onset=step(k,.48,.635);
   const at=y+onset*Math.max(0,eyeY+701-y);
   const mask=grad(b,0,at-w,0,at+w,['#fff','#ffffffda','#ffffff80','#ffffff26','#ffffff00']);
   b.globalCompositeOperation=j?'destination-in':'destination-out';
   b.fillStyle=mask;b.fillRect(-383,-1,766,766);b.globalCompositeOperation='source-over'
 }
 q.globalCompositeOperation='lighter';q.drawImage(g.canvas,-382,0,764,764);q.globalCompositeOperation='source-over';
 c.drawImage(q.canvas,-382,0,764,764)
}
function sit(c,n,t,m,b,r,layer,fx,look,motion,opts,shape,standing,eye,blink){
 const info=Reverie.info[Reverie.keys(n,m)],e=anchor(shape,info,r);
 const k=step(r,.345,.618),middle=n===6&&layer.has('descend');
 const seated=g=>local(g,e.ex,e.ey,0,e.scale,e.scale,g=>{
   g.translate(-e.bx,-e.by);resting(g,n,t,m,b,r,layer,fx,look,motion,opts,eye,blink)
 });
 const size=middle?1-.106*step(r,.213,.462):1;
 const up=g=>local(g,e.ex-e.ax*size,e.ey-e.ay*size,0,size,size,g=>{
   standing(g);
   if(n===6)cupArrival(g,t,r,{...e,ex:e.ax,ey:e.ay},shape,layer,m,fx)
 });
 if(middle){
   const bend=g=>{
     const key=layer.get('descend'),z=.369-.060*step(r,.388,.79);
     local(g,e.ex,e.ey,0,z,z,g=>{
       g.translate(-494,-334);
       if(fx)Reverie.aureole(g,key,0,0,1024,1536,.67);
       g.drawImage(key,0,0);
       if(m){
         if(fx)star(g,584,266,9,WHITE,.73);
         g.beginPath();g.ellipse(526,635,29,5,0,0,tau);g.fillStyle='#51334a';g.fill()
       }
     })
   };
   if(r<.565)reveal(c,step(r,.30,.558),e.ey,true,up,bend);
   else reveal(c,step(r,.579,.922),e.ey,true,bend,seated);
 }else{
   shade(c,n,m,t,r,e,false,fx);
   reveal(c,k,e.ey,false,up,seated);
   shade(c,n,m,t,r,e,true,fx)
 }
}
window.Ritual={haven,awaiting,anchor,sit};
})();
