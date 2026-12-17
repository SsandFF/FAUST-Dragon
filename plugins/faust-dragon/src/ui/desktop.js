(()=>{
'use strict';
const {view,$,when}=View,{action,listen,cursor}=museHost;
const m=new Dragon.Muse($('art'));
let state,over=null,quotaKey='',form='',options='',loadId=0;
function quota(limit){
  const el=$('quota');
  const key=JSON.stringify(limit);if(key===quotaKey)return;
  quotaKey=key;el.replaceChildren();
  if(!limit.windows.length){el.textContent=limit.text;return}
  for(const w of limit.windows){
    const group=document.createElement('div'),text=document.createElement('small'),n=document.createElement('b'),meter=document.createElement('i');
    group.className='window';text.textContent=w.short+'余';
    if(!w.expired&&w.remaining<=10)group.classList.add('low');
    n.textContent=w.expired?'待刷新':w.pct;
    meter.style.setProperty('--rem',w.expired?'0%':w.remaining+'%');
    group.append(text,n,meter);el.append(group);
  }
}
function paint(data){
 const cfg={quality:data.quality,fps:data.fps,fx:data.fx,motion:data.motion,width:m.canvas.clientWidth,flip:data.flipped};
 const key=JSON.stringify(cfg);
 if(key!==options){options=key;m.options(cfg)}
 if(!data.gaze)m.target=0
}
function update(data){
  const sameTab=state&&state.status.sessionEpoch===data.status.sessionEpoch&&data.status.tabKnown;
  const immediate=!!state?.trial&&!data.trial;
  state=data;
  if(data.qa)window.__faustMuse=m;
  paint(data);m.active(!data.paused);
  const v=view(data);
  const next=JSON.stringify([v.key,v.speed,v.machine,v.variant,v.rest,v.wait]);
  // Keep the last trusted pose while a menu on the *same* tab is open.
  const pendingRead=!immediate&&!data.trial&&!v.live&&sameTab&&data.status.connected&&m.key;
  $('level').textContent=v.title;$('via').textContent=v.light;
  if(!pendingRead&&(immediate||next!==form)){
    form=next;const seq=++loadId;
    m.change(v.key,v.speed,v.machine,v.variant,immediate,v.rest,v.wait).catch(()=>{
      if(seq===loadId){form='';$('level').textContent='原画缺失'}
    })
  }
  $('bolt').hidden=!v.speed;$('bolt').textContent=v.speedName;
  $('pill').setAttribute('aria-expanded',String(data.card));
  $('pill').classList.toggle('trial',!!data.trial);
  $('pill').classList.toggle('waiting',!!data.status.pending);
  $('pill').classList.toggle('two',v.limit.windows.length>1);
  $('pill').title=['点击打开控制面板 · 拖动角色可移动',v.light+' · '+v.title,data.trial?'预览不改变 Codex':v.speedText,
    v.live?('输入栏  '+(data.status.model||'模型未确认')+(data.status.nextTurn?'  ·  不代表执行中的参数':'')):'',
    ...v.limit.windows.map(w=>w.label+' '+(w.expired?'待刷新':w.pct)+'  重置 '+when(w.resetsAt*1000,true))].filter(Boolean).join('\n');
  quota(v.limit);
}
listen(update);museHost.active(on=>m.active(on));museHost.press(()=>{if(state?.press)m.press()});
window.addEventListener('resize',()=>{if(state)paint(state)});
setInterval(()=>{if(state&&!state.paused)quota(View.status(state.quota))},3000);
$('pill').onclick=()=>action('card');
window.oncontextmenu=e=>{e.preventDefault();action('menu')};
function hit(x,y){
  if(x<0||y<0||!state||state.locked)return false;
  if(document.elementFromPoint(x,y)?.closest('#pill'))return true;
  if(!m.key)return false;
  const b=m.canvas.getBoundingClientRect();
  const u=((x-b.left)/b.width-.5)*764,v=(y-b.top)/b.height*764;
  if(v<0||v>719)return false;
  // Don't force a GPU readback just to drag. The air between wings stays transparent.
  return (u/95)**2+((v-189)/112)**2<=1||(u/166)**2+((v-425)/264)**2<=1||
   (u/74)**2+((v-605)/108)**2<=1||
   m.key!=='idle'&&m.d.rest<.6&&(u/(m.key==='low'?132:252))**2+((v-285)/92)**2<=1;
}
cursor((x,y)=>{
  m.target=x<0||!state?.gaze?0:(state.flipped?-1:1)*Math.min(1,Math.max(-1,x/innerWidth*2-1));
  const on=hit(x,y);if(on!==over){over=on;action('interactive',on)}
});
window.addEventListener('keydown',e=>{if(e.key==='Escape')action('card',false)});
})();
