// FAUST DRAGON · 砚霜 / pocket instruments in porcelain, vitreous enamel and filigree.
// The dress belongs to the portrait. Nothing in this module sits on the body.
// All bearings take time from the shared animation clock; no timers or bitmap edits.
(()=>{
'use strict';
const {pi,tau,sin,cos,clamp,S,ink,line,disk,arc,grad,local,opacity,dual,stamp,glow,star}=Cel;
const names=Object.freeze(['机械魔方','精密操作器','构造长枪','浮游兵装','万机神轮','星轨巨剑','万机神权核心']);
const ivory='#fffdfd',pewter='#a395c5',violet='#8e7bb8',veil='#e7def9';
const milk=['#d3c4ec','#fffefd','#fdf9fe','#ede7fa','#d4c8f0','#f3effe'];
const enamel=['#c4b4ea','#d9daff','#eff3ff','#c8c4fa','#a69eda','#d9d1ff'];
const wire=['#ad9dcb','#fefeff','#f8f4ff','#d4c8ef','#fefcff'];
const oval=(c,x,y,rx,ry,fill,edge,w=1)=>{
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);
 if(fill){c.fillStyle=fill;c.fill()}
 if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
};
function tile(c,key,x,y,w,h,paint){stamp(c,'bijou-'+key,x,y,w,h,paint,2.15)}
function china(c,s,x,y,X,Y,p=milk,w=1){
 ink(c,s,grad(c,x,y,X,Y,p),pewter,w)
}
function lace(c,p,w=2.1){
 line(c,p,'#af9fcfd9',w+1.2);
 line(c,p,ivory,w)
}
function cab(c,x,y,r,blue=false){
 const k=r/16;
 local(c,x,y,0,k,k,c=>tile(c,blue?'moonstone':'pearl',-19,-19,38,38,c=>{
   const g=c.createRadialGradient(-5,-6,.3,0,0,16);
   const cols=blue?['#ffffff','#d8d9ff','#adaaef','#9e91d2','#c9c5ff','#ecebff']:
                   ['#ffffff','#fffeff','#f5f0ff','#e8e3fc','#d0c1e9','#fbf7ff'];
   for(let j=0;j<cols.length;j++)g.addColorStop(j/(cols.length-1),cols[j]);
   disk(c,0,0,16,g,blue?violet:pewter,1.15);
   arc(c,13.8,.16,1.85,'#fffafeab',1.1);
   oval(c,-5.3,-7.6,3.6,2.9,'#fff');disk(c,6.6,8.1,1.55,'#f8f7ff')
 }))
}
function drop(c,x,y,r,rot=0){
 const k=r/13;
 local(c,x,y,rot,k,k,c=>tile(c,'dew',-13,-18,26,37,c=>{
    china(c,'M0 -15 C-5 -10 -10 -3 -10 4 C-10 18 10 18 10 4 C10 -3 5 -10 0 -15Z',-9,1,7,-2,wire,1.15);
    ink(c,'M0 -11 C-6 -4 -8 1 -7 6 A7 7 0 0 0 7 6 Q8 0 0 -11Z',grad(c,0,-10,1,12,['#d9cfff','#9c8dd8','#b7b5fd','#f9f7ff']),pewter,.7);
    line(c,'M-1 -6Q-5 0 -5 4',ivory,1.7);disk(c,1,8,1.4,ivory)
 }))
}
function bloom(c,x,y,k,r=0){
 local(c,x,y,r,k,k,c=>tile(c,'bloom',-22,-22,44,44,c=>{
    for(let i=0;i<5;i++){
      c.rotate(tau/5);
      china(c,'M0 0 C-26 -15 2 -27 6 -14 Q8 -8 0 0Z',-8,-5,5,-18,milk,.78);
      line(c,'M0 -3Q-5 -9 -3 -13',veil,1.15)
    }
    cab(c,0,0,6,true)
 }))
}
function pendant(c,x,y,dir,s,k=1){
 local(c,x,y,dir,k,k,c=>{
   lace(c,'M0 0V21',.9);cab(c,0,6,2.4);cab(c,0,13,1.7);
   drop(c,0,29,9);if(s>0)star(c,-2,25,4,ivory,s)
 })
}
function lustre(c,x,y,r,t,b,fx){
 if(!fx)return;
 glow(c,x,y,r*(1+.26*b),'#dac7ff',.18+.12*cos(t*1.67));
 star(c,x,y,r*(.21+.105*b),ivory,.72+.22*sin(t*1.91),.1*sin(t))
}
// Openwork escutcheon with a hand-turned, spring-like center.
function dial(c,x,y,r,t){
 local(c,x,y,t,r/28,r/28,c=>tile(c,'dial',-31,-31,62,62,c=>{
    disk(c,0,0,27,null,pewter,2.5);disk(c,0,0,27,null,ivory,1.55);
    for(let i=0;i<6;i++){
      c.rotate(pi/3);
      lace(c,'M0 -6C-12 -14 -4 -22 0 -26C6 -23 9 -14 0 -6',1.34);
      disk(c,0,-25,1.5,ivory)
    }
    disk(c,0,0,11,null,ivory,1.65);cab(c,0,0,7,true)
 }))
}
function charm(c,t,b,fx){
 // A rounded music box in oblique projection. Each enamel face has its own hinge.
 const s=.12*sin(.42*t),left=35+8*s,right=34-8*s,z=.31+.026*cos(t);
 const surface=(x,y,a,h,k)=>{
   c.save();c.translate(x,y);
   c.transform(a/64,h/64,0,k,0,0);
   tile(c,'box',-3,-4,70,72,c=>{
     china(c,'M11 0H53Q64 0 64 11V51Q64 64 53 64H11Q0 64 0 51V11Q0 0 11 0Z',3,4,55,63,wire,1.2);
     china(c,'M14 5H50Q59 5 59 15V49Q59 59 50 59H14Q5 59 5 49V15Q5 5 14 5Z',1,12,59,55,enamel);
     local(c,32,32,0,1,1,c=>{
       for(let j=0;j<4;j++){
         c.rotate(pi*.5);
         line(c,'M-20 -14Q-21 -22 -14 -20C-9 -19 -9 -12 -15 -12Q-20 -12 -16 -16',ivory,1.8)
       }
     });
     bloom(c,32,32,1.02,.04)
   });c.restore()
 };
 local(c,0,1+7*b,0,1,1,c=>{
   ink(c,'M-34 -23Q0 -50 33 -23L30 16L-27 19Z',grad(c,-28,0,24,5,enamel));
   surface(-left,-20-left*z,left,left*z,.88);surface(0,-20,right,-right*z,.88);
   cab(c,0,30,3.5);cab(c,0,-16,3.5,true)
 });
 opacity(c,b,c=>{cab(c,0,-27,11,true);lustre(c,-4,-30,34,t,b,fx)});
 local(c,0,-21-20*b,.075*sin(t),1,1,c=>{
   tile(c,'boxlid',-45,-42,90,49,c=>{
     china(c,'M-38 -9Q-45 -15 -36 -19L-8 -30Q0 -33 8 -30L35 -19Q46 -14 38 -10L6 4Q0 6 -6 4Z',-36,-13,26,-9,milk);
     china(c,'M-38 -16Q-41 -20 -30 -23L-8 -31Q0 -35 8 -31L30 -23Q41 -20 38 -16L5 -3Q0 -1 -5 -3Z',-38,-17,29,-16,enamel,.83);
     oval(c,0,-18,22,8,'#f4efff',ivory,1.3)
   });
   local(c,0,-19,0,1,.8,c=>{
     const q=.62+.31*cos(t*.91);
     for(const f of [-1,1])oval(c,f*8*q,-8,7*q,6,null,ivory,2.6);
     lace(c,'M0 -9V3',2);cab(c,0,1,3.25)
   })
 });
 opacity(c,b,c=>{
   for(const f of [-1,1]){
     const a=.91*t+(f<0?pi:0);
     cab(c,53*cos(a),-11+15*sin(a),4.9,true);
     star(c,53*cos(a)-2,-14+15*sin(a),6,ivory,.87)
   }
 });
 lustre(c,-12,-41-19*b,26,t,b,fx)
}

// 1 • A jeweller's double caliper, seen through a moving inspection loupe.
function instrument(c,t,b,fx){
 const a=.74+.11*sin(t*.6);
 local(c,9,15,-a,1,1,c=>tile(c,'handle',-19,19,38,95,c=>{
    china(c,'M-10 21Q-13 29 -6 39C-2 55 -15 77 -7 94Q0 108 7 94C15 77 2 55 6 39Q13 29 10 21Z',-9,66,11,69,milk);
    china(c,'M0 42C-1 53 -11 82 0 93C11 82 1 53 0 42Z',-7,67,8,66,enamel);
    line(c,'M-3 59Q-7 77 -3 86',ivory,1.65);
    oval(c,0,38,7,3,ivory,pewter);bloom(c,0,95,.47)
 }));
 local(c,0,-4,0,1,1,c=>{
   const g=c.createRadialGradient(-9,-15,4,1,2,46);
   g.addColorStop(0,'#f9fbffbe');g.addColorStop(.56,'#c3c0fa66');g.addColorStop(.88,'#cbbffc7d');g.addColorStop(1,'#f7edffcb');
   disk(c,0,0,45,g,pewter,8);disk(c,0,0,45,null,grad(c,-45,0,45,1,milk),6.4);
   disk(c,0,0,40,null,ivory,1.6);arc(c,35,3.5,4.38,'#ffffffa1',3.4);
   local(c,0,0,t*.19,1,1,c=>{
     tile(c,'loupe',-52,-52,104,104,c=>{
       for(let j=0;j<12;j++){
         c.rotate(pi/6);
         lace(c,'M-11 -44Q-1 -36 11 -44',1.22);
         if(!(j%3))cab(c,0,-45,4.7,true)
       }
     })
   });
   dial(c,-2,1,17,-t*.56);
   cab(c,0,0,8+b*2.6,true);lustre(c,-4,-3,29,t,b,fx)
 });
 // Each arm carries a swivel and a pair of enamel jaw tips.
 for(const f of [-1,1]){
   local(c,f*40,-23,0,f,1,c=>{
     local(c,0,0,-.24+.086*sin(t*1.23)+.42*b,1,1,c=>{
       tile(c,'arm',-10,-53,30,64,c=>{
         china(c,'M-4 -3 C3 -18 10 -25 1 -44 C-2 -53 8 -54 12 -43 Q23 -24 5 6Z',-1,0,15,-1);
         line(c,'M3 -8Q15 -29 7 -43',pewter,1.1)
       });
       local(c,6,-44,.18*sin(t*.89)-b*.56,1,1,c=>{
         china(c,'M0 -4 C-12 -23 -22 -13 -31 -20 C-24 -4 -13 -12 -3 4Z',-8,-14,-14,5,wire);
         cab(c,-29,-17,3.35);cab(c,0,0,6,true)
       })
     });
     bloom(c,0,0,.51,.1)
   })
 }
 opacity(c,b,c=>{cab(c,0,-86+sin(t)*3,7.7,true);lustre(c,-2,-88+sin(t)*3,30,t,b,fx)})
}

// Reusable chased silver stem, bellflower guard and a spring-loaded collar.
function floret(c,x,y,a,s){
 local(c,x,y,a,s,s,c=>tile(c,'floret',-10,-48,68,71,c=>{
   china(c,'M-4 2 Q4 -14 16 -16 C33 -21 34 -34 42 -42 C45 -11 32 -12 30 -2 C19 11 7 7 -4 2Z',6,-34,31,3,milk);
   china(c,'M2 3C16 -15 24 -6 37 -26 C30 -8 22 5 2 3Z',12,-14,25,4,enamel,.74);
   line(c,'M8 1Q29 -7 38 -30',ivory,1.23);
   lace(c,'M15 4C31 17 47 4 41 -6C37 -12 30 -7 32 -3Q36 1 38 -4',1.67);
   cab(c,17,2,3.8);cab(c,42,-42,2.65)
 }))
}
function shaft(c,y,h,r){
 local(c,0,y,0,r/4.2,h/210,c=>tile(c,'stem',-13,-8,26,228,c=>{
   china(c,'M-4 0 C-6 56 -1 104 -4 177 Q-6 196 0 211 Q6 196 4 177 C1 104 6 56 4 0Z',-4.3,0,4.2,0,wire,1.1);
   for(let i=0;i<7;i++)local(c,0,8+i*26,0,1,1,c=>line(c,'M-4 0L4 6',pewter,.78));
   for(const j of [9,31,143,179,184])oval(c,0,j,6,2,ivory,pewter,.85);
   drop(c,0,203,9)
 }))
}
function argent(c,t,b,fx){
 local(c,0,-62,0,1,1,c=>{
   shaft(c,0,202,4.7);
   tile(c,'leaf',-26,-118,52,141,c=>{
     china(c,'M0 -111C-1 -95 -20 -71 -20 -46 Q-18 -19 0 9 Q18 -19 20 -46 C20 -71 1 -95 0 -111Z',-21,0,21,0,wire,1.18);
     china(c,'M0 -97C-2 -85 -15 -62 -15 -43Q-14 -17 0 -6Q14 -17 15 -43C15 -62 2 -85 0 -97Z',-12,-25,13,-74,enamel,.8);
     line(c,'M0 -91C0 -78 -20 -45 0 -9 C20 -45 0 -78 0 -91V-9',ivory,1.23)
   });
   dual(c,(c,f)=>{
     floret(c,0,-3,-.22+.39*b+.026*sin(t+f),.75+b*.17);
     lace(c,'M6 0C24 9 19 29 9 21Q7 18 10 15',1.4);
     opacity(c,b,c=>floret(c,4,-10,-.64,1.06));
     if(f===1)pendant(c,18,14,.19*cos(t*.84),.62,.86)
   });
   cab(c,0,-4,11.5,true);lustre(c,-2,-6,44,t,b,fx)
 });
 opacity(c,b,c=>{
    // One continuous ribbon winds down the stem.
    const strand=new Path2D();
    for(let j=0;j<=42;j++){
      const q=j/42;
      strand.lineTo(sin(q*pi*4+t*.81)*15*sin(pi*q),-53+182*q)
    }
    line(c,strand,'#d7caff9c',3.5);line(c,strand,ivory,1.1);
    cab(c,0,-97,4,true)
 })
}

// 3 • A flight of enamel butterfly automata. The thorax and each wing have
// independent bearings. The wings turn out of plane rather than changing speed.
function butterfly(c,t,b,k,fx){
 const stroke=.5+.5*cos(t*1.79);
 dual(c,(c,f)=>{
   local(c,1,2,-.04-.17*b,.72+.22*stroke+.09*b,1,c=>{
     local(c,3,9,.13+.20*stroke+.04*f,1,1,c=>tile(c,'hindwing',-5,-10,62,64,c=>{
       china(c,'M0 2Q12 -13 40 0 C66 11 38 47 21 40 Q6 35 0 2Z',0,32,38,-5,wire);
       china(c,'M5 6Q31 -9 43 9C46 24 28 37 19 30Q12 25 5 6Z',11,-3,27,29,enamel,.73);
       lace(c,'M8 9 Q19 10 22 20 T40 15',1.32);
       cab(c,26,29,3.2)
     }));
     local(c,1,6,-.09*stroke-.18*b,1,1,c=>tile(c,'forewing',-6,-58,84,79,c=>{
       china(c,'M0 3C4 -27 29 -48 54 -53C73 -56 72 -35 57 -29C65 -25 52 -7 43 -8C42 3 25 13 0 3Z',13,-48,22,12,milk);
       china(c,'M5 -.5 C21 -44 72 -60 55 -37 C41 -13 22 -4 5 -.5Z',10,-22,53,-37,enamel,.87);
       line(c,'M5 0 Q38 -31 57 -36M28 -20Q24 -19 22 -26M11 -3Q27 5 41 -8',ivory,1.7);
       lace(c,'M19 0Q31 4 39 -9Q50 -10 54 -21M12 -3Q40 -16 43 -32',1);
       cab(c,43,-32,4.4);cab(c,37,-9,2.35,true)
     }))
   });
   lace(c,'M0 -11Q4 -24 13 -25',1);cab(c,13,-25,2.23);
   opacity(c,b,c=>{pendant(c,12,22,.1*sin(t),.62,.58);star(c,51,-46,7,ivory,.91)})
 });
 drop(c,0,8,15,pi);cab(c,0,-7,7.2,true);cab(c,0,-16,4.33);
 if(k===0)lustre(c,0,-11,31,t,b,fx)
}
function escort(c,t,b,fx,d){
 const s=.63+.37*d;
 for(const f of [-1,1]){
    const x=42+13*sin(t*.61+f),y=f*(75+8*b)+4*cos(t*.71+f);
    local(c,x*s,y*s,.34*f+.12*sin(t+f),.456,.456,c=>butterfly(c,t+f*1.3,b,1,fx))
 }
 local(c,-6,0,-.21+.07*sin(.79*t),.84,.84,c=>butterfly(c,t,b,0,fx))
}

// 4 • A hunting watch. The enamel bow floats above its case, the moon phase
// turns behind the dial and the hands keep a fixed 12:1 train ratio.
function watch(c,t,b,fx){
 tile(c,'watch',-76,-108,152,190,c=>{
   oval(c,0,-82,18,15,null,pewter,4.3);oval(c,0,-82,18,15,null,ivory,2.83);
   china(c,'M-9 -69Q-16 -78 -7 -82Q0 -87 7 -82Q16 -78 9 -69Z',-10,-77,10,-77,wire);
   for(let j=-2;j<=2;j++)line(c,new Path2D('M'+(j*3)+' -81v10'),pewter,.78);
   disk(c,0,0,72,grad(c,-58,-51,67,56,wire),pewter,1.25);
   disk(c,0,0,68,grad(c,0,-68,4,56,enamel),ivory,1.55);
   disk(c,0,0,60,grad(c,-38,-54,37,61,milk),pewter,.95);
   for(let j=0;j<60;j++){
     c.rotate(tau/60);line(c,j%5?'M0 -55V-52':'M0 -57V-49',j%5?pewter:violet,j%5?.85:1.5);
     if(!(j%5)){
       lace(c,'M-16 -62 Q0 -55 16 -62',1.32);
       cab(c,0,-64,j%15?2.3:4.12,j%15===0);
       if(j%15===0)drop(c,0,-49,4.5,pi)
     }
   }
   disk(c,0,0,41.6,null,'#c6bae5',.83);
   disk(c,0,0,38.9,null,ivory,1.68);
   for(let j=0;j<4;j++){
      c.rotate(pi/2);
      line(c,'M0 -5 Q-4 -32 -15 -28 Q-21 -22 -10 -19 Q0 -18 0 -5Q4 -32 15 -28Q21 -22 10 -19Q0 -18 0 -5','#d3c5ee',1.05)
   }
 });
 local(c,0,-22,.13*t,1,1,c=>tile(c,'moonPhase',-19,-19,38,38,c=>{
   disk(c,0,0,15,grad(c,-6,-6,4,10,['#9288cf','#c2c1fa']),pewter,1.1);
   ink(c,'M-2 -11A11 11 0 1 0 9 8A13 13 0 0 1 -2 -11Z',ivory);
   star(c,6,-3,4.1);star(c,2,-8,1.8)
 }));
 dial(c,0,22,14,-.21*t);
 for(const [angle,h] of [[.036*t-.77,.77],[.432*t+.61,1]]){
   local(c,0,0,angle,.76,h,c=>{
     china(c,'M0 -46 Q-5 -38 -2 -27 V-7 Q-6 0 -2 9L0 13L2 9Q6 0 2 -7V-27Q5 -38 0 -46Z',-2,-2,2,0,[violet,'#7162aa',pewter],.6);
     oval(c,0,-36,1.4,4,ivory)
   })
 }
 cab(c,0,0,6,true);
 opacity(c,b,c=>{
    local(c,0,0,.016*cos(t*.81),1,1,c=>tile(c,'bezel',-96,-96,192,192,c=>{
      for(let i=1;i<12;i++){
        c.rotate(pi/6);
        lace(c,'M-20 -71Q0 -100 20 -71Q0 -87 -20 -71Z',1.33);
        if(i%3)cab(c,0,-85,3.56,true);else bloom(c,0,-84,.48)
      }
    }));
    pendant(c,0,77,.11*sin(.96*t),.62,.56)
 });
 lustre(c,0,-62,42,t,b,fx)
}

// 5 • A broad moon-glass blade in a single continuous silver mount.
function sword(c,t,b,fx){
 tile(c,'sword',-38,-174,76,362,c=>{
   china(c,'M-4 -151Q-13 -146 -8 -126Q-4 -110 -9 -86H9Q5 -111 8 -126Q13 -146 4 -151Z',-8,-70,10,-70,enamel);
   drop(c,0,-152,16.5);
   for(let j=0;j<5;j++)oval(c,0,-135+10*j,8-j*.52,1.85,ivory,pewter,.74);
   china(c,'M-17 -87Q-26 -76 -23 -31 C-20 45 -14 152 0 176 C14 152 20 45 23 -31 Q26 -76 17 -87Z',-25,-65,25,-66,milk,1.18);
   china(c,'M-12 -73 Q-17 -45 -14 -12 C-11 69 -3 112 0 133 C3 112 11 69 14 -12 Q17 -45 12 -73Z',-13,-62,12,-7,enamel,.81);
   line(c,'M0 -52V141M-17 -64Q-19 -10 -13 12M17 -64Q19 -10 13 12',ivory,1.65);
   dual(c,c=>{
     lace(c,'M0 -6 C-12 -12 -11 -42 0 -34 Q8 -27 0 -22 M0 2 Q10 44 0 86',1.15)
   });
   drop(c,0,6,8)
 });
 local(c,0,-78,0,1,1,c=>{
   dual(c,(c,f)=>{
      floret(c,0,0,.41-.23*b,1.15);
      lace(c,'M0 5C26 24 59 10 58 -9Q57 -22 47 -20C40 -18 44 -9 49 -11',2.4);
      opacity(c,b,c=>{
         floret(c,8,-4,-.25,.84);
         pendant(c,52,1,.15*sin(t*.74+f),.49,.83)
      })
   });
   bloom(c,0,0,1.38,.2);cab(c,0,0,9.5,true)
 });
 opacity(c,b,c=>{
   for(const f of [-1,1]){
     const ph=.51*t+(f===1?0:pi);
     local(c,0,24,0,f,1,c=>{
        lace(c,'M4 -74C79 -41 6 114 0 125',.92);
        const z=.5+.5*sin(ph),k=1-z;
        cab(c,4*k*k*k+237*k*k*z+18*k*z*z,-74*k*k*k-123*k*k*z+342*k*z*z+125*z*z*z,3.8,true)
     })
   }
 });
 lustre(c,0,-78,43,t,b,fx)
}

// 6 • The celestial nécessaire. A pierced porcelain dome rises on an articulated
// frame. The small armillary sphere is always visible inside the glass.
function shell(c){
 tile(c,'coquille',-63,-92,126,109,c=>{
   china(c,'M-54 0C-51 -38 -30 -66 0 -71 C30 -66 51 -38 54 0Z',-53,3,52,-7,enamel);
   dual(c,c=>{
     china(c,'M17 -62C37 -48 43 -21 41 -5L28 -3C29 -24 29 -43 17 -62Z',18,-22,42,-17,milk,.76);
     lace(c,'M0 -64C15 -57 37 -46 46 -23C44 -39 29 -48 24 -38C20 -30 37 -27 34 -36',1.41);
     lace(c,'M2 -5Q19 -11 22 -26Q28 -4 45 -10',1.53);
     lace(c,'M9 -67Q28 -58 13 -42Q2 -28 16 -10',1.21);
     for(const [x,y] of [[40,-34],[33,-41],[34,-11],[19,-28],[18,-15],[11,-52]])cab(c,x,y,1.93)
   });
   china(c,'M0 -60C-5 -47 -16 -31 0 -17C16 -31 5 -47 0 -60Z',-8,-32,8,-35,milk,.76);
   drop(c,0,-35,8.6);
   china(c,'M-54 -10Q0 3 54 -10Q61 -10 54 -2Q0 15 -54 -2Q-61 -10 -54 -10Z',-52,0,58,-4,wire);
   line(c,'M-51 -5Q0 9 51 -5',pewter,.67);
   for(let i=-4;i<=4;i++)cab(c,i*11,2-.35*i*i,2.23,i%2===0);
   bloom(c,0,-67,.62,.15);cab(c,0,-80,4.81,true)
 })
}
function planet(c,t,b){
 tile(c,'sky',-29,-29,58,58,c=>{
   const g=c.createRadialGradient(-9,-10,1,4,2,29);
   g.addColorStop(0,'#fefaff');g.addColorStop(.18,'#eae3ff');g.addColorStop(.54,'#b2b7fa');g.addColorStop(.82,'#9e8ad1');g.addColorStop(1,'#ebeaff');
   disk(c,0,0,26.7,g,ivory,1.4);
   arc(c,24,2.9,4.2,'#fffafaaf',1.7);
   arc(c,23,.03,1.52,ivory,1.05)
 });
 local(c,0,0,-.3,1,1,c=>{
    oval(c,0,0,9+.9*sin(t),26.2,null,'#ffffffa2',.93);
    oval(c,0,0,26.2,9,null,'#ffffffc9',.92)
 });
 local(c,0,0,.21*t,1,1,c=>tile(c,'firmament',-26,-26,52,52,c=>{
   line(c,'M-16 6L-5 -6L4 3L12 -11L17 -5','#ecedff',.77);
   for(const [x,y,r] of [[-16,6,3],[-5,-6,4],[4,3,6],[12,-11,4],[17,-5,3]])star(c,x,y,r,ivory,.92)
 }));
 opacity(c,b,c=>{star(c,-7,-7,10,ivory,.86)})
}
function orbit(c,r,ry,angle,t,front,k=1){
 local(c,0,0,angle,1,1,c=>{
   const a=front?0:pi;
   c.beginPath();c.ellipse(0,0,r,ry,0,a,a+pi);
   c.strokeStyle=pewter;c.lineWidth=2.6*k;c.stroke();
   c.strokeStyle=ivory;c.lineWidth=1.65*k;c.stroke();
   for(let j=0;j<3;j++){
     const u=t+j*tau/3,s=sin(u);
     if((s>=0)!==front)continue;
     cab(c,r*cos(u),ry*s,k*(j===0?6:3.5)*(1+.10*s),j!==1)
   }
 })
}
function orrery(c,t,b,fx,d){
 const lift=15*b+1.55*sin(.73*t);
 const offset=24+lift;
 const a=-.27+.039*cos(t*.49);
 // Rear armature and ringing meridian.
 tile(c,'armature',-63,-62,126,124,c=>{
   oval(c,0,0,53,57,'#eeecff30',pewter,4.2);
   oval(c,0,0,53,57,null,ivory,2.65);
   oval(c,0,0,49,55,null,ivory,1.35)
 });
 for(const f of [-1,1])local(c,0,0,0,f,1,c=>{
   lace(c,'M43 -29C56 -22 54 13 42 30',2);
   cab(c,50,1,4.6,true)
 });
 local(c,0,-offset,0,1,.87,c=>shell(c));
 local(c,0,offset*.95,0,1,-.83,c=>shell(c));
 orbit(c,72+9*b,14+4*b,a,t*.51,false);
 opacity(c,b,c=>orbit(c,70,19,.42,-t*.29,false,.77));
 local(c,0,0,0,.86+.12*b,.86+.12*b,c=>planet(c,t,b));
 opacity(c,b,c=>orbit(c,70,19,.42,-t*.29,true,.77));
 orbit(c,72+9*b,14+4*b,a,t*.51,true);
 // The white ribbon loops are mounted, not pasted on top of the orb.
 for(const f of [-1,1])local(c,0,0,0,f,1,c=>{
   local(c,50,-offset,-.09-.12*b,1,1,c=>{
     lace(c,'M-4 6C28 11 21 -12 11 -9Q2 -5 9 0Q15 1 13 -4',1.6);
     cab(c,1,3,4.7)
   });
   opacity(c,b,c=>pendant(c,47,offset*.94,.11*cos(t+f),.82,.68))
 });

 lustre(c,-8,-7,48,t,b,fx);lustre(c,0,offset+28,27,t+.56,b,fx)
}
const mechanisms=[charm,instrument,argent,escort,watch,sword,orrery];
// Quieter proportions and softer bobbing keep the gesture and the face dominant.
const anchors=[
 [-168,392,-.079,.92],[201,384,-.088,.82],[-228,471,-.126,.94],
 [-247,426,-.035,1.01],[-225,441,-.12,.81],[-192,464,.13,.91],[-234,510,-.038,.93]
];
function arm(c,n,t,m,b=0,d=1,fx=true,variant='astra'){
 if(!m||!mechanisms[n]||d<=.001)return;
 b=clamp(b);d=clamp(d);
 const [x,y,a,size]=anchors[n],u=(n<3?1.06:.78)*t+n*.54;
 const amount=S(d),r=a+sin(u*.68)*(n>=4?.035:.064)+(1-d)*.26;
 const z=size*(.58+.42*amount),cx=x+3.65*sin(u*.61),cy=y+(n>=4?5:8)*cos(u)+(1-d)*21;
 c.save();c.lineJoin=c.lineCap='round';c.globalAlpha*=amount;
 local(c,cx,cy,r,z,z,c=>mechanisms[n](c,t,b,fx,d));
 c.restore()
}
// Compatibility for older renderers only. The apparel is now drawn by the artist.
function garb(c,n,t,b=0,fx=true){}
window.Arsenal=Object.freeze({names,arm,garb});
})();
