// Seven independent armatures, each with a celestial and an articulated edition.
(()=>{
'use strict';
const {pi,tau,sin,cos,clamp,S,step,ink,line,disk,arc,grad,local,opacity,dual,mist,metal,skin,chrome,stamp,glow,star,gem,cog,moon,prism,rand}=Cel;
const cobalt='#778afa',amethyst='#ad92fa',silver='#faf7ff';
function prismTip(c,y,h,r,metallic=false){
 const p=metallic?chrome:skin;
 local(c,0,y,0,r/16,h/100,c=>{
  ink(c,metallic?'M0 -100L6 -78L6 -51L17 -21L13 -6L0 0L-13 -6L-17 -21L-6 -51L-6 -78Z':'M0 -100Q2 -65 17 -19Q18 -10 0 0Q-18 -10 -17 -19Q-2 -65 0 -100Z',
    grad(c,-16,-20,16,-20,metal),p.edge,1.28);
  ink(c,'M0 -95L3 -54L12 -18L0 -3Z',grad(c,0,-80,0,0,[p.lit,p.ice,p.mid]));
  ink(c,'M0 -95L-1 -31L-11 -17L0 -4Z','#ffffffab');
  line(c,'M0 -92L0 -6M-12 -17L0 -27L12 -17','#fff',1.5);
  if(metallic)dual(c,c=>line(c,'M6 -48L8 -27L5 -20L5 -13',p.edge,1.2));
 })
}
function leaf(c,x,y,r,h,w,m){
 local(c,x,y,r,w/12,h/60,c=>{
   ink(c,m?'M-6 0L-6 -42L1 -60L7 -33L7 -7L0 4Z':'M-4 1Q-16 -19 1 -60C-2 -38 22 -14 2 1Z',grad(c,-8,-30,9,-30,mist),m?chrome.edge:skin.edge,1.35);
   line(c,'M1 -46L0 -13L3 -5','#fff',1.65)
 })
}
function spindle(c,top,bottom,p,w=6){
 const y=(bottom+top)/2;
 c.save();c.translate(0,y);c.fillStyle=grad(c,-w/2,0,w/2,0,metal);c.fillRect(-w/2,top-y,w,bottom-top);
 c.lineWidth=1.3;c.strokeStyle=p.edge;c.strokeRect(-w/2,top-y,w,bottom-top);c.restore();
 for(const y of [top+12,top+18,bottom-11,bottom-17]){
   c.fillStyle='#e5dcff';c.strokeStyle=p.edge;c.lineWidth=.86;
   c.fillRect(-w*.9,y-1.7,w*1.8,3.4);c.strokeRect(-w*.9,y-1.7,w*1.8,3.4);
 }
}
function knife(c,m,p){
 const blade=m?'M-9 18L-20 -3L-13 -45L15 -76L54 -80L23 -63L6 -35L4 -9L14 2L10 19Z':'M-7 19C-51 -33 0 -89 57 -81C10 -66 -2 -33 13 3L11 17Z';
 ink(c,blade,grad(c,-20,-50,21,-13,metal),p.edge,1.7);
 line(c,m?'M-9 8L-11 -16L-7 -42L17 -70L40 -77':'M-8 11C-33 -36 5 -76 47 -80',p.mid,2.1);
 line(c,'M-2 14C-12 -20 5 -53 31 -67','#fff',2.2);
 if(m){for(let i=0;i<3;i++)ink(c,new Path2D('M'+(-24+i*6)+' '+(-10-i*12)+'l-9 -8 l19 -3z'),p.silver,p.edge)}
 spindle(c,18,64,p,9);gem(c,0,72,11,0,m);
 dual(c,c=>{leaf(c,0,21,1.28,33,11,m);gem(c,24,12,4.4,.9,m)});
 if(m)cog(c,0,16,17,8);else moon(c,0,11,19,-1.25);
 prism(c,0,15,7,m);
}
function tome(c,m,p){
 // perspective of a book open toward the reader
 dual(c,(c,s)=>{
   ink(c,m?'M0 43L59 28L68 17L68 -48L55 -48L0 -32Z':'M0 45L67 27L67 -48Q23 -51 0 -30Z',grad(c,0,-42,25,39,[p.mid,p.ice,p.shade]),p.edge,1.7);
   ink(c,'M0 40Q16 26 61 22L61 -45Q15 -40 0 -29Z','#e8e1fa',p.edge);
   ink(c,'M0 33Q16 19 59 20L56 -49Q25 -50 0 -32Z',grad(c,0,7,56,4,['#c6bef0','#fcf6ff','#fffefb']),p.shade,1.05);
   ink(c,'M0 30Q14 12 50 12L49 -53Q23 -53 0 -32Z',grad(c,0,-32,28,10,['#e4ddfa','#fff','#f5f1ff']),p.mid,1.15);
   line(c,'M6 -29Q17 -41 43 -44L44 5Q20 8 6 20Z',p.mid,.87);
   for(let y=0;y<4;y++)line(c,new Path2D('M12 '+(4+y*3)+'q9 -6 23 -7'),p.shade,.75);
   local(c,26,-20,-.24,1,1,c=>{
    if(m)cog(c,0,0,12,9);else{disk(c,0,0,10,null,p.mid);line(c,'M-7 1L-2 -5L7 2L0 4L-7 1',p.shade);star(c,0,0,8,p.shade)}
   });
   if(m)ink(c,'M46 26L68 8L68 27L57 32Z','#eef3ff',p.edge);
   if(s===1){ink(c,'M25 18L34 16L32 53L27 47L22 55Z',p.mid,p.edge);gem(c,28,36,5,0,m)}
 });
 line(c,'M0 -31V36',p.shade,2);prism(c,0,39,6,m);
}
function spear(c,m,p){
 spindle(c,-86,157,p,6.2);
 prismTip(c,-75,119,16,m);
 dual(c,c=>{
   if(m){
    ink(c,'M7 -93L27 -138L26 -88L10 -60Z',grad(c,5,-135,28,-83,metal),p.edge,1.5);
    line(c,'M18 -88L20 -114L11 -93',p.shade,2);
    cog(c,16,-80,7,6);
   }else{
    for(let j=0;j<3;j++)leaf(c,2,-75+j*3,.54+.31*j,62-11*j,13-j,m);
    line(c,'M20 -91Q38 -79 17 -47',p.shade,1.35);gem(c,16,-45,7,0,m);
   }
 });
 if(m)cog(c,0,-79,16,9);else moon(c,0,-85,19,-1.19);
 gem(c,0,-77,15,0,m);gem(c,0,166,13,0,m);
 dual(c,c=>leaf(c,0,151,.57,23,8,m));
}
function bow(c,m,p){
 // y axis is the draw height. Mirrored limbs share the same anchor at the grip.
 for(const f of [-1,1]){
  local(c,0,0,0,1,f,c=>{
    const shape=m?'M-17 4L-41 -50L-36 -93L-6 -130L21 -149L10 -133L-17 -104L-27 -56L-7 0Z':'M-20 4C-20 -30 -74 -73 -14 -118Q16 -134 14 -154Q21 -131 0 -117C-55 -77 -3 -32 -6 4Z';
    ink(c,shape,grad(c,-38,-82,12,-44,metal),p.edge,1.9);
    line(c,m?'M-11 -4L-33 -52L-27 -94L-15 -108':'M-11 1C-21 -41 -65 -76 -6 -117',p.shade,1.4);
    line(c,'M18 -140L53 0','#fcfaff',1.4);
    if(m){cog(c,8,-132,19,9);prism(c,8,-132,7,m);cog(c,-31,-70,13,7);line(c,'M-20 -67L20 -122L48 0',p.ice,1.15)}
    else{gem(c,12,-142,9,.49,m);moon(c,-26,-80,16,.75);leaf(c,-24,-36,-.67,47,13,m)}
    leaf(c,-14,-17,-1.01,59,15,m);leaf(c,-14,-10,-1.3,36,12,m);
    gem(c,-34,-49,9,-.45,m);
  })
 }
 prism(c,-13,0,10,m);
}
function scythe(c,m,p){
 spindle(c,-134,181,p,7);
 const blade=m?'M-23 -133L-13 -166L36 -175L93 -153L130 -105L136 -52L106 -97L67 -123L28 -127L11 -110Z':'M-26 -132C22 -224 142 -139 133 -42Q109 -123 8 -116Z';
 ink(c,blade,grad(c,70,-169,55,-105,['#fcfcff',p.ice,p.mid,p.lit,'#fff']),p.edge,1.7);
 line(c,m?'M8 -159L38 -167L88 -146L118 -112L134 -62':'M2 -152C59 -193 133 -112 133 -51','#fff',4.3);
 line(c,m?'M24 -136L54 -136L98 -113':'M23 -124Q91 -133 124 -73',p.shade,1.6);
 if(m){
  ink(c,'M0 -152L-45 -163L-61 -124L-39 -132L-30 -115L-5 -117Z',grad(c,-53,-147,3,-123,metal),p.edge,2);
  cog(c,38,-146,14,7);cog(c,0,-136,31,12);
 }else{
  leaf(c,-6,-138,-1.23,56,20,m);leaf(c,-6,-138,-2.06,57,20,m);
  moon(c,0,-136,35,.12);
  line(c,'M-34 -126Q-24 -70 -2 -95M34 -116Q9 -69 0 -84',p.shade,1.75);gem(c,-23,-88,9,.11,m);
 }
 prism(c,0,-136,14,m);star(c,0,-136,11);gem(c,0,192,14,0,m)
}
function greatsword(c,m,p){
 spindle(c,-165,-91,p,11);
 gem(c,0,-177,14,0,m);
 const blade=m?'M-26 -92L-31 25L-24 117L-13 170L0 202L13 170L24 117L31 25L26 -92Z':'M-24 -89L-18 118Q-14 166 0 204Q17 147 20 90L24 -89Z';
 ink(c,blade,grad(c,-27,-72,22,-72,metal),p.edge,1.95);
 ink(c,'M-16 -84L0 188L17 -84Z',grad(c,-17,40,17,40,[p.ice,'#f4faff',p.mid]));
 line(c,'M0 -57V180','#fff',2.45);
 dual(c,c=>{
   if(m){
    ink(c,'M8 -99L67 -129L63 -104L23 -70L15 -44Z',grad(c,32,-137,41,-73,metal),p.edge,1.9);
    ink(c,'M31 -64L45 -75L38 74L24 110Z',grad(c,10,-10,42,0,metal),p.edge,1.6);
    line(c,'M36 -43L33 47',cobalt,1.8);cog(c,24,-87,11,7);
   }else{
    for(let j=0;j<3;j++)leaf(c,3,-88+j*5,.96+.31*j,76-13*j,18,m);
    line(c,'M9 -76Q21 -48 46 -83',p.shade,1.4);gem(c,32,-68,8,.4,m);
   }
   line(c,'M16 -71L11 30L5 44L6 73L1 95',p.shade,1.2);
 });
 if(m)cog(c,0,-92,27,13);else moon(c,0,-93,31,-1.37);
 gem(c,0,-87,23,0,m);gem(c,0,49,11,0,m);
}
function staff(c,m,p){
 spindle(c,-101,189,p,7.7);
 for(const side of [-1,1])local(c,0,0,0,side,1,c=>{
    const curl=m?'M0 -78L23 -112L23 -141L7 -132L7 -106L0 -97Z':'M0 -67Q4 -89 26 -106L27 -145Q21 -116 0 -111Q-6 -99 0 -67Z';
    ink(c,curl,grad(c,1,-76,24,-78,metal),p.edge,1.4);
    for(let i=0;i<3;i++)leaf(c,12,-112+i*6,.79+i*.4,57-7*i,13,m);
    line(c,'M35 -96Q14 -39 0 -65',p.shade,1.35);gem(c,24,-70,9,.09,m);
    leaf(c,0,175,side===-1?.39:.49,32,10,m);
    if(m)ink(c,'M6 -146L34 -187L35 -139L19 -110L15 -158Z',grad(c,4,-135,32,-144,metal),p.edge,1.2);
 });
 disk(c,0,-157,45,null,p.shade,2.6);disk(c,0,-157,45,null,'#fff',1.2);
 if(m){
  cog(c,0,-157,47,16);
  dual(c,c=>{line(c,'M0 -213L48 -157L0 -103','#817bb6',3);line(c,'M0 -213L48 -157L0 -103','#fff',1.75);prism(c,44,-157,6,m)})
 }else{
   moon(c,0,-151,45,-1.53);
   dual(c,c=>{leaf(c,0,-204,1,23,9,m);star(c,46,-157,12,'#fff')});
 }
 gem(c,0,-208,11,0,m);gem(c,0,-100,14,0,m);gem(c,0,199,15,0,m);
}
const draughts=[knife,tome,spear,bow,scythe,greatsword,staff];
// left, top, width, height, energy anchor X/Y
const bounds=[[-54,-99,124,191,0,15],[-80,-67,160,135,0,-5],[-68,-211,136,409,0,-78],[-80,-168,144,336,-13,0],[-73,-194,223,418,0,-136],[-83,-204,166,427,0,-89],[-82,-233,164,458,0,-157]];
const maps=[
 [182,385,-.49,1.07],[145,322,.088,.89],[234,397,.129,1.12],
 [242,408,-.085,1.08],[248,450,.102,1.03],[186,455,.17,1.015],[240,448,.075,1.04]
];
function bladeArray(c,t,m,b,d,front){
 const p=m?chrome:skin;
 const n=front?2:4;
 for(let i=0;i<n;i++){
  const side=i%2?-1:1, outer=i>1;
  const u=t*.86+i*.53;
  const x=(front?197:outer?301:255)*side;
  const y=(front?608:outer?424:518)+sin(u)*11-14*b;
  const tilt=side*((front?.51:outer?.11:.28)+cos(u)*.049);
  local(c,x,y,tilt,d*(front?.25:outer?.29:.31),d*(outer?.30:.34),c=>{
    stamp(c,'great'+m,-83,-204,166,427,c=>greatsword(c,m,p),1.45);
    glow(c,0,-91,51,p.ice,.67);star(c,0,-91,22);
    opacity(c,b,c=>{
      line(c,'M0 212L0 292',p.lit,2);
      gem(c,0,236,14,0,m);
    });
  })
 }
}
function arm(c,n,t,m,b,d=1,fx=true,variant='astra'){
 if(n<0||d<.01)return;
 const p=m?chrome:skin,side=(n===3||n===4)?-1:n===1?1:m?-1:1;
 let [x,y,r,size]=maps[n];
 const angle=t*(n===6?.93:1.46)+.34*n,wave=sin(angle);
 const direction=n===4?-side:side;
 const a=n===0?.095:n===1?.041:n===6?.017:.029;
 if(m){if(n===0)x=188;if(n===1)x=173;if(n===2)x=246;if(n===4){x=228;y=484;r=-.046}if(n===5){x=203;r=.114}if(n===6){x=223;r=-.084}}
 const px=side*x+(4+3*b)*cos(angle*.64),py=y+wave*(n===0?11:7)+(1-d)*28;
 c.save();c.translate(px,py);c.scale(direction,1);c.rotate(r+wave*a+(1-d)*(n===0?1.5:.29));
 c.globalAlpha*=S(d);
 const k=size*(.46+.54*d)*(1+b*.032);
 c.scale(k,k);const [l,up,w,h,jx,jy]=bounds[n];
 // a narrow ink shadow gives the white enamel an edge in front of the white lace
 glow(c,jx,jy,65,p.shade,.42);
 if(n===3){
   const offset=(6+b*16+wave*4);
   local(c,offset,0,-pi/2,1,1,c=>{
    spindle(c,-92,63,p,3.7);prismTip(c,-82,47,8,m);
    dual(c,c=>leaf(c,0,33,pi-.39,35,9,m))
   });
 }
 stamp(c,'art-'+n+m,l,up,w,h,c=>draughts[n](c,m,p));
 if(n===6||n===1){
   const h=n===6?-157:-79;
   local(c,0,h,0,1,1,c=>{
    const r=n===6?35:25;
    c.save();c.rotate(t*(m?.41:-.37));
    if(m)stamp(c,'motor'+n,-45,-45,90,90,c=>cog(c,0,0,r,10,p));
    else{
      for(let i=0;i<6;i++){c.rotate(pi/3);arc(c,r,.07,.89,p.shade,2.8);arc(c,r,.07,.89,'#fff',1.65);star(c,r,0,i%2?6:9)}
    }
    c.restore();
    if(n===1&&!m)moon(c,0,1,18,.32);
    glow(c,0,0,36,p.ice,.65);
    gem(c,0,wave*3.8,n===6?22:10,.13*sin(angle),m);star(c,0,-5,n===6?9:5);
   })
 }
 if(fx){glow(c,jx,jy,34+b*16,p.ice,.41+wave*.16);star(c,jx-2,jy-4,7+b*4,'#fff',.81+.12*wave)}
 if(variant!=='astra'&&!m){
   local(c,jx,jy,0,1,1,c=>{
     if(variant==='sol')for(let i=0;i<8;i++){c.rotate(pi/4);line(c,'M0 -15L0 -25',silver,2.2)}
     if(variant==='luna')moon(c,0,0,21,.3);
     if(variant==='terra')for(let i=0;i<4;i++){c.rotate(pi/2);gem(c,0,-18,6,0,true)}
   });
 }
 opacity(c,b,c=>{
   const mode=m?1:-1,w=n===1?54:40;
   local(c,jx,jy,.22*t*mode,1,1,c=>{
     for(let j=0;j<(m?4:3);j++){
       c.rotate(tau/(m?4:3));arc(c,w+wave*3,.22,m?1.32:1.94,p.edge,2.8);
       arc(c,w+wave*3,.22,m?1.32:1.94,'#fbf7ff',1.62);gem(c,w+wave*3,0,6,pi/2,m)
     }
   });
   const run=[[-41,8],[-30,30],[-158,163],[-136,131],[-120,180],[-75,166],[-107,180]][n];
   const z=run[0]+(run[1]-run[0])*((t*.53)%1);
   if(n!==3&&n!==1){glow(c,0,z,18,cobalt,.77);star(c,0,z,12)}
   dual(c,c=>{
     const y=[-14,3,-112,-36,-157,-56,-128][n];
     if(n===1){leaf(c,56,4,.56,67,14,m);leaf(c,59,11,1.1,58,13,m);return}
     if(n===3){leaf(c,8,y,.74,66,10,m);gem(c,15,-93,11,.12,m);return}
     const spread=m?.58:.79;
     for(let j=0;j<2;j++)leaf(c,8+j*7,y+j*5,spread+.31*j,.84*(n===0?36:63-j*13),11,m);
   });
   if(n===4)for(let j=0;j<4;j++)gem(c,53+j*18,-147+j*j*4-31,8,.62+j*.23,m);
   if(n===5)dual(c,c=>{leaf(c,24,63,pi-.14,93,12,m);leaf(c,23,11,pi-.28,62,13,m)});
   if(fx)for(let j=0;j<6;j++){const u=t*.93+j*tau/6;star(c,jx+sin(u)*56,jy+cos(u)*53,4.5,'#fff',.55+.4*cos(u))}
 });
 c.restore();
}
window.Regalia={arm,bladeArray,drawings:draughts,bounds};
})();
