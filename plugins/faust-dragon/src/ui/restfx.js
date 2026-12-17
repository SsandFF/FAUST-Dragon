// The first six lunar pastimes. Coordinates belong to the locked 1024 x 1536 cels.
// Plates are unique to each source canvas. Nothing is written back to the image.
(() => {
'use strict';
const {pi,tau,sin,cos,clamp,step,S,ink,line,disk,arc,grad,local,opacity,metal,make,star,glow,rand}=Cel;
const white='#fffaff',periwinkle='#a9b6ff',lilac='#d0b9ff';
const cut=s=>new Path2D(s);
const cache=new WeakMap();
function plate(img,key,build){
  let bank=cache.get(img);
  if(!bank){bank=Object.create(null);cache.set(img,bank)}
  if(!bank[key])bank[key]=build();
  return bank[key];
}
function inPath(c,p,draw){
  c.save();c.clip(p);draw(c);c.restore();
}
function bake(w,h,draw){
  const surface=make(w,h),g=surface.getContext('2d');
  g.lineJoin=g.lineCap='round';draw(g);return surface;
}
// A tightly packed articulated cel, with subpixel edge coverage rasterized once.
function part(img,x,y,w,h,p){
  const cel=bake(w,h,g=>{
    g.translate(-x,-y);inPath(g,p,g=>g.drawImage(img,0,0));
  });
  return (c,jx=0,jy=0,r=0,dx=0,dy=0)=>{
    c.save();c.translate(jx+dx,jy+dy);c.rotate(r);c.drawImage(cel,x-jx,y-jy);c.restore()
  };
}
function pulse(p,a,b,d,e){return step(p,a,b)*(1-step(p,d,e))}
function around(x,y,cx,cy,a){
 const dx=x-cx,dy=y-cy;
 return [cx+dx*cos(a)-dy*sin(a),cy+dy*cos(a)+dx*sin(a)]
}
function field(c,x,y,r,fill){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  for(const [index,col] of fill.entries())g.addColorStop(index/(fill.length-1),col);
  return g;
}

// Low. The closed fist stays on the eyelid; the cuff and elbow move together.
// The soft fill behind the arm contains the occluded end of the tail.
const rub=cut('M317 460 Q332 440 336 419 L340 418 L340 408 L352 411 Q373 379 390 375 Q420 365 427 369 Q439 373 437 391 L437 392 Q446 396 440 405 Q424 413 413 423 Q399 435 384 434 L397 439 L394 447 L383 450 Q386 449 382 454 Q374 465 376 487 L374 491 C401 529 371 557 339 584 Q307 606 295 601 Q273 596 271 559 L276 522 Q274 472 319 460Z');
function doze(c,img,t,a){
 const rig=plate(img,'doze',()=>{
  const hand=part(img,266,365,182,243,rub);
  const bed=bake(200,264,g=>{
    g.translate(-261,-357);g.lineWidth=5;
    const fill=grad(g,339,398,415,442,['#cbc3f4','#eee7ff','#d8cdf8']);
    g.lineJoin='round';ink(g,rub,fill,fill,2);
    inPath(g,rub,q=>{
     ink(q,'M373 328 L476 368 L466 427 L433 408 Q397 425 357 390Z','#ffeee7');
     ink(q,'M398 407 Q438 376 459 371 Q446 385 436 391 Q419 398 398 407Z','#522a30');
     ink(q,'M357 424 Q394 391 449 413 Q422 382 390 406 Z','#a895d3');
     ink(q,'M308 586 Q317 533 418 486 L422 583 L376 586Z','#cabbe6');
     ink(q,'M262 527 Q328 443 361 419 Q311 469 312 532Z',white);
    });
  });
  return {hand,bed}
 });
 const cycle=Math.floor(t/11.7),u=t-cycle*11.7;
 const beat=pulse(u,1.8,2.16,2.28,2.64)+.8*pulse(u,2.55,2.86,2.97,3.42)+
     (rand(cycle+4)>.54?.57*pulse(u,7.84,8.16,8.36,8.77):0);
 c.drawImage(img,0,0);
 c.drawImage(rig.bed,261,357);
 rig.hand(c,304,551,a*(.046*beat+.004*sin(t*1.35)),0,-a*beat*6);
}

// Medium. A star touches the moving index before being nudged away.
const finger=cut('M235 341 Q243 359 233 367 Q226 377 211 374 L195 364 Q182 362 177 357 Q169 358 161 352 Q154 346 157 338 Q155 332 161 325 Q163 319 164 314 Q161 308 174 306 Q139 282 137 272 L137 266 Q139 263 146 268 Q173 289 202 303 Q218 312 226 326Z');
const spark=cut('M0 -36Q3 -14 9 -9Q15 -4 31 0Q13 2 8 9Q4 14 0 33Q-4 14 -9 9Q-15 3 -31 0Q-13 -4 -8 -9Q-3 -17 0 -36Z');
function crystal(c,x,y,angle,s,b,fx){
 if(fx)glow(c,x,y,89*s,'#a395ff',.54+.15*b);
 local(c,x,y,angle,s,s,q=>{
   ink(q,spark,grad(q,-15,-25,19,15,['#fffaff','#c3c4ff','#9b80f6','#e5d8ff']),white,2);
   ink(q,'M0 -29L-3 3L13 0L0 8L-21 0L-6 -4Z','#fffdfbde');
   star(q,0,0,18,white,.96);
   if(b>.01)opacity(q,b,p=>{arc(p,40,-.67,.67,white,2);arc(p,40,pi-.67,pi+.67,white,2)});
 });
}
function sirius(c,img,t,b,fx,a,cheap){
 const rig=plate(img,'sirius',()=>{
   const hand=part(img,131,259,121,128,finger);
   const body=bake(1024,1536,g=>{
     g.drawImage(img,0,0);
     g.globalCompositeOperation='destination-out';ink(g,finger,white,white,4);g.globalCompositeOperation='source-over';
     ink(g,'M198 359Q215 347 235 336L242 362Q238 381 211 378Z',white,'#b7a5d4',1.2);
   });
   return {body,hand}
 });
 const round=Math.floor(t/6.5),u=t-round*6.5;
 const tap=pulse(u,.47,1.1,1.21,1.49);
 const fling=pulse(u,1.21,1.6,1.66,2.57);
 const r=a*(-.101*tap+.096*fling+.014*sin(t*2.6));
 c.drawImage(rig.body,0,0);rig.hand(c,219,355,r);
 const [tx,ty]=around(138,267,219,355,r);
 const h=pulse(u,1.21,2.31,3.03,6.39),drift=pulse(u,1.31,2.46,4.54,6.41);
 const travel=100+64*rand(13+round),free=1-pulse(u,.18,1.12,1.31,2.01);
 const x=tx-18-(31+7*sin(t*1.13))*free-h*travel;
 const y=ty-19-(30+8*cos(t*1.4))*free-drift*(67+31*sin(u*2.07));
 const size=(.86+.087*sin(t*2.53)+.19*fling)*step(a,.09,.88);
 if(size>.001)opacity(c,step(a,0,.59),q=>{
  crystal(q,x,y,pi*.25+.48*free*sin(t*.52)+h*1.3,size,b,fx);
  if(!cheap&&fx){
   const v=step(u,1.31,2.89);
   for(let i=1;i<5;i++){
     let k=i*.154;
     const f=Math.max(0,1-Math.abs(v-k)*2.5)*sin(pi*v);
     star(q,x+(tx-x)*k,y+(ty-y)*k-16*sin(pi*k),6+f*13,white,f,1.9*k+t*.29)
   }
  }
 });
}

// High. The hand, spoon and cuff form one rigid assembly. A separate
// suspended sleeve moves more slowly underneath it. The lips are at 509,381.
const spoon=cut('M385 604 Q399 570 403 547 Q383 521 397 524 Q403 515 415 521 L392 481 Q391 477 400 460 Q374 471 381 456 Q387 450 406 449 L410 441 L430 435 L452 438 L451 441 L477 435 Q480 421 497 415 Q517 407 511 425 Q500 443 478 440 L453 448 L433 451 Q457 450 458 462 L454 464 Q460 472 454 472 Q459 485 451 490 Q456 513 456 521 Q473 525 476 541 L458 561 L459 561 Q449 591 441 621 Q410 634 385 604Z');
const cutleryBed=cut('M370 461 Q392 442 426 435 L439 432 Q451 436 458 433 L472 422 Q494 401 514 414 L521 439 Q508 451 475 452 L444 461 L391 476Z');
const laceFrill=cut('M475 414 Q481 418 488 417 Q493 415 500 421 Q504 416 509 421 Q518 416 527 428 Q532 428 538 424 L542 441 Q514 448 490 444 Q481 441 475 426Z');
function cakeArm(img){
 const bite=part(img,372,407,151,228,spoon);
 const base=bake(247,262,q=>{
   q.translate(-284,-398);
   const cape=grad(q,410,438,463,543,['#eee5fc','#fffafa','#f7eff8','#fdf9fc']);
   ink(q,spoon,cape,cape,2.4);
   // Collar, hair and scalloped lace run across the obscured spoon.
   inPath(q,cutleryBed,g=>{
     ink(g,cutleryBed,cape);
     ink(g,'M443 390 Q485 410 537 411 L551 455 L482 458Z',grad(g,465,402,517,428,['#ebb1a4','#ffdfd7','#ebc2b6']));
     ink(g,laceFrill,grad(g,476,438,529,416,['#b8a4cf','#f0e8fb','#c4aed8','#f8f0fa','#e0d4eb','#fffaf9']),'#bfaad3',1.54);
     ink(g,'M471 431 Q478 450 540 444 L532 467 L466 481Z',grad(g,469,449,517,474,['#e9d9ed','#fcf8fd','#d1bfdd']));
     line(g,'M478 422 Q480 441 498 443 M494 424 Q498 439 504 442 M515 422 Q511 435 506 440','#e9dbf9',3);
     ink(g,'M452 412 L473 413 Q474 433 496 445 L456 442Z','#e3d8f4');
     line(g,'M473 417 Q477 438 496 443','#b9a1d0',1.5);
   });
   inPath(q,cut('M415 435 Q440 427 425 400 Q450 392 479 427 L479 492 L420 499Z'),g=>{
     ink(g,'M398 388 Q446 433 450 490 Q493 466 462 421 L440 391Z',grad(g,435,450,472,438,['#d0bce4','#fffaff','#d8cff6','#e9e0fd']),'#c2b8df',1.39);
     line(g,'M414 394 Q470 445 458 477','#f9f3ff',3);
   });
   line(q,'M401 509 Q424 497 448 505 Q472 515 495 499','#ded1e9',3.8);
   line(q,'M398 508 Q420 496 448 504 Q469 515 493 498','#baa8d7',1.45);
   line(q,'M391 568 Q431 606 478 554','#ddccf8',5);
   line(q,'M394 576 Q432 619 483 558','#bba8cf',1.4);
 });
 return {bite,base};
}
function liftSleeve(c,dx,dy){
 const left=385+dx,top=603+dy,right=441+dx,end=619+dy;
 const silk=new Path2D();
 silk.moveTo(346,610);silk.quadraticCurveTo(358,602,left+4,top-5);
 silk.quadraticCurveTo(left+23,top-10,right-4,end-8);
 silk.quadraticCurveTo(452,618,455,645);silk.lineTo(435,679);silk.lineTo(363,654);silk.closePath();
 const blend=grad(c,395,top-10,395,649,['#d4c5db','#f7f0fa','#f8f3f9','#f9f3f8','#f7f1f9','#f7f1f900']);
 ink(c,silk,blend);
 const folds=new Path2D();folds.moveTo(left+8,top);folds.quadraticCurveTo(left+1,619,371,632);
 folds.moveTo(left+22,top+7);folds.quadraticCurveTo(401,638,391,655);
 folds.moveTo(right-7,end-5);folds.quadraticCurveTo(453,630,446,656);
 line(c,folds,grad(c,397,top,397,655,['#d8cde1','#e4d1ed82','#e4deeb00']),3.1);
 const seam=new Path2D();seam.moveTo(347,610);seam.quadraticCurveTo(358,602,left+4,top-5);seam.moveTo(right-5,end-6);
 seam.quadraticCurveTo(452,618,455,645);
 line(c,seam,'#b7a9c8',1.7);
}
function parfait(c,img,t,a,fx){
 const rig=plate(img,'cake',()=>cakeArm(img));
 const cycle=Math.floor(t/10.74),u=t-cycle*10.74;
 const pause=.61*rand(24+cycle);
 const take=a*pulse(u,1.55+pause,3.05+pause,3.89+pause,5.63+pause);
 const hold=a*pulse(u,3.18+pause,3.47+pause,3.54+pause,4.16+pause);
 const bring=a*pulse(u,.68+pause,1.69+pause,4.36+pause,6.85+pause);
 const dx=1.9*take+2*(bring-take),dy=-31.9*take-3.15*bring-1.4*hold;
 const theta=-.018*take-.014*hold+.045*(bring-take);
 c.drawImage(img,0,0);c.drawImage(rig.base,284,398);
 liftSleeve(c,dx,dy);
 rig.bite(c,436,538,theta,dx,dy);
 if(fx){
   const [x,y]=around(503,421,436,538,theta);
   star(c,x+dx,y+dy,7.2,white,.35+.53*bring,theta-.4)
 }
}

// XHigh. She traces the seven lights of the Dipper. The beam grows from
// the glove to the moving stroke end, then withdraws before the next trace.
const glove=cut('M299 197 Q316 196 330 245 Q338 236 343 247 Q354 257 355 264 Q351 244 366 242 Q359 277 361 294 Q358 309 349 322 L349 344 Q331 353 316 344 L317 326 Q305 295.1 302 281 Q309 257 316 253 Q312 219 299 197Z');
const ursus=[[241,151],[167,125],[100,145],[34,190],[-58,204],[-89,119],[2,99],[34,190]];
function orrery(c,img,t,b,fx,a,cheap){
 const rig=plate(img,'orris',()=>{
   const hand=part(img,290,186,86,170,glove);
   const body=bake(1024,1536,g=>{
     g.drawImage(img,0,0);g.globalCompositeOperation='destination-out';ink(g,glove,white,white,3);g.globalCompositeOperation='source-over';
     // The fine lock behind the glove and the soft cuff stay fixed.
     ink(g,'M296 277 Q340 253 368 239 C360 281 361 305 343 348 L311 340 L313 320Z',grad(g,297,313,368,335,['#dfd4fa','#fbf6ff','#d7cbed']));
     ink(g,'M304 276 Q326 260 359 239 Q317 275 309 286Z','#fcf7fe');
     line(g,'M376 246 Q376 294 342 319 M366 262 Q374 301 337 331','#eadffd',3);
     ink(g,'M317 339 Q331 349 349 339 L349 346 Q333 353 317 346Z',white,'#c8b8e8',1.3);
   });return {body,hand};
 });
 const u=t%12.22, draw=a*step(u,.60,8.09),fade=a*(1-step(u,10.18,12.17)),r=draw*7;
 const i=Math.min(6,Math.floor(r)),j=S(r-i),x=ursus[i][0]*(1-j)+ursus[i+1][0]*j,y=ursus[i][1]*(1-j)+ursus[i+1][1]*j;
 const k=fade*step(u,.13,.7)*(1-step(u,8.59,9.64));
 const angle=(.00044*(x-173)+.00047*(y-160)+.021*sin(2.71*t))*k;
 const [tx,ty]=around(300,199,331,342,angle);
 c.drawImage(rig.body,0,0);rig.hand(c,331,342,angle);
 opacity(c,fade,g=>{
   const trail=new Path2D();
   for(let m=0;m<=i;m++)trail.lineTo(...ursus[m]);
   trail.lineTo(x,y);
   line(g,trail,'#7674b3aa',5.6);line(g,trail,'#eeebff',3.3);
   if(k>0)opacity(g,k,q=>{
     const ray=grad(q,tx,ty,x,y,['#fcf7ff','#e2d1fb81','#e2ceffb9','#fffaff']);
     q.beginPath();q.moveTo(tx,ty);q.quadraticCurveTo((tx+x)*.52,(ty+y)*.5-7*sin(2*t),x,y);
     q.lineWidth=2.21;q.strokeStyle=ray;q.stroke();
     star(q,tx,ty,14,lilac,.94);star(q,tx,ty,10,white)
   });
   for(let m=0;m<7;m++){
     const [sx,sy]=ursus[m],r=9+.6*sin(t*2.51+m*.615)+(m===0||m===3?5:1);
     const dim=m>i?.33:.92;
     if(!cheap&&fx)glow(g,sx,sy,34+6*b,periwinkle,.33*dim);
     star(g,sx,sy,r*1.72,periwinkle,dim,.27);
     star(g,sx,sy,r*1.28,white,dim,.26)
   }
   if(k>0){if(fx)glow(g,x,y,44+9*b,'#9689ff',.64*k);star(g,x,y,23,white,k,.53*t)}
 })
}

// Max. The supplied violin cel has deliberately painted violet backlight
// nearly as opaque as the figure. Preserve the original but isolate its
// contour in the renderer, reserving ambient radiance for Persistent.
function violinSilhouette(){
 const edge=cut('M540 103 C500 51 572 -6 621 14 Q644 26 633 46 C628 4 532 16 576 101 Q602 101 627 117 Q638 51 685 75 Q698 82 697 96 Q664 70 661 108 L675 126 Q704 158 684 190 Q711 214 684 237 L685 254 Q696 266 695 288 L721 288 Q729 285 726 295 Q753 308 772 287 C796 283 827 259 856 289 L890 283 L927 275 Q913 267 929 264 Q937 260 935 273 L948 272 Q934 263 951 260 Q961 260 957 273 L974 277 C958 248 1010 244 1009 273 Q1010 287 990 297 Q992 316 978 309 L978 297 L965 299 Q972 309 965 311 Q947 314 953 301 L934 295 L910 301 L905 327 Q891 366 889 381 Q906 398 886 406 L859 461 C915 486 934 417 1025 469 Q1103 508 1074 577 C1129 638 1124 752 1036 742 C1088 739 1113 688 1049 622 Q1072 678 1031 695 C1070 665 1055 605 974 587 Q940 577 905 593 C859 609 827 610 791 588 Q888 655 845 709 C950 685 1031 748 1068 838 Q1127 1023 959 1088 C1052 1028 1075 804 882 784 Q917 817 964 942 C1018 1023 956 1011 937 1052 C958 1100 1051 1170 1048 1241 Q1045 1263 979 1290 C1005 1343 1027 1347 977 1376 Q1039 1439 900 1451 Q921 1484 817 1492 Q818 1527 744 1536 L707 1534 Q694 1555 633 1546 Q646 1570 583 1572 C576 1607 608 1647 562 1677 Q546 1681 530 1651 C492 1669 482 1617 497 1573 Q437 1568 440 1556 Q477 1537 429 1539 C368 1531 345 1575 253 1520 Q129 1501 166 1466 Q94 1468 46 1398 L74 1363 C39 1344 44 1320 98 1271 Q-7 1202 133 1118 C26 1152 -10 1049 21 983 Q27 962 33 949 C-6 872 103 858 116 772 C-34 735 31 622 109 592 C41 507 156 469 264 442 C286 435 357 423 371 363 L363 354 C334 371 323 396 330 415 C290 368 380 323 381 315 L332 331 L319 344 C312 334 312 309 322 292 C324 288 328 287 331 283 C292 285 364 259 405 235 L385 192 Q418 169 461 176 Q454 140 482 114 C494 78 444 68 437 91 C447 44 512 54 522 105Z');
 // Hair cavities, gaps between violin and arm, and the negative space above the train.
 const holes=cut('M132 1116 C40 1108 70 1007 113 965 Q190 959 184 956 Q179 981 201 995 Q137 1043 154 1097Z M28 939 C11 894 59 876 119 805 Q135 878 28 939Z M282 824 C276 873 283 882 309 897 Q338 871 332 849 Q332 810 345 797Z');
 const path=new Path2D(),mx=new DOMMatrix().scale(1/1.1);
 path.addPath(edge,mx);path.addPath(holes,mx);
 // Additional strands lie outside the dress silhouette.
 const strands=cut('M391 218 C345 270 330 287 288 312 C259 329 192 339 173 389 L191 386 L204 404 Q215 345 309 310 L313 310 L310 292 Q374 224 397 240Z M276 401 C256 379 257 342 327 299 L395 239 L421 247 L390 369 L253 415Z M267 391 Q211 419 159 433 L185 448 L297 427 Q302 399 328 342Z');
 const fly=new Path2D();fly.addPath(strands,new DOMMatrix());
 const air=cut('M775 303 Q788 312 784 340 Q768 344 773 360 Q754 389 747 399 L724 395 Q719 371 682 354 Q760 353 775 303Z M787 459 Q828 460 849 440 C883 427 926 429 943 478 Q953 490 948 510 Q901 490 851 490 Q823 489 785 466Z M310 258 Q326 252 340 256 L380 227 Q346 268 310 298 Q306 280 310 258Z M805 403 C840 418 875 388 925 416 C889 395 845 400 805 403Z');
 return {path,fly,air};
}
const handM=cut('M455 446 Q464 449 485 433 L502 420 Q506 412 519 411 L533 405 Q536 403 540 408 L553 421 Q560 423 555 429 L550 431 L534 419 L527 421 L538 423 L544 441 Q545 447 541 451 L539 454 L538 460 L533 460 L531 467 Q523 468 523 456 L517 451 L505 449 L482 464 L461 470Z');
const cuffM=cut('M377 470 Q400 467 437 450 L447 437 L455 440 L462 441 L463 446 L451 449 L458 470 L466 468 L466 476 L463 481 L450 480 L445 478 Q420 482 393 513 Q381 513 374 506 Q365 488 377 470Z');
const puffM=cut('M274 508 Q285 467 300 456 C337 433 367 434 390 465 L381 479 Q416 517 389 549 Q365 574 306 560 Q278 545 274 508Z');
const joinM=cut('M353 497 Q353 473 385 465 Q396 466 395 485 Q387 510 369 518 Q351 526 353 497Z');
const shoulder=cut('M315 502 Q336 444 423 391 Q442 410 454 455 Q432 482 361 538Z');
const sleeveCap=cut('M354 499 Q376 508 410 442 Q394 487 354 499Z M345 492 C357 450 390 433 405 427 Q370 445 345 492Z');
const frill=cut('M294 367 Q354 325 437 340 L452 398 Q440 406 424 415 Q403 423 396 427 Q379 437 359 436 Q343 431 330 430 Q327 431 308 441 Q295 439 285 436Z');
function score(img){
 const {path,fly,air}=violinSilhouette();
 const body=bake(1024,1536,g=>{
  g.save();g.clip(path,'evenodd');g.drawImage(img,0,0);g.restore();
  inPath(g,fly,c=>c.drawImage(img,0,0));
  // Join both hair locks along their actual tangent. The ribbons remain free.
  inPath(g,cut('M268 385 Q302 376 352 318 L368 362 L253 412Z'),q=>q.drawImage(img,0,0));
  g.globalCompositeOperation='destination-out';ink(g,air,white);g.globalCompositeOperation='source-over';
  // A lock of hair continues behind the elbow. A new fold meets the
  // exposed shoulder and flows all the way to the satin waistband.
  const under=cut('M263 449 C332 415 367 438 417 410 C421 478 455 505 457 543 C404 581 323 616 234 570 C248 527 233 477 263 449Z');
  const hairPatch=bake(259,204,q=>{
   q.translate(-224,-405);
   q.drawImage(img,189,571,190,113,224,405,259,204);
   ink(q,under,grad(q,262,455,427,529,['#ebdcff24','#d6c4f32d','#c2aadb75','#a894c2aa']));
   ink(q,'M255 574 Q378 543 395 424 L437 417 C411 522 336 580 255 574Z',grad(q,286,502,361,570,['#f4edff33','#ecdff658','#9c83b648']));
   // Soft edge to the synthetic lock. It is opaque over the entirely hidden
   // original sleeve, then blends into the hair at the free ends.
   q.globalCompositeOperation='destination-in';
   q.save();q.translate(353,505);q.scale(1,.78);
   const blend=q.createRadialGradient(0,0,89,0,0,119);
   blend.addColorStop(0,white);blend.addColorStop(1,'#ffffff00');
   q.fillStyle=blend;q.fillRect(-220,-211,452,412);q.restore();
  });
  g.drawImage(hairPatch,224,405);
  const bodice=cut('M405 408 Q453 397 486 407 L502 410 L530 401 L557 414 Q586 462 552 504 C516 495 484 513 450 495 Q438 458 405 408Z');
  inPath(g,bodice,q=>{
   const satin=grad(q,436,475,582,416,['#aa90bd','#dfcce6','#e6d4ec','#f6eeee','#eadcf2','#d0bad8','#e9def1']);
   ink(q,bodice,satin);
   ink(q,'M407 395 Q432 449 487 505 L469 505 Q442 488 407 395Z',grad(q,422,462,470,428,['#c0a6cf','#f2e1f6','#d7c2e2']));
   ink(q,'M460 392 Q459 445 516 498 Q491 449 460 392Z',grad(q,477,473,508,454,['#c2a5d1','#fff9ff','#c3b0db00']));
   ink(q,'M565 403 Q568 437 530 501 Q565 455 578 420Z',grad(q,549,439,566,453,['#e4d3f400','#faf1fb','#dcc7ed']));
   ink(q,'M528 398 C526 432 510 466 522 500 Q518 459 550 418Z',grad(q,506,427,540,439,['#c7b1db','#fdf3fc85','#d6c1e100']));
   line(q,'M478 447 Q497 482 513 501 M565 427 Q556 466 531 502','#f8eafc94',2);
  });
  // Genuine ruffle and the unmodified blue pendant, left above this plate.
  inPath(g,cut('M402 383 L498 367 L526 368 L555 391 L583 404 L567 427 L556 417 L548 407 L544 402 L533 401 L521 406 L504 410 L487 427 L464 420 L418 430Z'),q=>q.drawImage(img,0,0));
 });
 const puff=bake(152,160,q=>{
   q.translate(-262,-424);
   inPath(q,puffM,g=>g.drawImage(img,0,0));
   inPath(q,puffM,g=>{
     ink(g,joinM,field(g,373,492,31,['#f8eafa','#eedff3','#ead9f2','#eddff100']));
     line(g,'M369 504 Q347 534 316 534 M373 481 Q350 496 333 494','#fff5ff7f',3.2);
     line(g,'M354 500 Q362 498 369 488','#daccdfbf',2);
   });
 });
 const ruffle=part(img,266,313,198,135,frill);
 return {body,puff,ruffle,glove:part(img,448,400,118,80,handM),lace:part(img,355,426,122,96,cuffM)};
}

// Projected two-bone constraint. Elbow stays on the left branch throughout
// the phrase. The bow travels along the hair, never off the bridge.
const frogX=542,frogY=435,contactX=678,contactY=286;
const bowAngle=Math.atan2(contactY-frogY,contactX-frogX)-
   Math.asin(13/Math.hypot(contactX-frogX,contactY-frogY));
const upperLen=Math.hypot(52,116),lowerLen=Math.hypot(76,34);
function bowPose(t,a){
 const u=t+.18*sin(t*.91)+.06*sin(t*2.11);
 const dist=a*(29.6*sin(2.77*u)+6.7*sin(5.54*u))*(.93+.07*cos(.53*t));
 const dx=dist*cos(bowAngle),dy=dist*sin(bowAngle),roll=-.0059*dist;
 const [wx,wy]=around(453,457,frogX,frogY,roll);
 const x=wx+dx-429,y=wy+dy-375,d=Math.hypot(x,y);
 const v=(d*d+upperLen*upperLen-lowerLen*lowerLen)/(2*d),h=Math.sqrt(Math.max(0,upperLen*upperLen-v*v));
 const ex=(v*x-h*y)/d,ey=(v*y+h*x)/d;
 return {dx,dy,roll,x:wx+dx,y:wy+dy,top:Math.atan2(ey,ex)-Math.atan2(116,-52),base:Math.atan2(y-ey,x-ex)-Math.atan2(-34,76)};
}
const bowWood=cut('M-57 -4 Q172 14 428 -20 Q441 -18 448 -2 L451 16 L430 16 L424 -5 Q167 13 -57 2Z');
const bowFrog=cut('M-52 -1 L5 -1 L14 7 Q-13 5 -7 18 L-46 18 L-42 9Z');
function bow(c,t,b,fx,a){
 const art=step(a,.01,.83);
 if(!art)return;
 opacity(c,art,c=>{
   c.beginPath();c.rect(-68,-28,535*art,54);c.clip();
   ink(c,'M-4 9L438 9L438 17L-5 17Z',grad(c,0,9,0,17,['#b7a4ce','#fff9e9','#faf6ff','#dfcbe1']),'#87719b',1.17);
   ink(c,bowWood,grad(c,0,-8,0,8,['#78628c','#c2b0df','#a189b4','#806994']),'#685777',1.75);
   line(c,'M-43 -2 Q166 12 428 -16L444 0L448 12 M-4 12L430 12','#fff8ff',1.5);
   ink(c,bowFrog,grad(c,0,-4,0,20,metal),'#88759c',1.84);
   ink(c,'M-61 -5L-48 -5L-49 4L-61 4Z M-5 -2L31 -1L31 6L-5 5Z',grad(c,0,-5,0,6,metal),'#776497',1.31);
   disk(c,-27,8,5,'#8072ac',white,1.25);disk(c,-27,8,2,lilac);
   line(c,'M-2 1L25 1 M436 -4L440 11 M32 1L91 2','#f9eaff',2);
   if(fx){
     const k=(.5+.5*cos(t*1.24)),x=97+271*k;
     star(c,x,-6*k,6+5*b,white,.73);
     if(art<1)star(c,-73+535*art,0,28,white,sin(pi*art),.34);
   }
 });
}
function nocturne(c,img,t,b,fx,a){
 const rig=plate(img,'nocturne',()=>score(img)),p=bowPose(t,a);
 c.drawImage(rig.body,0,0);
 local(c,429,375,p.top,1,1,q=>{
   q.translate(-429,-375);
   ink(q,shoulder,grad(q,342,436,412,493,['#c3acd6','#f4eafd','#e9dbf1','#c4aed4']),'#9983b7',1.23);
   ink(q,sleeveCap,grad(q,355,438,396,473,['#f6edff00','#fff6ff','#dec6e3a6']));
   line(q,'M383 450 Q407 438 417 409 M372 491 Q407 458 419 431','#fef9ff8a',2);
 });
 rig.ruffle(c);
 local(c,429,375,p.top,1,1,q=>q.drawImage(rig.puff,262-429,424-375));
 rig.lace(c,453,457,p.base,p.x-453,p.y-457);
 local(c,frogX+p.dx,frogY+p.dy,bowAngle,1,1,q=>bow(q,t,b,fx,a));
 rig.glove(c,frogX,frogY,p.roll,p.dx,p.dy);
 if(fx&&a>.97)star(c,contactX,contactY,7.2+2*b,white,.21+.38*sin(3.7*t)**2,.5*t)
}

// Ultra. The outer leaf follows the binding. The book cover and the hands
// occlude the near edge, as seen from the side opposite the reader.
const pageWindow=cut('M338 440 L393 445 Q438 453 456 489 Q471 455 541 453 L583 453 L570 352 L330 352Z');
function folio(c,img,t,a,fx){
 c.drawImage(img,0,0);
 const i=Math.floor(t/11.43),u=t-11.43*i-1.23*rand(302+i);
 const k=step(u,2.02,4.36),h=a*pulse(u,2.02,2.43,3.86,4.36);
 if(h<.001)return;
 inPath(c,pageWindow,q=>{
  const theta=pi*k,v=cos(theta),s=sin(theta),tipX=456-67*v+4*s,tipY=446+7*k-34*s*a;
  // The reader looks at the face of the page while we see it edge-on.
  // The two projected side edges converge when the paper passes vertical.
  const h1=456-v*18-s*6,h2=tipX+9*v-4*s,h3=tipX-v*4;
  const first=466-11*s,second=tipY+11,flank=v*11;
  const p=new Path2D();
  p.moveTo(456,491);
  p.bezierCurveTo(h1,first,h2,second,tipX,tipY);
  p.lineTo(tipX+flank,tipY+38);
  p.bezierCurveTo(h3+flank,tipY+41,h1+flank,492,456,499);
  p.closePath();
  opacity(q,h,r=>{
    ink(r,p,grad(r,tipX,tipY,458,489,['#fff8f1','#fcf2e3','#f5e3cd','#e3c4a9']),'#bfa594',1.18);
    const lip=new Path2D();lip.moveTo(456,491);lip.bezierCurveTo(h1,first,h2,second,tipX,tipY);
    line(r,lip,'#fff9eb',1.25);
    if(fx)star(r,tipX+5,tipY,8,white,.5*sin(theta));
  })
 });
}

const handlers=[
 (c,img,t,b,fx,a)=>doze(c,img,t,a),
 sirius,
 (c,img,t,b,fx,a)=>parfait(c,img,t,a,fx),
 orrery,
 nocturne,
 (c,img,t,b,fx,a)=>folio(c,img,t,a,fx)
];
function draw(c,img,n,t,b,fx,a=1,cheap=false){
 const render=handlers[n];
 if(!render)return c.drawImage(img,0,0);
 c.save();c.lineJoin=c.lineCap='round';
 render(c,img,t,clamp(b||0),!!fx,clamp(a),cheap);
 c.restore();
}
window.RestFX={draw};
})();
