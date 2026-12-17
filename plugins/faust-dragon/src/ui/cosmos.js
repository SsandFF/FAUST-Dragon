// Horizontal coordinates are relative to the spine. All rotations are time based.
(()=>{
'use strict';
const {sin,cos,pi,tau,S,step,clamp,local,dual,opacity,stamp,ink,line,arc,grad,disk,metal,skin,chrome,gem,cog,moon,star,glow,rand,prism}=Cel;
const white='#fffaff',blue='#99a2ff',purple='#bc9fff',edge='#887acc';
function instrument(c,m,k){
 const size=[77,98,129][k],p=m?chrome:skin;
 stamp(c,'limb'+m+k,-163,-163,326,326,c=>{
  const r=size,N=m?24+k*8:12+6*k;
  if(m)arc(c,r+4,0,tau,'#d7ccffb3',.92);
  for(let j=0;j<N;j++){
   const a=tau/N;
   arc(c,r,.009,a-.009,k===1?purple:blue,2.65);
   arc(c,r,.015,a-.015,white,1.22);
   if(j%2===0)arc(c,r-5,0,a*1.81,p.silver,1);
   local(c,r,0,0,1,1,c=>{
    if(m){
      const major=j%Math.max(2,Math.round(N/12))===0;
      line(c,major?'M-7 0H6':'M-3 0H1',major?white:blue,major?1.06:.81);
      if(major)disk(c,5,0,2.1,white,'#c8b3f9',.84)
    }else if(k===1){
      line(c,'M-5 0Q-3 -3 5 -7L19 0L5 7Q-3 3 -5 0Z',purple,.82);
      gem(c,4,0,7.3,pi/2);
    }else if(k===2){
      if(j%3===0){star(c,4,0,27,blue,1,pi/2);star(c,4,0,23,white,1,pi/2);gem(c,3,0,8,pi/2)}
      else for(let l=0;l<3;l++){line(c,l?'M1 0H9':'M-3 0H13',l?'#c9baff':'#fff3ff',l?.91:1.28);c.rotate(a*.06)}
    }else star(c,0,0,6.4);
   });
   c.rotate(a)
  }
  if(m){
    for(let j=0;j<6;j++){
       c.rotate(pi/3);arc(c,r-4,.09,.93,'#dcccffbd',.8);
       local(c,r,0,0,1,1,c=>line(c,'M-7 -16Q3 -6 -2 0Q3 6 -7 16','#efe5ff',1));
    }
  }else{
    arc(c,r+4,.07,pi-.11,'#f1e8ff',.86);arc(c,r+4,pi+.07,tau-.11,'#f1e8ff',.86);
  }
 },1.52)
}
function heavens(c,n,t,m,b,fx,cheap,variant){
 if(n<0)return;
 const amplitude=.65+.35*sin(t*1.45+.72*n);
 const y=[194,177,152,153,181,206,212][n];
 if(fx){
   glow(c,0,y+45,158+n*24,blue,(.2+.06*b)*amplitude);
   glow(c,0,318,188+n*18,purple,.12+b*.05);
 }
 if(n>=2){
   const count=n<4?1:n<6?2:3;
   for(let k=count-1;k>=0;k--){
     const f=[.83,.82,.85,.98,1.08,1.12,1.17][n];
     const q=f*(1+b*.065+.012*amplitude),a=[.118,-.078,.055][k]*t;
     local(c,0,y+(n===2?-99:0),0,q,q*(n===2?.21:1),c=>{
       c.rotate(a);instrument(c,m,k);
       if(fx)for(let j=0;j<4;j++){
        c.rotate(pi/2);
        const r=[77,98,129][k],a=.63+.35*sin(t*1.86+j*.91+k*.27);
        glow(c,0,-r,16,blue,a);star(c,0,-r,7+a*6,white,a)
       }
     })
   }
 }
 if(m&&n>=3){
  local(c,0,339,t*.044,.98,.98,c=>{
    stamp(c,'dial-moon',-267,-267,534,534,c=>{
     for(let i=0;i<12;i++){
       arc(c,216,.033,.489,'#d6cfff7e',1.1);
       arc(c,224,.158,.366,'#fff1ffaf',.8);
       star(c,216,0,6,'#f3f1ff',.72);
       c.rotate(pi/6)
     }
    },1.21)
  })
 }else if(fx&&n>2&&!cheap){
  // Constellations circulate at the outer rim, never across the face.
  const k=variant==='sol'?8:variant==='luna'?3:variant==='terra'?4:6;
  local(c,0,330,-t*.033,1,1,c=>{
   stamp(c,'constellation-'+k,-322,-322,644,644,c=>{
    for(let j=0;j<k;j++){
     const path=new Path2D();
     for(let i=0;i<6;i++){
       let a=(i/8+.093*rand(i+j*11))*tau/k,d=266+46*rand(i+19*j),x=d*cos(a),y=d*sin(a);
       path.lineTo(x,y);star(c,x,y,rand(6*i+j)*4+2,'#edeaff',.9)
     }
     line(c,path,'#b4afff85',.9);c.rotate(tau/k)
    }
   },1.11)
  })
 }
}
function guardian(c,n,t,m,b,dragon,fx){
 if(!dragon||n<5)return;
 const w=(n===6?393:374)+b*9,h=w*dragon.height/dragon.width;
 const a=-.053+.046*sin(t*.48);
 const x=7*sin(t*.57),y=(n===6?19:20)+4*cos(t*.67);
 local(c,x,y+h*.5,a,1,1,c=>{
   const faceX=w*.388,faceY=h*.029;
   if(fx)glow(c,faceX,faceY,86,purple,.38+.125*sin(t));
   c.drawImage(dragon,-w*.5,-h*.5,w,h);
   if(m){
    local(c,faceX+16,faceY-32,-.35*t,.86,.86,c=>stamp(c,'armillary',-42,-42,84,84,c=>{
      cog(c,0,0,37,17,chrome,.032);arc(c,0+34,.21,pi,white,1.35);
    }));
   }
   if(fx)for(let i=0;i<9;i++){
      const u=(i*.109+t*.077)%1;
      const ax=w*(-.416+u*.823),ay=h*(-.36+.42*(2*u-1)**2);
      star(c,ax,ay,5+7*sin(pi*u),white,.49+.46*sin(i*8+t*2.1));
   }
 })
}

function skyway(c,n,t,m,b,front,fx,cheap,variant){
 if(n<0)return;
 if(!front){
  local(c,0,712,0,1,.131,c=>{
   const r=98+n*14+16*b;
   const k=.41+.12*cos(t*1.7);
   c.globalAlpha*=k;
   c.rotate(-t*.15);
   if(m)stamp(c,'dais'+n,-211,-211,422,422,c=>cog(c,0,0,93+n*14,32,chrome,.023),1.1);
   for(let j=0;j<6;j++){
     arc(c,r,.07,.98,blue,3);arc(c,r-6,.36,.84,white,5);arc(c,r*.69,.04,.98,purple,2);
     if(n>=4){line(c,'M-21 46L0 137L21 46','#c7bdff',2.1);star(c,r-7,0,15)}
     c.rotate(pi/3)
   }
  })
 }
 if(n<3&&b<.01||!fx)return;
 const arcs=n===6?3:n>=4?2:1;
 for(let j=0;j<arcs;j++){
  if(cheap&&j===2)continue;
  const y=(n>=5?384:438)+29*j;
  const tilt=[-.22,.36,-.48][j]+.06*sin(.55*t+j);
  local(c,0,y,tilt,1,1,c=>{
    const a=front?0:pi,rx=(162+22*n+6*b)*(1-.112*j),ry=45+18*j;
    const k=clamp(n<3?b:.85+b*.19);
    c.save();c.globalAlpha*=k;
    c.beginPath();c.ellipse(0,0,rx,ry,0,a,a+pi);c.strokeStyle=j%2?'#b5adfa71':'#9d9ef589';c.lineWidth=front?.97:1.35;c.stroke();
    if(j===0){
      c.beginPath();c.ellipse(0,0,rx+4,ry+4,0,a+.18,a+pi-.12);
      c.strokeStyle='#e5ddff9e';c.lineWidth=.8;c.stroke()
    }
    for(let i=0;i<(j?3:4);i++){
     const u=(t*(.43+j*.081)*(j%2?-1:1)+i*tau/(j?3:4)+tau*204)%tau;
     if((u<=pi)!==front)continue;
     const x=rx*cos(u),y=ry*sin(u),s=(i===0?8.6:4.5)*(1+sin(u)*.21);
     glow(c,x,y,s*3,blue,.77);
     if(m){
      local(c,x,y,t*.64,.9,.9,c=>cog(c,0,0,s*1.26,8));
     }else if(i===0){
      if(variant==='luna')moon(c,x,y,s);else{
       disk(c,x,y,s,grad(c,x-s*.6,y-s,x+s*.6,y+s,['#fff','#c1b5ff','#7d87e6']),white,.83);
       c.beginPath();c.ellipse(x,y,s*1.53,s*.35,-.52,0,pi);c.strokeStyle=white;c.lineWidth=.9;c.stroke()
      }
     }
     star(c,x-(i?0:s*.3),y-(i?0:s*.52),s+1.5)
    }
    c.restore();
  })
 }
}
const dusts=Array.from({length:73},(_,i)=>[rand(11+i*4),rand(12+i*4),rand(13+i*4),rand(14+i*4)]);
function dust(c,n,t,m,b,front,cheap){
 const count= Math.round((9+Math.max(n,0)*7+15*b)*(cheap?.56:1));
 for(let i=front?0:1;i<count;i+=2){
   const [s,p,r,z]=dusts[i],u=(t*(.049+.044*s)+p)%1;
   const y=687-613*u,side=i%4<2?-1:1,x=side*(86+z*(118+21*n)+15*cos(t*.75+11*s));
   const alpha=sin(pi*u)*(.57+.41*sin(t*2.2+z*32));
   const radius=1.45+r*r*5.1;
   if(r>.61&&!cheap)glow(c,x,y,radius*3.5,i%3?blue:purple,.68*alpha);
   if(i%3===0&&m)local(c,x,y,u*3,1,1,c=>{c.strokeStyle='#c1b4ff';c.lineWidth=1;c.globalAlpha*=alpha;c.strokeRect(-2,-2,4,4)});
   else if(i%3===1)disk(c,x,y,radius*.47,(i%2?'#d8c7ff':'#fffaff')+Math.floor(alpha*255).toString(16).padStart(2,'0'));
   else star(c,x,y,radius*1.54,i%2?white:'#cfd1ff',alpha,m?pi/4:0);
 }
}
// Horn ornaments sit outside the hairline. Nothing crosses the fringe.
function vestments(c,n,t,m,b,heartX,heartY,top,fx){
 if(n<0||!m&&b<.003&&n<5)return;
 const waist=[321,311,292,276,279,292,305][n];
 const [hx,hy,offset]=[[54,84,-3],[50,64,6],[42,63,-4],[40,51,6],[40,48,5],[34,45,0],[28,40,0]][n];
 const gain=clamp((m?.48:n>4?.33:0)+b*.75);
 dual(c,(c,side)=>{
  c.translate(offset*side,0);
  // Small hovering lights above both temples. No rigid trim on the drawing.
  c.translate(offset*side,0);
  if(fx&&b>.01)local(c,hx+6,top+hy-2+2*sin(t+.41*side),0,1,1,c=>{
      glow(c,0,0,20,blue,.49*b);star(c,0,0,7*b,white,.86)
  })
 });
 if(b<.005)return;
 const px=[-1,3,-2,4,9,5,0][n];
 const py=waist+sin(t*1.4)*1.33;
 opacity(c,b,c=>{
   if(fx)glow(c,heartX,heartY,35,blue,.6+.22*sin(t*2.07));
   star(c,heartX,heartY,15+.9*cos(t*2.4));
   // Enchanted embroidery travels along dress seams from the brooch to the hem.
   dual(c,(c,side)=>{
     c.translate(heartX*side,heartY);
     const d=py-heartY,sx=side*(px-heartX);
     const p=new Path2D();
     p.moveTo(3,7);
     if(m){p.lineTo(20,d*.45);p.lineTo(sx+12,d-9);p.lineTo(sx+32,d+12);p.lineTo(sx+55,d+83);p.lineTo(sx+101,d+161)}
     else{p.bezierCurveTo(6,d*.4,14+sx,d*.52,12+sx,d);p.quadraticCurveTo(sx+30,d+83,sx+104,d+154)}
     line(c,p,'#c3b5f47e',1.44);c.setLineDash([13,20,4,23]);c.lineDashOffset=-t*29;line(c,p,'#ffffff',1.54);c.setLineDash([]);
   });
 })
}
window.Cosmos={heavens,skyway,guardian,dust,vestments};
})();
