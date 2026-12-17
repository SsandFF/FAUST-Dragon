/* Independent wing joints, membranes and feathers. Unit space 640 × 680. */
(()=>{
'use strict';
const {sin,cos,PI}=Math, tau=PI*2;
const clamp=t=>Math.max(0,Math.min(1,t));
function gradient(g,values){values.forEach((color,i)=>g.addColorStop(i/(values.length-1),color));return g}
function path(c,d,fill,line,w=1){
  const p=typeof d==='string'?new Path2D(d):d;
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke(p)}
}
const starPath=new Path2D('M0 -1 Q.06 -.1 .77 0 Q.07 .06 0 1 Q-.07 .06 -.77 0 Q-.07 -.08 0 -1Z');
function star(c,x,y,r,color,alpha=1,rotation=0){
  if(!(r>0&&alpha>0))return;
  c.save();c.globalAlpha*=Math.min(alpha,1);c.translate(x,y);c.rotate(rotation);c.scale(r,r);path(c,starPath,color);c.restore();
}
function glow(c,x,y,r,hex,opacity){
  if(opacity<=0||r<=0)return;
  c.save();c.globalAlpha*=Math.min(opacity,1);
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,hex);g.addColorStop(.39,hex+'77');g.addColorStop(1,hex+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
}
function crystal(c,x,y,k,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);
  const g=gradient(c.createLinearGradient(-6,-9,6,9),['#f5f3ff','#a790f9','#8c9bff','#f6f1ff']);
  path(c,'M0 -12L6 -1L0 12L-6 -1Z',g,'#6d62ab',.9);
  path(c,'M0 -12L-3 -.3L0 12L0 0L6 -1Z','#ffffffac');
  path(c,'M0 -10 L-5 -1L0 10L5 -1Z',null,'#fffefd',.85);c.restore();
}
// Coordinates are in a local right-handed wing plane. The wrist rotates and
// folds toward the camera. The three long fingers trail the wrist in phase.
function leather(c,t,stage,boost,side){
  const young=stage<2,maxed=stage>=4;
  if(young && boost<.002)return;
  const beat=t*(1.76+stage*.02)+side*.032;
  const fold=.29+(.13+boost*.08)*sin(beat-.41)-boost*.075;
  const L=(young?182:stage===2?193:stage===3?216:maxed?248:232)+boost*(young?34:maxed?18:34);
  const rise=(young?54:stage===2?50:stage===3?82:stage===4?129:108)+boost*23;
  const w=cos(fold)*L, jx=w*(.48+.032*sin(beat)), jy=-rise+sin(beat)*8;
  const tx=w*(.98+.019*sin(beat-.8)),ty=(young?55:stage===2?80:stage===3?57:stage===4?42:43)+sin(beat-.82)*(maxed?19:14)-boost*17;
  const dx=w*.75,dy=ty+11+sin(beat-1.3)*6,ex=w*.5,ey=dy+23+cos(beat-.75)*6;
  c.save();
  c.translate(side*(young?45:40),young?261:stage===2?238:stage===3?242:stage===4?236:280);
  c.scale(side,1);
  if(young)c.globalAlpha*=clamp(boost*1.3);
  c.lineJoin='round';c.lineCap='round';
  const blue=boost>.5;
  // Scalloped membrane, slightly translucent between jointed rays.
  let membrane=new Path2D();
  membrane.moveTo(0,21);
  membrane.bezierCurveTo(jx*.55,-4,jx*.72,jy+30,jx,jy);
  membrane.bezierCurveTo(jx+(tx-jx)*.64,jy+26,tx-8,ty-54,tx,ty);
  membrane.bezierCurveTo(tx-18,ty-37,dx+12,dy-50,dx,dy);
  membrane.bezierCurveTo(dx-11,dy-36,ex+26,ey-57,ex,ey);
  membrane.bezierCurveTo(ex-24,ey-52,42,63,0,91);membrane.closePath();
  let fill=gradient(c.createLinearGradient(jx,jy,dx,ey),blue?['#f3edff','#b6b9fd','#e6e5ff','#c2bdffdb']:['#f8f2ff','#c5b6f6','#e0d3ff','#fbf4ffdf']);
  path(c,membrane,fill,'#7964b3',1.65);
  c.save();c.clip(membrane);
  for(let [x,y,end] of [[tx,ty,17],[dx,dy,28],[ex,ey,17],[jx*.52,ey-5,12]]){
    let ray=new Path2D();ray.moveTo(jx,jy);ray.quadraticCurveTo((jx+x)*.5+end,jy+(y-jy)*.35,x,y);
    ray.quadraticCurveTo((jx+x)*.5+end*.2,jy+(y-jy)*.3,jx,jy);
    path(c,ray,'#ffffff52');
    const line=new Path2D();line.moveTo(jx,jy);line.quadraticCurveTo((jx+x)*.5+end,jy+(y-jy)*.35,x,y);
    path(c,line,null,'#8375c9ba',3.6);path(c,line,null,'#fffaff',1.9);
  }
  const sheen=gradient(c.createLinearGradient(0,jy,w,ey),['#806dcc3a','#fffbff76','#ac9dff05','#fffaff71']);
  c.fillStyle=sheen;c.fillRect(-10,jy-10,tx+20,ey-jy+40);
  c.restore();
  let spar=new Path2D();spar.moveTo(1,12);
  spar.bezierCurveTo(jx*.5,-8,jx*.64,jy+15,jx-9,jy-5);
  spar.quadraticCurveTo(jx+1,jy-18,jx+14,jy-6);
  spar.bezierCurveTo(jx+(tx-jx)*.68,jy+28,tx-5,ty-52,tx,ty);
  spar.bezierCurveTo(tx-18,ty-60,jx+(tx-jx)*.65,jy+42,jx+5,jy+6);
  spar.bezierCurveTo(jx-4,jy-3,jx*.6,10,0,35);spar.closePath();
  const highlight=gradient(c.createLinearGradient(jx,jy-15,jx,jy+55),['#fff','#dfd3ff','#fffaff','#cfbef4']);
  path(c,spar,highlight,'#9382c8',1.45);
  if(maxed||boost>.04){
    c.save();c.translate(jx,jy);c.scale(.5+boost*.55+(maxed?.6:0),.52+boost*.45+(maxed?.62:0));
    path(c,'M-9 4Q-9 -12 -32 -37Q-6 -29 7 -8L21 2Q1 -2 -9 4Z',highlight,'#9688ce',1.1);
    path(c,'M0 -8Q-8 -20 -21 -28',null,'#fff',1.7);c.restore();
    const chain=new Path2D();chain.moveTo(jx,jy);chain.quadraticCurveTo(jx+42,jy+78,tx-24,ty-61);
    path(c,chain,null,'#7660ab',1.75);path(c,chain,null,'#fff',.8);
  }
  if(stage>=3||boost>.04){
    crystal(c,jx,jy,maxed?1.15:.85);
    const drop=38+7*cos(beat-.6),x=jx+sin(beat-.65)*4;
    c.beginPath();c.moveTo(jx,jy+6);c.lineTo(x,jy+drop);c.strokeStyle='#8877b9';c.lineWidth=1.4;c.stroke();
    crystal(c,x,jy+drop,.78,.1*sin(beat));
  }
  if(boost>.004){
    c.globalAlpha*=boost;
    glow(c,jx,jy,36,'#96aeff',.83);
    star(c,jx,jy,13+3*sin(beat),'#fff');
  }
  c.restore();
}
window.DragonFX={star,glow,leather,crystal,gradient};
})();
