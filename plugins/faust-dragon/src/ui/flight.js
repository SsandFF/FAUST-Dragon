// One feather design across both families. Each shoulder has a separate phase,
// a trailing wrist and a bounded projected span. Boost opens the fan, not the tempo.
(()=>{
'use strict';
const {pi,sin,cos,local,opacity,glow,star,step,ink,line,grad,stamp}=Cel;
const arms=[
 [[303,-.24,.45,.125,0]],
 [[283,-.37,.605,.118,0]],
 [[278,-.248,.89,.124,0]],
 [[291,-.54,.985,.137,0],[313,.345,.665,.148,.74]],
 [[294,-.756,1.041,.107,0],[304,.139,1.039,.118,.61]],
 [[302,-.706,1.074,.122,0],[319,.211,.898,.157,.88]],
 [[293,-.494,1.161,.136,0],[331,.028,1.103,.142,.79],[359,.544,1.028,.183,1.58]]
];
function down(c,l=1){
 local(c,0,0,0,l,l,c=>{
   ink(c,'M-1 16C-4 8 -11 4 -7 -6Q-6 -12 5 -17C2 -8 13 -6 3 4Q6 5 3 10Q1 13 -1 16Z',
       grad(c,-4,0,5,0,['#f7f3ff','#fff','#e3d6fe']),'#d6c8ee',.61);
   line(c,'M-2 18C-1 9 -4 1 3 -13','#c2afe8',.71)
 })
}
function fan(c,asset,l,angle){
 local(c,0,0,pi/4+angle,1,1,c=>c.drawImage(asset,-5,-l,l,l))
}
// An iridescent line of moonlight follows the barbules *inside* the wing.
// Build the clipping mask once at the first awakening, not once per plume per frame.
let silkWing;
function satin(asset){
 if(silkWing)return silkWing;
 const w=Cel.make(480,480),c=w.getContext('2d');
 c.drawImage(asset,0,0,480,480);c.globalCompositeOperation='source-in';
 const sheen=c.createLinearGradient(0,480,480,0);
 for(const [p,col] of [[0,'#ded4ff00'],[.23,'#9981fa78'],[.47,'#fffcffbb'],[.59,'#e9e7ffa3'],[.7,'#b5bdff82'],[.84,'#e0daff54'],[.97,'#fef9ffb8']])sheen.addColorStop(p,col);
 c.fillStyle=sheen;c.fillRect(0,0,480,480);silkWing=w;return w
}
function wings(c,n,t,_family,b,spread,asset,fx,cheap){
 if(n<0||spread<=0||!asset)return;
 const list=arms[n],omega=[1.92,1.83,1.76,1.67,1.46,1.31,1.117][n];
 if(n===1){
   local(c,0,21,0,spread*.81,.68+.32*spread,c=>{
     for(const side of [-1,1])DragonFX.leather(c,t,n,.77+b*.23,side)
   })
 }
 for(const side of [-1,1]){
  for(let j=list.length-1;j>=0;j--){
   const [root,a,len,amp,phase]=list[j];
   if(n<2&&b<.002)continue;
   const wt=t*omega-phase+side*.035,warble=sin(wt)-.124*sin(wt*2+.24);
   const turn=a+warble*amp*(1+.33*b)+(1-spread)*.47+(j?1:-1)*b*.036;
   const span=len*(1+.061*b+.036*cos(wt-.54))*(.75+.25*spread);
   const bend=sin(wt-.77)*(.057+.024*b);
   c.save();
   c.translate(side*(n<3?46:30),root+3.6*sin(wt));c.scale(side*spread,.7+.3*spread);c.rotate(turn);c.scale(span,span);
   if(n<2)c.globalAlpha*=b;
   const L=(n===6?185:168)+(j===0?4:0);
   fan(c,asset,L,bend*.64);
   if(b>.002&&n>=2)opacity(c,b*(.54+.34*cos(wt*1.7)),c=>fan(c,satin(asset),L,bend*.64));
   if(fx&&b>.002)opacity(c,b,c=>{
     const stepIndex=((wt*.19+.21*j+100)%1);
     const dx=74+stepIndex*.89*L;
     const dy=sin(stepIndex*pi)*15+dx*bend*.63;
     glow(c,dx,dy,37,'#b6b9ff',sin(pi*stepIndex)*.8);
     star(c,dx,dy,7+4*b,'#fff',sin(pi*stepIndex))
   });
   c.restore();
  }
 }
}
window.Flight=Object.freeze({wings,down});
})();
