// 砚霜 · clockwork pastimes. Prop anchors are traced in the corresponding source plane.
(()=>{
'use strict';
const {pi,tau,sin,cos,clamp,step,line,ink,disk,arc,local,opacity,glow,star,gem,cog,prism,grad,metal,stamp}=Cel;
const iris='#8d84bc',silver='#d5dafb',milk='#fffaff';
function wheel(c,x,y,r,t,s,n=12,glint=true){
 local(c,x,y,t*s,1,1,c=>{
   cog(c,0,0,r,n);
   if(glint)star(c,r*.68,0,4,'#fff');
 })
}
function lullaby(c,img,t,b,fx,a){
 // A loose pull-cord hangs below the toy, away from the child's features.
 local(c,475,579,.12*sin(1.33*t)-.2,1,1,c=>{
    const d=17+6*(1+cos(t*.87));const p=new Path2D();
    p.moveTo(-5,0);p.bezierCurveTo(-10,42,18,d+32,16,61);line(c,p,iris,3);line(c,p,milk,1.35);
    wheel(c,16,61,12,t,.3,9);prism(c,16,61,4.25,true);
    disk(c,0,0,15,silver,iris,1);wheel(c,0,0,14,t,-.22,10);prism(c,0,0,6,true)
 });
 if(fx)glow(c,441,515,21,'#cab7ff',.45+.3*cos(t*.89))
}
function rabbit(c,img,t,b,fx,a){
 const q=t%6.99,wind=step(q,.19,1.15)-.13*step(q,1.22,1.68);
 wheel(c,454,535,17,t*.67+wind*8,1,15);
 prism(c,454,535,6,true);
 const spin=wind*6.28+(t-q)/6.99*6.28*.87;
 local(c,447,472,-.14,1,1,c=>{
   // Foreshortening around the stem gives the key two different visible faces.
   const r=cos(spin);line(c,'M0 -9V22',iris,6);line(c,'M0 -9V22',milk,2.6);
   for(const v of [-1,1]){
     const y=-1+v*2.3*sin(spin);
     local(c,v*11.3*r,y,0,.34+.66*Math.abs(r),1,c=>{disk(c,0,0,8.9,null,iris,4.4);disk(c,0,0,9.3,null,milk,2.3)});
   }
 });
 if(fx&&q>1.21&&q<3.38)for(let k=0;k<3;k++){
   const u=clamp((q-1.21)*1.16-k*.37);
   star(c,541+21*k+20*u,472-45*u,11-2*k,'#fefbff',sin(u*pi));
 }
}
function bird(c,img,t,b,fx){
 const h=t%6.52,k=step(h,.74,1.21)*(1-step(h,2.31,2.89));
 const u=k*(.71+.29*sin(t*19.1));
 // Rooted at the visible shoulder. The articulated quills lift clear of the perched feet.
 local(c,720,368,.39-u*1.13,1,1,c=>{
   for(let j=0;j<4;j++)local(c,0,0,j*(.12+.12*u)-.13,.91+j*.056,.89,c=>stamp(c,'bird-pin',-7,-16,85,36,c=>{
     ink(c,'M0 -2Q26 -14 75 -2Q39 12 9 6Z',grad(c,0,-11,2,11,metal),iris,1.2);
     line(c,'M6 2L65 -1','#fff',1.8);
   },2.1));
   wheel(c,0,0,12,t,1,11);prism(c,0,0,5,true);
 });
 if(fx)for(let i=0;i<3;i++){
   const m=clamp((h-1.67-i*.33)/1.23);
   star(c,747+45*m+21*i,343-69*m,9+4*b,milk,sin(pi*m),m)
 }
}
function puzzle(c,img,t,b,fx){
 const d=t/1.61,L=step(d%1,.06,.72),q=(Math.floor(d)+L)*pi*.5;
 local(c,510,402,q,1,1,c=>{
   disk(c,0,0,21,grad(c,-19,0,18,15,['#716ab6','#978cd3','#68619a']),'#d3cffd',1.89);
   for(let i=0;i<4;i++){
     c.rotate(pi*.5);ink(c,'M0 -16L6 -5L0 1L-6 -5Z',grad(c,-5,-13,4,-5,metal),iris,1.07)
   }
   prism(c,0,0,4.8,true)
 });
 wheel(c,535,382,9.8,q,-.74,10,false);
 if(fx)glow(c,510,402,57,'#b9c0ff',.25+.36*sin(pi*L))
}
function music(c,img,t,b,fx){
 const z=.5+.5*sin(t*3.01);
 wheel(c,816,257,22,t,-.91,14);prism(c,816,257,6.2,true);
 local(c,430,265,-.4,.77,1.12,c=>{
    for(let i=0;i<8;i++){
      const h=(.1+.8*(.5+.5*cos(7*t+i*5)))*14;
      local(c,i*3.8-14,0,0,1,h,c=>line(c,'M0 -1V1',milk,2.1))
    }
 });
 if(fx){
   glow(c,816,257,51,'#b6bcff',.19+z*.32);
   local(c,816,257,.2,1,.27,c=>{
    arc(c,34+8*z,.1,tau-.17,silver,2.1);
    star(c,(34+8*z)*cos(t*2),(34+8*z)*sin(t*2),7,milk)
   })
 }
}
function smallWorld(c,img,t,b,fx){
 wheel(c,470,610,23,t,.47,18);
 prism(c,470,610,9,true);
 if(fx)glow(c,472,490,97,'#aebdff',.58+.13*sin(t*1.36));
 for(let j=0;j<3;j++){
   const a=t*(.69-.128*j)+2*j;
   const r=154+j*13;
   local(c,471,496,.32-.44*j,1,1,c=>{
     local(c,0,0,0,1,.32,c=>arc(c,r,0,tau,'#c2c5edc0',2));
     if(sin(a)<0&&Math.abs(cos(a))<.19)return;
     local(c,r*cos(a),r*.32*sin(a),a,1,1,c=>{
       disk(c,0,0,11-j,grad(c,-4,-9,5,9,['#fff','#bdbdf9','#8776bd']),milk,1.16);
       if(j===1)local(c,0,0,-.22,1,.28,c=>arc(c,16,0,tau,milk,3));
       if(fx)star(c,3,-6,6)
     })
   })
 }
}
const actions=[lullaby,rabbit,bird,puzzle,music,smallWorld];
function draw(c,img,n,t,b,fx,a=1){
 const music=n===4;
 if(music){
   const body=new Path2D();body.rect(-2,-2,1030,1544);body.ellipse(816,257,28,27,0,0,tau);
   c.save();c.clip(body,'evenodd');c.drawImage(img,0,0);c.restore();
   // Rotate only the keyed tooth profile. The fingertip and palm stay put.
   local(c,816,257,-.91*t,1,1,c=>{
     const gear=new Path2D();gear.arc(0,0,28,0,tau);c.clip(gear);
     c.drawImage(img,-816,-257)
   })
 }else c.drawImage(img,0,0);
 opacity(c,a,c=>actions[n](c,img,t,b,fx,a))
}
function court(c,t,b,fx,lift){
 // A mother-of-pearl watch integrated into the existing brooch.
 const a=step(1-lift,.03,.26);
 opacity(c,a,c=>local(c,522,359,0,1,1,c=>{
   disk(c,0,0,12.8,milk,'#a59bca',1.45);
   for(let i=0;i<12;i++)disk(c,10*cos(i*pi/6),10*sin(i*pi/6),.88,iris);
   local(c,0,0,t*.43,1,1,c=>line(c,'M0 0V-9',iris,1.12));
   local(c,0,0,t*.036,1,1,c=>line(c,'M0 0L6 2',iris,1.22));
   prism(c,0,0,1.57,true)
 }))
}
window.GearIdle={draw,court};
})();
