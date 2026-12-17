(()=>{
'use strict';
const $=id=>document.getElementById(id),art=$('art'),m=new Dragon.Muse(art),tiers=['Low','Medium','High','XHigh','Max','Ultra','Persistent'];
const glyph=['I','II','III','IV','V','VI','VII'];
let n=6,j=0,act=0,cycle=0,paused=false,fx=true,seq=0;
const src=k=>window.DragonAssets?.[k]||'../art/'+k+'.png';
const active=()=>m.active(!paused&&!document.hidden);
function size(){m.options({width:art.clientWidth||650,quality:'high',fx});if(paused)m.frame(performance.now()+20)}
function pick(el,k){
 [...el.children].forEach((e,i)=>{e.classList.toggle('sel',i===k);e.setAttribute('aria-pressed',String(i===k))})
}
function pause(on){
 paused=on;$('play').textContent=paused?'继续':'暂停';active()
}
function stop(){
 clearTimeout(cycle);cycle=0;$('cycle').textContent='▷　连续演示'
}
function choose(id,fn){
 [...$(id).children].forEach((e,i)=>e.onclick=()=>{stop();fn(i);update()})
}
for(const [i,key] of Dragon.stages.entries()){
 const tick=document.createElement('button');tick.textContent=['低','中','高','极高','Max','Ultra','持续'][i];$('ticks').append(tick);
 const b=document.createElement('button'),box=document.createElement('span'),img=new Image(),tag=document.createElement('b');
 const [, ,a,d]=Dragon.shape[key],h=49/(.5*(a[1]+d[1]))*1024;
 const f=Math.min(239,h);
 img.style.setProperty('--z',f+'px');
 img.style.setProperty('--x','calc(50% + '+((512-.5*(a[0]+d[0]))*f/1024)+'px)');
 img.style.setProperty('--y',(51-.5*(a[1]+d[1])*f/1024)+'px');
 img.alt='';box.append(img);tag.textContent=tiers[i];b.append(box,tag);b.title=Reverie.levelNames[i];$('rail').append(b)
}
function pictures(){
 [...$('rail').children].forEach((b,i)=>{
   const key=Dragon.stages[i];b.querySelector('img').src=src(j?Dragon.clockDress[key]:Dragon.files[key])
 })
}
async function update(){
 const k=Dragon.stages[n],b=$('fast').checked,i=++seq;
 if(paused)pause(false);
 $('key').textContent=tiers[n];$('serial').textContent=glyph[n];
 $('age').textContent=Reverie.ages[n]+' 岁';$('slider').value=n;
 $('slider').style.setProperty('--pct',n*100/6+'%');
 $('rank').textContent=Reverie.levelNames[n];
 $('title').textContent=Reverie.identity[j]+' · '+(n===6&&b?(j?'万机永恒':'星辰永恒'):Cel.titles[j][n]);
 $('en').textContent=n===6&&b?Reverie.ultimate[j]:j?'Machina    /    Codex':'Astra    /    ChatGPT';
 $('description').textContent=(j?'灵巧与万机之龙神':'智慧与空想之龙神')+'　·　'+Cel.weapons[j][n];
 $('activity').textContent=act===0?'工作 · 神器展开':act===2?'待命 · 等待批准':Reverie.activity[j][n];
 pick($('ticks'),n);pick($('rail'),n);pick($('hero'),j);pick($('mode'),act);
 const timer=setTimeout(()=>{if(seq===i){$('load').textContent='正在载入…';$('load').hidden=false}},240);
 try{
  if(await m.change(k,b,!!j,j?'codex':'astra',false,act===1,act===2)&&seq===i){
    art.dataset.ready='yes';art.dataset.stage=k;art.dataset.family=String(j);art.dataset.mode=String(act);$('load').hidden=true
  }
 }catch{if(seq===i){$('load').hidden=false;$('load').textContent='图鉴资源缺失';stop()}}
 finally{clearTimeout(timer)}
}
choose('hero',i=>{j=i;pictures()});choose('mode',i=>act=i);
for(const id of ['ticks','rail'])choose(id,i=>n=i);
$('slider').oninput=e=>{n=+e.target.value;stop();update()};
$('fast').onchange=()=>{stop();update()};
$('fx').onclick=()=>{fx=!fx;$('fx').setAttribute('aria-pressed',String(fx));size()};
$('play').onclick=()=>{stop();pause(!paused)};
$('stageColor').onclick=e=>{e.target.textContent=art.parentNode.classList.toggle('light')?'深底':'浅底'};
$('cycle').onclick=()=>{
 if(cycle){stop();return}
 $('cycle').textContent='Ⅱ　停止演示';
 let step=0;
 async function roll(){
  const token=seq+1,phase=step%4;
  if(step&&step%28===0){j=1-j;pictures()}
  n=Math.floor(step/4)%7;act=phase===2?1:0;
  $('fast').checked=phase===1||phase===2;
  step++;
  await update();
  if(seq===token&&cycle)cycle=setTimeout(roll,[2650,1850,n===6?8350:5550,3510][phase])
 }
 cycle=-1;roll()
};
art.onpointermove=e=>m.target=2*e.offsetX/art.clientWidth-1;art.onpointerleave=()=>m.target=0;art.onclick=()=>m.press();
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||e.target.closest('input'))return;
 if(['ArrowLeft','ArrowRight'].includes(e.code)){stop();n=Math.min(6,Math.max(0,n+(e.code==='ArrowRight'?1:-1)));update();e.preventDefault()}
 if(e.code==='Space'&&!e.target.closest('button')){$('play').click();e.preventDefault()}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();active()});
// Only the display preset is configurable. Never dispatch a Codex command here.
const preset=new URLSearchParams(location.hash.slice(1));
if(preset.get('hero')==='machina')j=1;
const initial=tiers.findIndex(t=>t.toLowerCase()===preset.get('tier'));
if(initial!==-1)n=initial;
act=Math.max(0,['work','rest','wait'].indexOf(preset.get('mode')));
if(preset.has('fast'))$('fast').checked=preset.get('fast')==='on';
window.addEventListener('resize',size);size();pictures();
if(preset.get('tour')==='on')$('cycle').click();else update()
})();
