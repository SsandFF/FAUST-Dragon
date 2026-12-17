// Persistent · two-bone tea service in the seated portrait's 1024 × 1536 space.
// Camera faces the sitter, Z increases towards the eye. The shoulder leads the hand.
// Neither forearm length nor the distance from fingers to handle is tweened.
(()=>{
'use strict';
const {pi,cos,sin,step,ink,line,grad,disk,opacity,local}=Cel;
const sub=(x,y)=>x.map((v,i)=>v-y[i]),dot=(x,y)=>x.reduce((s,v,i)=>s+v*y[i],0);
const add=(x,n,k)=>x.map((v,i)=>v+n[i]*k);
const L=176,F=152;
function kinematics(q,tip=0,drop=0){
 const arc=sin(pi*q),lead=1-(1-q)**1.42;
 const S=[406-12*lead-4*arc,400-18*lead-3*arc,17*lead];
 const angle=tip*.587;
 const top=507-(507-275-32*sin(.244))*q;
 const rim=[536-20*q-13*arc-1.3*tip,top+32*(sin(.244-angle)-sin(.244)),168+23*arc-47*q];
 const roll=.091*(1-q)-.032*tip;
 const W=[rim[0]-109*cos(roll)-57*sin(roll),rim[1]+57*cos(roll)-109*sin(roll),rim[2]-7];
 const raw=sub(W,S),d=Math.hypot(...raw),n=raw.map(v=>v/d);
 const a=(L*L-F*F+d*d)/(2*d),h=Math.sqrt(Math.max(0,L*L-a*a));
 // Projection of an outward/downward elbow pole onto the bend plane.
 const pole=[-70-24*q-(18+drop*8)*arc,156-104*lead+drop*8*arc,42+98*lead];
 const off=add(pole,n,-dot(pole,n));
 const E=add(add(S,n,a),off,h/Math.hypot(...off));
 const dir=Math.atan2(W[1]-E[1],W[0]-E[0]);
 const upper=Math.atan2(E[1]-S[1],E[0]-S[0]);
 return {S,E,W,rim,roll,dir,upper,angle,q,tip}
}
const white='#fffaff',lineTone='#bca9cf',dark='#9882af',trim='#d6c0f8';
// The outer row of the cape occludes the arm, while the cuff can cross in front.
const opening=new Path2D('M0 293H228C260 300 309 394 341 440Q347 445 361 445L322 478L345 482L335 510Q354 509 364 494Q386 494 413 465Q429 466 450 449L498 405L512 980H0Z');
// The original cascade under the forearm hangs in world vertical. The top is covered
// by the cuff and the elbow, the lower ruffles lag slightly behind the arm.
const lids=new Path2D('M448 206Q501 221 577 203L584 249L522 265L452 259Z');
const grip=new Path2D('M403 427C413 420 424 407 430 394L440 375Q442 369 451 366L468 358Q475 356 481 361L488 364L496 373C500 382 495 385 488 380L478 374L485 381Q490 385 485 396L482 400Q480 411 464 413Q446 433 436 436L424 440Z');
function clip(c,path,img){c.save();c.clip(path);c.drawImage(img,0,0);c.restore()}
function silk(c,path,cloth,source,box,k){
 c.save();c.clip(path);c.globalAlpha*=k;
 c.drawImage(cloth,...source,...box);c.restore()
}
function upper(c,S,E,angle,cloth){
 c.save();c.clip(opening);
 const len=Math.hypot(E[0]-S[0],E[1]-S[1]);
 local(c,S[0],S[1],angle-pi*.5,.84,len/170,c=>{
  const path=new Path2D('M-25 -11Q-46 53 -38 83Q-46 109 -38 135Q-43 148 -34 166Q-35 177 -24 183C-3 192 24 198 32 180Q41 157 34 149Q39 126 31 111Q46 59 26 -11Z');
  ink(c,path,
    grad(c,-44,57,37,60,['#b5a1d6','#ede3fc','#fffaff','#f3e9fa','#c4acd9','#b29ac8']),lineTone,1.15);
  silk(c,path,cloth,[607,450,84,111],[-46,-8,92,188],.55);
  ink(c,'M-35 71Q-27 109 26 118Q-32 119 -35 71M-36 127Q-16 146 17 148Q-22 157 -36 127',
   grad(c,-7,75,20,150,['#9173a855','#9983c472','#b99ac12f']));
  line(c,'M-31 97Q-17 115 14 114M-23 141Q-6 155 18 152','#fff9ffe0',2.3);
  line(c,'M-25 45Q-28 70 -16 90M14 51Q6 82 17 107','#fffaff96',3.6)
 });c.restore()
}
function trail(c,flounce,E,W,q,t,drop){
 const u=.39,x=E[0]+(W[0]-E[0])*u,y=E[1]+(W[1]-E[1])*u;
 const hang=.024*Math.sin(t*1.67)-.085*q+.05*sin(pi*q)*(1+drop);
 local(c,x,y,hang,.287,.268,c=>c.drawImage(flounce,-685,-44));
}
// Bone-local sleeve. The forearm narrows to a silk button cuff. A narrow
// strip of skin overlaps the wrist inside the silhouette, never the saucer.
function lower(c,E,W,dir,rim,roll,cloth){
 const len=Math.hypot(W[0]-E[0],W[1]-E[1]);
 const top=(a,b)=>[W[0]+a*cos(dir)-b*sin(dir),W[1]+a*sin(dir)+b*cos(dir)];
 const at=(a,b)=>[rim[0]+(a-529)*cos(roll)-(b-370)*sin(roll),rim[1]+(b-370)*cos(roll)+(a-529)*sin(roll)];
 const wrist=new Path2D();
 wrist.moveTo(...top(-29,-13));
 wrist.bezierCurveTo(...top(-13,-14),...at(404,427),...at(421,409));
 wrist.lineTo(...at(440,430));
 wrist.bezierCurveTo(...at(431,438),...top(-14,13),...top(-27,15));
 ink(c,wrist,grad(c,...top(-10,-14),...top(-10,16),['#ffdfd1','#fff5ed','#ffebdb','#f2b5a5']));
 const side=new Path2D();side.moveTo(...top(-29,-13));side.bezierCurveTo(...top(-13,-14),...at(404,427),...at(421,409));
 side.moveTo(...at(438,434));side.bezierCurveTo(...at(425,441),...top(-14,14),...top(-28,15));
 line(c,side,'#ca9392',1.14);
 local(c,E[0],E[1],dir,(len-30)/110,.714,c=>{
   const cuffShape=new Path2D('M-32 -13C-34 -31 -12 -48 7 -44Q23 -48 40 -38Q56 -38 71 -29Q97 -32 113 -23L113 23Q95 35 63 35Q32 52 4 45C-19 44 -39 19 -32 -13Z');
   ink(c,cuffShape,
    grad(c,-4,-46,9,46,['#baa4d2','#f3eafb','#fffaff','#f2e6fc','#cab4e6','#b49dd3']),lineTone,1.15);
   ink(c,'M-23 21Q-4 43 36 28Q52 24 69 3Q49 35 99 19Q25 65 -23 21',grad(c,70,22,30,47,['#cbb5e534','#b29bd692']));
   ink(c,'M-17 -32Q6 -41 43 -13Q34 -25 14 -35Q-8 -41 -17 -32M17 -34C43 -36 62 -19 91 -13C53 -12 54 -27 17 -34','#b8a0d663');
   ink(c,'M95 -21Q69 5 24 0Q66 14 95 -21M99 9Q64 21 34 19Q53 34 99 9','#c2aae268');
   line(c,'M-23 -17Q-2 -46 24 -25M12 5Q61 18 94 -18M32 28Q58 29 75 20','#fffaffb0',3.1);
   silk(c,cuffShape,cloth,[626,520,78,94],[-39,-49,154,100],.54);
   line(c,'M-4 38C28 43 53 32 74 27M39 -36Q56 -35 68 -28','#ae98c568',.94)
 });
 local(c,W[0],W[1],dir,1,1,c=>{
   ink(c,'M-35 -20Q-26 -24 -11 -16Q-17 -2 -11 16Q-20 21 -35 20Q-42 9 -35 -20Z',
     grad(c,-23,-20,-26,21,['#c8afe7','#f8f1ff','#fffaff','#eadcf6','#ac94cf']),dark,1.1);
   line(c,'M-31 -20Q-37 1 -31 19M-15 -16Q-21 -3 -15 17',white,1.75);
   for(const y of [-8,7]){
     disk(c,-25,y,3.1,trim,'#aa95cc',.7);disk(c,-25.8,y-.65,1.48,white)
   }
 })
}
function draw(c,seated,flounce,fingers,eyes,t,lev,m,fx,tip,drop=0){
 const {S,E,W,rim,roll,dir,upper:a,angle}=kinematics(lev,tip,drop);
 c.drawImage(seated,0,0);
 if(lev>.77)opacity(c,step(lev,.77,.964),c=>clip(c,lids,eyes));
 upper(c,S,E,a,seated);
 trail(c,flounce,E,W,lev,t,drop);lower(c,E,W,dir,rim,roll,seated);
 const [x,y]=rim;
 local(c,x,y,roll,1,1,c=>{
    ink(c,'M-26 4C-62 -20 -58 23 -22 25L-21 19C-40 19 -57 -3 -28 9Z',
        grad(c,-46,0,-29,20,['#faf7ff','#dac7ed','#fffaff']),'#a187b4',1.28)
 });
 local(c,x,y-32*sin(.244-angle),0,1,1,c=>Reverie.vessel(c,angle,m));
 local(c,x,y,roll,1,1,c=>{
   c.translate(-529,-370);clip(c,grip,fingers)
 });
 if(fx)Reverie.cupVapour(c,x,y,t,1-lev);
}
window.TeaArm=Object.freeze({kinematics,draw,L,F});
})();
