// FAUST DRAGON · common cel and metal vocabulary. All texture keys are finite.
(() => {
'use strict';
const pi=Math.PI,tau=pi*2,{sin,cos}=Math;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const S=x=>clamp(x)**2*(3-2*clamp(x));
const step=(x,a,b)=>S((x-a)/(b-a));
const paths=new Map(),tiles=new Map(),lights=new Map();
function path(d){
  if(typeof d!=='string')return d;
  let p=paths.get(d);
  if(!p){p=new Path2D(d);if(paths.size<220)paths.set(d,p)}
  return p;
}
function ink(c,d,fill,edge,weight=1.1){
  d=path(d);
  if(fill){c.fillStyle=fill;c.fill(d)}
  if(edge&&weight>0){c.strokeStyle=edge;c.lineWidth=weight;c.stroke(d)}
}
function line(c,d,edge,w=1){ink(c,d,null,edge,w)}
function disk(c,x,y,r,fill,edge,w=1){
  c.beginPath();c.arc(x,y,r,0,tau);
  if(fill){c.fillStyle=fill;c.fill()}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
}
function arc(c,r,a,b,col,w=1){
  c.beginPath();c.arc(0,0,r,a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function grad(c,x0,y0,x1,y1,cols){
  const g=c.createLinearGradient(x0,y0,x1,y1);
  for(let i=0;i<cols.length;i++)g.addColorStop(i/(cols.length-1),cols[i]);
  return g;
}
function local(c,x,y,r,sx,sy,paint){
  c.save();c.translate(x,y);if(r)c.rotate(r);c.scale(sx,sy);paint(c);c.restore()
}
function opacity(c,v,paint){
  if(v<=.001)return;
  const original=c.globalAlpha;c.globalAlpha=original*clamp(v);paint(c);c.globalAlpha=original
}
function dual(c,draw){for(const side of [-1,1]){c.save();c.scale(side,1);draw(c,side);c.restore()}}
const mist=['#fdfaff','#f1e9fb','#d6ccf2','#fffaff'],metal=['#9b8eca','#f0f0ff','#fff','#c0c8ed','#fdfaff'];
const skin={edge:'#8579af',silver:'#d9d4f1',lit:'#fffaff',mist:'#efe7fb',white:'#fbf4fb',ice:'#afbcff',bright:'#f6f5ff',mid:'#baa9ea',shade:'#9b91cd'};
const chrome={...skin,edge:'#767fac',silver:'#c2c9e9',mid:'#acbbe5',shade:'#909ec6',ice:'#b5c6ff'};
function make(w,h){const el=document.createElement('canvas');el.width=Math.ceil(w);el.height=Math.ceil(h);return el}
let area=0,hd=false;
function proof(v=true){if(hd!==v){hd=v;area=0;tiles.clear()}}
function stamp(c,id,x,y,w,h,draw,density=1.85){
  if(hd)density=3.55;
  let tile=tiles.get(id);
  if(!tile){
    // Only retain immutable vector designs. Do not retain frames or user strings.
    if(area+w*h*density*density>(hd?69000000:14900000)){
      for(const [k,t] of tiles){
        area-=t.width*t.height;tiles.delete(k);
        if(area<(hd?41600000:9250000))break;
      }
    }
    tile=make(w*density,h*density);
    const p=tile.getContext('2d');p.scale(tile.width/w,tile.height/h);p.translate(-x,-y);
    p.lineJoin=p.lineCap='round';draw(p);tiles.set(id,tile);area+=tile.width*tile.height;
  }
  c.drawImage(tile,x,y,w,h)
}
function glow(c,x,y,r,color,alpha){
  if(alpha<.002||r<.01)return;
  let tile=lights.get(color);
  if(!tile){
    tile=make(160,160);const b=tile.getContext('2d');
    const g=b.createRadialGradient(80,80,0,80,80,80);
    g.addColorStop(0,color);g.addColorStop(.27,color+'95');g.addColorStop(.63,color+'2e');g.addColorStop(1,color+'00');
    b.fillStyle=g;b.fillRect(0,0,160,160);lights.set(color,tile);
  }
  const a=c.globalAlpha;c.globalAlpha=a*clamp(alpha);c.drawImage(tile,x-r,y-r,2*r,2*r);c.globalAlpha=a
}
const flash=new Path2D('M0 -1Q.042 -.062 .74 0Q.05 .046 0 1Q-.052 .059 -.74 0Q-.046 -.05 0 -1Z');
function star(c,x,y,r,col='#fff',a=1,angle=0){
  if(a<.005||r<=0)return;
  c.save();c.globalAlpha*=clamp(a);c.translate(x,y);c.rotate(angle);c.scale(r,r);ink(c,flash,col);c.restore()
}
function gem(c,x,y,r,angle=0,m=false){
  const p=m?chrome:skin;
  c.save();c.translate(x,y);c.rotate(angle);c.scale(r/12,r/12);
  ink(c,'M0 -13L7 -2L6 3L0 13L-6 3L-7 -2Z',grad(c,-6,-3,6,4,[p.lit,p.mid,'#8f9fff','#eeedff']),p.edge,1.35);
  ink(c,'M0 -12L-1 -1L6 -2L2 2L0 11L-6 -2Z','#faf6ffb8');
  ink(c,'M0 -11L-2 0L-6 -2Z','#fff');ink(c,'M-2 0L0 11L-6 2Z','#9d8adb');
  line(c,'M0 -10L2 0L0 11M-6 -2L2 0L6 -2','#feffff',.92);c.restore()
}
function cog(c,x,y,r,teeth,p=chrome,thick=.14){
  c.save();c.translate(x,y);
  const q=new Path2D(),u=tau/teeth;
  for(let i=0;i<teeth;i++){
    for(let [a,d] of [[-.5,.882],[-.28,.882],[-.19,1],[.19,1],[.28,.882]]){
      q.lineTo(r*d*cos((i+a)*u),r*d*sin((i+a)*u));
    }
  }
  q.closePath();q.moveTo(r*(.88-thick),0);q.arc(0,0,r*(.88-thick),0,tau,true);
  ink(c,q,grad(c,-r,-r,r,r,metal),p.edge,.77);
  disk(c,0,0,r*(.86-thick*.35),null,'#fdfeff',Math.min(1.7,r*.06));c.restore();
}
function moon(c,x,y,r,angle=0){
  local(c,x,y,angle,r/40,r/40,c=>{
    ink(c,'M21 -34C-10 -57 -56 -22 -37 16C-25 41 5 47 27 29C-22 36 -23 -28 21 -34Z',grad(c,-33,23,5,-29,metal),'#8574b1',1.6);
    line(c,'M-30 17Q-43 -12 -14 -32M-20 23Q1 39 19 32','#fff',2.1);
  })
}
function prism(c,x,y,r,m=false){
  const p=m?chrome:skin;
  disk(c,x,y,r+1.4,p.silver,p.edge,1.55);
  disk(c,x,y,r,grad(c,x,y-r,x,y+r,['#7878b8',p.mid,p.ice,'#fff']),p.lit,1.7);
  disk(c,x-r*.3,y-r*.35,r*.25,'#fff')
}
const names=['月牙短刃','星象魔导书','银白长枪','弦月长弓','月轮长镰','星衡巨剑','永恒权杖'];
const machines=['机械魔方','精密操作器','构造长枪','浮游兵装','万机神轮','星轨巨剑','万机神权核心'];
const titles=['眠月','观星','银誓','风弦','月冕','星衡','永恒'],clock=['雏轮','手稿','铃兰','发条','天工','星仪','万机'];
const rand=i=>{const k=sin(i*15.759+.171)*4615.736;return k-Math.floor(k)};
window.Cel={pi,tau,sin,cos,clamp,S,step,ink,line,disk,arc,grad,local,opacity,dual,mist,metal,skin,chrome,make,proof,stamp,glow,star,gem,cog,moon,prism,rand,
  weapons:[names,machines],titles:[titles,clock],stats:()=>({stamps:tiles.size,area,paths:paths.size,lights:lights.size})};
})();
