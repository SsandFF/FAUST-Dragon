// Each activity uses a dedicated idle drawing and an independent prop rig.
// Portrait coordinates are original asset coordinates. Right and left refer to the screen.
(()=>{
'use strict';
const {pi,tau,sin,cos,clamp,S,step,ink,line,disk,arc,grad,local,opacity,dual,mist,metal,skin,chrome,make,stamp,glow,star,gem,cog,moon,prism,rand}=Cel;
const lilac='#a28cce',blue='#9fa9ff',white='#fffaff',deep='#776199';
const interp=(x,y,t)=>x+(y-x)*t;
const seq=(t,a,b,d,e)=>step(t,a,b)*(1-step(t,d,e));
const activity=[['抱尾小憩','拨弄星星','月上甜点','星座连线','小提琴慢板','倚月读书','星间红茶'],['机械龙抱枕','发条玩具','机械小鸟','解锁机巧','齿轮与音乐','微型机械宇宙','万机王座 · 咖啡']];
function disc(c,x,y,w,h,fill,rim,width=1,rotation=0){
 c.beginPath();c.ellipse(x,y,w,h,rotation,0,tau);if(fill){c.fillStyle=fill;c.fill()}if(rim){c.strokeStyle=rim;c.lineWidth=width;c.stroke()}
}
const flat=['doze','sirius','parfait','orrery','nocturne','folio','tearest'];
const gear=['cuddle','windup','canary','puzzle','rhythm','microcosm','tearest'];
const levelNames=['幼龙','成长龙','天使','大天使','神使','半神','完全神格'];
const ages=[10,13,16,18,20,23,25];
const ultimate=['ASTRA AETERNA','MACHINA AETERNA'];
const identity=['弦月','砚霜'];
const keys=(key,m)=>(m?gear:flat)[key];
const info={
 // body height, origin, left pupil, right pupil, approximate iris half width and height
 doze:[479,161,447,375,552,327,0,0],
 sirius:[537,114,440,273,514,284,21,14],
 parfait:[424,203,455,345,545,315,23,10],
 orrery:[581,79,502,223,565,229,16,8],
 nocturne:[611,67,521,243,579,231,15,6],
 folio:[501,166,532,299,591,281,16,7],
 cuddle:[459,170,461,437,572,385,0,0],
 windup:[489,154,471,324,551,313,21,13],
 canary:[574,85,486,329,555,299,16,8],
 puzzle:[595,77,499,272,558,260,13,5],
 rhythm:[605,73,494,244,555,228,0,0],
 microcosm:[508,165,529,304,587,285,13,6],
 tearest:[470,211,485,241,548,233,16,7]
};
function seat(c,n,t,m,b,r,fx,front){
 if(n<0)return;
 const a=step(r,.11,.54);
 if(!a)return;
 const area=front?.97:1, y=[500,558,482,528,555,447,447][n];
 opacity(c,a,c=>{
   local(c,0,y+28*(1-a),0,.78+a*.22,.86+.14*a,c=>{
    if(!front){
      if(n===2&&!m||n===5&&!m){
        const sign=n===2?1:-1;
        local(c,sign*25,-156,n===2?-.89:-.52,sign,1,c=>{
         stamp(c,'luna-seat',-273,-274,558,553,c=>{
          ink(c,'M-70 -246C-304 -161 -286 147 -83 218Q128 294 253 79Q57 217 -88 91Q-217 -46 -70 -246Z',
            grad(c,-250,9,124,88,['#ced3ff','#fcf7ff','#dcdbff','#fffaff','#ccc5ff']),lilac,1.55);
          line(c,'M-79 -234C-280 -149 -277 125 -87 204Q97 279 239 95','#fff',3.7);
          line(c,'M-83 -208C-184 -91 -157 83 -10 138Q88 179 211 110','#aaa4eb',1.25);
          for(let i=0;i<22;i++){
           const w=i/21*3.6+1.04;
           star(c,215*cos(w),213*sin(w),i%3?5:11,i%3?'#c2aeef':white)
          }
         });
        });
      }else if(n===6){
        if(m)stamp(c,'throne',-258,-357,518,553,c=>{
          // A scalloped silk canopy and two curved upholstered arms. Nothing projects beyond the lace.
          const silk=grad(c,-163,-249,156,46,['#e9e4ff','#b8b0ea','#8078c3','#d7d2fb']);
          disc(c,0,-103,173,211,silk,'#ebe8ff',6);
          disc(c,0,-103,165,202,null,'#9690cd',2);
          disc(c,0,-103,157,194,null,'#f0eeff',1.5);
          for(let j=0;j<48;j++){
            const a=tau*j/48;disk(c,170*cos(a),-103+210*sin(a),3.6,'#f7f2ff','#aba0da',.86)
          }
          dual(c,c=>{
            ink(c,'M108 38C184 8 168 -110 145 -151C213 -175 225 -87 178 -59C219 -65 219 -10 188 25Q161 53 108 38Z',silk,'#eeeaff',3.5);
            line(c,'M137 32C193 -4 175 -106 164 -138C201 -145 209 -92 182 -84M173 7Q207 -17 191 -37Q182 -46 178 -29','#fffaff',2.1);
          });
        });
        else{
          glow(c,0,-106,245,blue,.38);
          local(c,0,-134,t*.029,1,1,c=>stamp(c,'cathedral',-255,-255,510,510,c=>{
           for(let j=0;j<16;j++){
            c.rotate(pi/8);
            ink(c,'M-57 -126Q-31 -147 0 -221Q32 -147 57 -126Q18 -87 0 0Q-21 -83 -57 -126Z',grad(c,0,-211,0,-15,['#d7ccff67','#8683d070','#ddd9ff00']),'#cfc0ff8f',1.42);
            line(c,'M-16 -152L0 -235L16 -152','#ede9ff9e',1);
            star(c,0,-221,j%2?12:19,white);gem(c,0,-174,7)
           }
          }));
        }
      }
    }
    if(n===6||m||n===0){
     local(c,0,0,0,1,.19,c=>{
       if(!front)disk(c,0,0,198,grad(c,-150,-36,121,58,['#c0b3fca8','#a59bea85','#dfe2ff99']),white,5);
       const a=front?0:pi;
       arc(c,205,a,a+pi,blue,4);arc(c,204,a,a+pi,white,2);
       if(m)for(let i=0;i<24;i++)disk(c,214*cos(a+pi*i/24),214*sin(a+pi*i/24),3,'#eceaff');
     })
    }
    if(front&&n===6){
      for(let s of [-1,1]){
       local(c,185*s,-2,t*.22*s,1,1,c=>{
         if(m){disc(c,0,0,20,20,'#bab9ecbb',white,1.4);disc(c,0,0,15,15,null,white,1.1);gem(c,0,0,7)}
         else{star(c,0,0,37,blue);star(c,0,0,29,white);if(fx)glow(c,0,0,42,white,.55)}
       })
      }
    }
   })
 })
}

// The provisioned cup forms in the palms before seating. The arm rig then takes over.
const cupOnly=new Path2D('M504 509C503 493 568 493 570 505Q567 535 552 543L551 550Q537 555 521 549L522 544Q507 535 504 509Z');
function clipPaint(c,clip,img,x=0,y=0){
  c.save();c.clip(clip);c.drawImage(img,x,y);c.restore()
}
function stow(c,x,y,z,m,t,s,base){
  if(s<=0)return;
  local(c,x,y,0,z*s,z*s,c=>{
    c.translate(-536,-507);
    ink(c,'M506 506Q482 495 486 511Q487 535 514 537L512 531Q495 529 493 514Q489 505 506 513Z',grad(c,490,510,509,536,mist),deep,1.25);
    clipPaint(c,cupOnly,base);
    if(m){disc(c,536,509,26,4.2,'#57364a');cog(c,537,529,9,9)}
  })
}
function cupVapour(c,x,y,t,a){
 if(a<=.002)return;
 for(let i=0;i<3;i++){
   const u=(t*.47+i*.33333)%1,xx=x-12+i*11,yy=y-u*27;
   const p=new Path2D();p.moveTo(xx,yy-12);
   p.bezierCurveTo(xx+16*cos(t*1.6+i)-2,yy-32,xx-15*sin(t*1.6+i),yy-40,xx+6*cos(2.1*t+i),yy-68);
   opacity(c,a*sin(u*pi)*.63,c=>{line(c,p,'#cbbff9',4);line(c,p,white,2.1)});
 }
}
// Three hand-painted poses provide sleeve folds. Animate the arm and cup on an
// independent path. Only the torso behind that path is substituted; no extra forearm.
const aureoles=new WeakMap();
function aureole(c,img,x,y,w,h,k){
 if(k<.01||!img)return;
 let light=aureoles.get(img);
 if(!light){
    // Calculated once from clean coverage, no matte color or threshold noise baked in.
    const plate=make(400,528),p=plate.getContext('2d');
    p.drawImage(img,72,72,256,384);p.globalCompositeOperation='source-in';p.fillStyle='#fffaff';
    p.fillRect(0,0,400,528);
    light=make(400,528);const g=light.getContext('2d');
    for(const [blur,col,amt] of [[29,'#b490ff',.88],[13,'#e1cdff',.95],[5,'#fff8ff',.78]]){
       p.fillStyle=col;p.fillRect(0,0,400,528);
       g.globalAlpha=amt;g.filter='blur('+blur+'px)';g.drawImage(plate,0,0)
    }
    g.filter='none';g.globalAlpha=1;g.globalCompositeOperation='destination-in';
    const mask=g.createRadialGradient(200,264,110,200,264,267);
    mask.addColorStop(0,'white');mask.addColorStop(.65,'white');mask.addColorStop(1,'transparent');
    g.fillStyle=mask;g.fillRect(0,0,400,528);
    aureoles.set(img,light);plate.width=plate.height=0;
 }
 opacity(c,k,c=>c.drawImage(light,x-w*.28125,y-h*.1875,w*1.5625,h*1.375));
}
window.Reverie={stow,cupVapour,activity,aureole,keys,levelNames,ages,ultimate,identity,info,seat,flat,gear};
// The lip remains invariant in space. Negative apparent pitch hides the liquid;
// the exposed foot ellipse is then on the near side of the bowl.
function vessel(c,angle,m=false){
 const phi=.244-angle,ry=32*sin(phi),x=0,y=ry,depth=38*cos(phi);
 const edge='#997fa8';
 c.save();c.translate(x,y);
 // porcelain has a fixed radius; the lower arc of the rim passes through the lip at entry.
 const bowl=new Path2D();
 bowl.moveTo(-32,0);bowl.bezierCurveTo(-30,depth*.63,-23,depth*.88,-13,depth-1);
 bowl.quadraticCurveTo(0,depth+3,13,depth-1);
 bowl.bezierCurveTo(23,depth*.88,30,depth*.63,32,0);
 bowl.bezierCurveTo(15,-1.34*Math.abs(ry),-15,-1.34*Math.abs(ry),-32,0);
 const body=grad(c,0,0,0,depth,['#fcfaff','#fffaff','#eee1f1','#e5d6ed']);
 ink(c,bowl,body,edge,1.25);
 c.save();c.clip(bowl);
 c.fillStyle=grad(c,-32,0,32,0,['#b5a4cb86','#ffffff48','#fffcffa5','#e3d2f25c','#9476bc91']);c.fillRect(-33,-17,68,65);
 const band=new Path2D();
 band.moveTo(-32,3);band.bezierCurveTo(-20,3+ry*1.33,20,3+ry*1.33,32,3);
 line(c,band,'#b19bd5',2.58);
 c.translate(0,2.1);line(c,band,'#fdf8ff',.92);c.restore();
 if(ry>0){
   disc(c,0,0,32,ry,'#fff7f4',edge,1.23);
   if(ry>.86)disc(c,0,Math.max(0,ry*.21),29,ry*.54,m?'#573b4b':'#b65220');
   if(ry>1.72)disc(c,-7,ry*.3,7,.67,'#ffe5be');
 }else{
   const rim=new Path2D();rim.moveTo(-32,0);rim.bezierCurveTo(-18,ry*1.34,18,ry*1.34,32,0);
   line(c,rim,edge,1.2);
 }
 const footY=depth-.7;
 c.translate(0,footY);
 const base=new Path2D();
 base.moveTo(-12,-3);base.quadraticCurveTo(0,-1+ry*.51,12,-3);base.lineTo(14,1);base.quadraticCurveTo(0,3+Math.abs(ry)*.43,-14,1);base.closePath();
 ink(c,base,'#f2e6f7',edge,.85);
 if(ry<-.15){disc(c,0,.65,14,Math.abs(ry)*.445,'#fffbff',edge,1.04);disc(c,0,.65,10.3,Math.abs(ry)*.32,'#e2d7ee','#cbbad9',1.08)}
 if(m)cog(c,0,-depth*.48,6.4,9);
 c.restore()
}
window.Reverie.vessel=vessel;
})();
