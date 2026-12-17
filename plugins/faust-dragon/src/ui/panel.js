(()=>{
'use strict';
const {view,$,when,speedLabel}=View,{action,listen,query}=museHost;
const q=(s,el=document)=>el.querySelector(s),all=(s,el=document)=>[...el.querySelectorAll(s)];
const mk=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
const paths={
  orbit:'M12 2c12 6 6 12 0 20C5 16 0 9 12 2ZM3 7c-5 6 14 17 18 10C26 10 5 1 3 7Z',
  minus:'M5 12h14',square:'M5 5h14v14H5z',x:'M5 5l14 14m0-14L5 19',
  refresh:'M4 10a8 8 0 0 1 14-4l2 3m0-5v5h-5m5 5a8 8 0 0 1-14 4l-2-3m0 5v-5h5',
  home:'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z',
  ledger:'M6 3h13v17H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 15a2 2 0 0 1 2-2h13M8 7h7M8 11h4',
  link:'M9 3h6M10 3v7l-5 9a1.4 1.4 0 0 0 1 2h12a1.4 1.4 0 0 0 1-2l-5-9V3M8 14h8',
  companion:'M5 8h14a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3ZM9 13v2m6-2v2M12 8V4m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M5 7 3 4m16 3 2-3',
  resets:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM8 3v4m8-4v4m-13 3h18M8 15l3 3 5-5',
  updates:'M6 4a2 2 0 1 0 4 0 2 2 0 0 0-4 0Zm1 0H4m6 0h10M6 12a2 2 0 1 0 4 0 2 2 0 0 0-4 0Zm1 0H4m6 0h10M6 20a2 2 0 1 0 4 0 2 2 0 0 0-4 0Zm1 0H4m6 0h10',
  system:'M3 6h10m4 0h4M3 12h3m4 0h11M3 18h10m4 0h4M13 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 12a2 2 0 1 0 4 0 2 2 0 0 0-4 0m7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  book:'M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zM12 5v15',arrow:'M5 19 19 5M8 5h11v11'
};
const pages={home:['账户总览','查看当前会话和账户剩余额度。'],ledger:['用量账本','按采样时间查看额度变化。'],link:['模型联动','调节指定会话的推理强度和速度。'],companion:['陪伴配置','选择常驻外观，试穿各档形态。'],resets:['重置检测','查看下次额度重置时间。'],updates:['更新日志','本次版本变化。'],system:['系统设置','管理登录启动、显示和动画偏好。']};
let data,page='home',modelList=[],draft=null,base=null,hideTimer,animKey='',modelBusy=false,session=0;
const tableau=new Dragon.Muse($('glass'),false);
for(const [k,[title]] of Object.entries(pages)){
 const entry=mk('button',title);entry.dataset.tab=k;
 const icon=mk('span');icon.dataset.icon=k;entry.prepend(icon);$('nav').append(entry)
}
for(const e of all('[data-icon]')){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 svg.setAttribute('class','icon');svg.setAttribute('viewBox','0 0 24 24');path.setAttribute('d',paths[e.dataset.icon]);
 svg.append(path);e.append(svg)
}
function toast(text){
 clearTimeout(hideTimer);$('toast').hidden=false;$('toast').textContent=text;
 hideTimer=setTimeout(()=>$('toast').hidden=true,2900)
}
function tab(k){
 if(!Object.hasOwn(pages,k))return;
 page=k;
 for(const e of all('main>section'))e.hidden=e.id!==k;
 for(const e of all('nav button')){e.classList.toggle('current',e.dataset.tab===k);if(e.dataset.tab===k)e.setAttribute('aria-current','page');else e.removeAttribute('aria-current')}
 [$('heading').textContent,$('desc').textContent]=pages[k];
 $('saveBar').hidden=k!=='system';$('scroller').scrollTop=0;
 if(k==='system')readStartup();
 if(data)paint();
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tab)return tab(b.dataset.tab);
 const act=b.dataset.action;
 if(act==='close')action('card',false);else if(act)action(act)
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')action('card',false)});
$('refresh').onclick=()=>action('refresh');
function mini(head,value,sub){
 const box=mk('div');const label=mk('strong',value,String(value).length>=10?'model':'');label.title=value;
 box.append(mk('small',head),label);if(sub)box.append(mk('small',sub));return box
}
function remaining(w){return w.expired?'待刷新':w.pct}
function meter(w){
 const box=mk('div'),r=mk('div',null,'row'),track=mk('div',null,'meter'+(!w.expired&&w.remaining<10?' low':'')),amount=mk('i');
 amount.style.width=w.expired?'0%':w.remaining+'%';
 r.append(mk('span',w.label+'额度'),mk('span',null,'space'),mk('b',remaining(w)+(w.expired?'':' 剩余')));
 track.append(amount);box.append(r,track);
 if(w.resetsAt)box.append(mk('small',when(w.resetsAt*1000,true)+' 重置'));return box
}
function table(where,headers,rows){
 const t=mk('table'),head=t.createTHead().insertRow();
 for(const v of headers)head.append(mk('th',v));
 const body=t.createTBody();
 for(const row of rows){const r=body.insertRow();for(const v of row)r.insertCell().textContent=v}
 where.replaceChildren(t)
}
function facts(s){
 return [mini('输入栏模型',s.confirmed&&s.model||'未知'),mini('推理强度',s.confirmed&&Dragon.labels[s.effort]||'未知'),mini('加速状态',s.confirmed&&s.speed?speedLabel(s):'未知')]
}
function trend(){
 const e=$('trend'),a=data.ledger;
 if(!a.length){e.replaceChildren(mk('p','还没有有效的额度读数。'));return}
 const c=mk('canvas'),w=2*Math.max(200,e.clientWidth);
 c.width=w;c.height=236;e.replaceChildren(c);
 const g=c.getContext('2d');
 g.lineWidth=2;g.strokeStyle='#e9eaf1';g.fillStyle='#8993ad';g.font='21px Segoe UI';
 for(let j=0;j<3;j++){
   g.fillText((100-50*j)+'%',0,35+82*j);
   g.beginPath();g.moveTo(64,27+82*j);g.lineTo(w,27+82*j);g.stroke()
 }
 const start=a[0].at,end=a.at(-1).at;
 for(const [i,v] of a[0].windows.entries()){
   const color=['#8b72d2','#5788d7'][i%2];g.strokeStyle=g.fillStyle=color;g.lineWidth=4;g.beginPath();
   let x,y;
   for(const item of a){
    x=start===end?76:76+(w-94)*(item.at-start)/(end-start);y=191-1.64*item.windows[i].remaining;
    g.lineTo(x,y)
   }
   g.stroke();g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.fill();
   g.fillText('● '+(v.minutes===10080?'每周':(v.minutes/60)+' h'),70+132*i,231)
 }
 g.textAlign='right';g.fillStyle='#777f99';g.fillText(when(end),w-5,231);
 if(a.length===1)e.append(mk('small','已采到第一个读数，下一次刷新后开始连线。'))
}
function account(v){
 const s=data.status,rows=v.limit.windows;
 const top=rows.length?rows.map(w=>mini(w.label+'额度',remaining(w),'剩余 · 官方读数')):[mini('账户额度',v.limit.text,'等待有效读数')];
 if(top.length===1)top.push(mini('本次采样',data.ledger.length+' 次','仅当前运行期间'));
 const busy=data.localActivity&&data.localWatching&&data.localBusy;
 const taskNote=data.localActivity===false?'仅看当前窗口':
   data.localActivity&&!data.localWatching?'本地检测未就绪':
   busy?'本地仍有任务':s.confirmed?'已读到输入栏':v.live?'已连接':'等待窗口确认';
 const hold=busy&&data.poseMode==='auto'&&v.key!=='idle'&&!v.wait&&!v.rest;
 const petNote=data.trial?'不改变 Codex':v.example?'高档示例':hold?'本地有任务，保持工作':v.custom?'仅固定造型':s.confirmed?'只读同步':'无推断值';
 top.push(mini('当前任务',v.stage,taskNote),mini('桌宠状态',data.trial?'预览':s.pending?'核对中':v.custom?'常驻外观':s.confirmed?'实时联动':'等待连接',petNote));
 $('metrics').replaceChildren(...top);
 $('liveTitle').textContent=s.connected?'Codex 桌面端':'Codex · '+View.source(s);
 $('observed').textContent=data.quota?.observedAt?'额度采样于 '+when(data.quota.observedAt):'';
 $('plan').textContent=data.quota?.planLabel||'套餐未确认';
 $('limits').replaceChildren(...(rows.length?rows.map(meter):[mk('p',v.limit.text)]));
 $('realFacts').replaceChildren(...facts(s));$('liveNote').textContent=s.nextTurn?'执行中的任务不会被打断':'桌面输入栏读数';
 trend()
}
function ledger(){
 const a=data.ledger;$('entries').textContent=a.length+' / 180';
 if(!a.length){$('list').replaceChildren(mk('p','暂无读数'));return}
 table($('list'),['采样时间',...a[0].windows.map(v=>(v.minutes===10080?'每周':v.minutes/60+' h')+' 剩余')],a.slice().reverse().map(i=>[when(i.at),...i.windows.map(v=>Number(v.remaining.toFixed(2))+'%')]))
}
function resets(v){
 if(!v.limit.windows.length){$('clocks').replaceChildren(mk('p',v.limit.text));return}
 const delta=x=>{const m=Math.ceil((x*1000-Date.now())/60000);return !x?'未知':m<=0?'待刷新':(m>=1440?Math.floor(m/1440)+' 天 ':'')+Math.floor(m/60)%24+' 小时 '+m%60+' 分'};
 table($('clocks'),['额度窗口','剩余','重置日期','距重置'],v.limit.windows.map(w=>[w.label,remaining(w),when(w.resetsAt*1000,true),delta(w.resetsAt)]))
}
const reasons={TIMEOUT:'读取超时',INVALID_LINK:'请粘贴完整的 Codex 会话链接',NOT_FOUND:'找不到这条会话',IN_PREVIEW:'请先回到联动',INVALID_TARGET:'请至少指定一项目标',UNAVAILABLE:'暂时无法确认当前输入栏',PENDING:'请先取消上次核对',BUSY:'正在核验',CLI_MISSING:'找不到 Codex CLI'};
const outcomes={matched:'已核对当前输入栏',unchanged:'当前输入栏已符合选择',cancelled:'已取消核对',timeout:'未能确认，已结束核对',switched:'已切换会话，原核对取消',disconnected:'会话已断开，原核对取消'};
const reason=r=>reasons[r?.code||r?.errorCode]||'读取失败，请检查本地 Codex';
// The user must explicitly bind an exact chat. No ID is inferred from the
// recent list, the account, a window title, or the preview character.
let selected=null,operation=false,rev=0,expires=0,inMemoryLink='';
const channelHelp=()=>{
 const shared=$('channel').value==='shared';
 $('sessionLink').placeholder=shared&&data?.status.threadKnown?'当前已识别会话，或粘贴链接':'codex://threads/…';
 $('channelHelp').textContent=shared?
  '只连接已在本机官方共享服务中加载的会话。无法识别当前会话时，请按 Ctrl + Alt + L 复制聊天链接。':
  '在 Codex 按 Ctrl + Alt + L 复制目标聊天链接，待任务结束且客户端释放该会话后，在这里粘贴。如提示占用，请正常退出对应客户端后重试。'
};
const blocked=()=>!!data?.trial||!!data?.status.pending;
const errors={
 NO_PROXY:'未连上本机共享服务，无法直接改当前窗口。可切换到「已释放的会话」。',
 NOT_SHARED:'共享服务没有加载此会话。请检查链接，或改用「已释放的会话」。',
 NEED_LINK:'没有可确认的会话 ID。请按 Ctrl + Alt + L 复制目标聊天链接。',
 OCCUPIED:'Codex 仍占用这条会话。等任务完成后关闭该会话，必要时正常退出占用它的客户端，再点「读取并绑定」。没有强制中断。',
 INVALID_LINK:'请输入完整的 codex://threads/… 聊天链接。',
 WRONG_THREAD:'当前会话不匹配或不支持单独设置。请重新核对目标。',
 CHANGED:'另一端改过设置。为避免覆盖，请重新读取。',
 NO_SERVER:'未能连接本机 Codex，请检查客户端和登录状态。',
 UNSUPPORTED:'当前 Codex 或模型未提供相应的实验能力。',
 NOT_LOADED:'未找到可调整的本地会话，或会话尚未保存。',
 REJECTED:'Codex 拒绝操作。请检查模型、档位和当前账户权限。',
 UNCONFIRMED:'没有收到一致的回读，设置可能已改变。请重新读取，未自动重试。',
 MODEL_UNKNOWN:'未识别会话模型，无法核对支持的档位。',
 EXPIRED:'绑定已过期，请重新读取。',CANCELLED:'绑定已解除。',BUSY:'请等待上次读取完成。',
 INVALID:'当前模型不支持这个选择。',UNRELEASED:'未确认连接释放，请稍后重新读取。'
};
function msg(value,kind=''){
 $('result').textContent=value;$('result').dataset.kind=kind
}
function speedName(v){return v==='fast'?'Fast':v==='standard'?'标准速度':v==='other'?'其他速度':'未指定'}
function resetBinding(clear=true){
 rev++;operation=false;selected=null;expires=0;
 if(clear)inMemoryLink='';
 $('sessionLink').value=inMemoryLink;
 msg('');
 query('unbindSettings').catch(()=>{});
 renderControl()
}
function renderControl(){
 const busy=operation||blocked();
 $('bindBox').hidden=!!selected;$('boundBox').hidden=!selected;$('unbind').hidden=!selected;
 $('bind').disabled=busy;$('bind').textContent=operation?'读取中…':'读取并绑定';
 $('openBound').hidden=selected?.scope!=='released';$('openBound').disabled=busy;
 $('unbind').disabled=operation;
 $('sessionLink').disabled=busy;$('channel').disabled=busy;$('backLive').hidden=!data?.trial;
 $('check').disabled=!!selected||!!operation||!data?.status.canCheck||!!data?.status.pending||!!data?.trial;
 channelHelp();
 if(blocked())msg(data?.trial?'请先退出预览。':'请先结束输入栏核对。');
 if(!selected)return;
 $('effortControl').disabled=busy||selected.allowed.length<2;
 for(const e of all('button',$('allowedEfforts')))e.disabled=busy;
 $('speedControl').disabled=busy||(!selected.fast&&selected.speed!=='fast')||selected.speed==='other'
}
function drawSettings(v){
 const rail=$('effortControl'),box=$('allowedEfforts');
 $('selected').textContent=v.model+'　·　会话尾号 '+v.tail+'　·　'+(v.scope==='shared'?'共享服务':'已保存会话');
 const n=v.allowed.indexOf(v.effort);
 rail.max=v.allowed.length-1;rail.value=Math.max(0,n);
 fill(rail);
 $('desired').textContent=Dragon.labels[v.effort]||'未指定';
 rail.setAttribute('aria-valuetext',$('desired').textContent);
 box.replaceChildren();
 v.allowed.forEach((key,i)=>{
   const button=mk('button',Dragon.labels[key]);
   button.style.left=(100*i/Math.max(1,v.allowed.length-1))+'%';
   button.classList.toggle('picked',i===n);
   button.onclick=()=>submitSetting('effort',key);
   box.append(button)
 });
 $('speedControl').checked=v.speed==='fast';
 $('speedControl').indeterminate=!['fast','standard'].includes(v.speed);
 $('speedValue').textContent=!v.fast&&v.speed!=='fast'?'模型未开放':speedName(v.speed);
}
async function commandSetting(bind,patch){
 if(operation||blocked()||!data.card||(!bind&&!selected))return;
 const selectedBefore=selected,version=++rev;
 operation=true;
 if(bind)inMemoryLink=$('sessionLink').value.trim();
 if(selectedBefore)drawSettings(selectedBefore);
 msg(bind?'正在核实会话和模型…':'正在提交并回读，请稍候…');
 renderControl();
 let response;
 try{response=await query(bind?'bindSettings':'applySettings',bind?
   {url:inMemoryLink,scope:$('channel').value}:{ticket:selectedBefore.ticket,...patch})}
 catch{response={code:bind?'NO_SERVER':'UNCONFIRMED'}}
 if(version!==rev)return;
 operation=false;
 if(!response?.ok){
   selected=null;expires=0;
   $('sessionLink').value=inMemoryLink;
   msg(errors[response?.code]||reason(response),'error')
 }else{
   selected=response;expires=Date.now()+600000;
   $('sessionLink').value='';
   drawSettings(response);
   const report=response.code==='APPLIED'?'已写入并回读下一轮设置。':response.code==='UNCHANGED'?'当前设置已一致。':'已读取会话设置。';
   msg(report+' '+(response.scope==='shared'?'不会中断正在运行的任务。':'可在 Codex 重新打开此会话，核对输入栏。'),'ok')
 }
 renderControl()
}
function submitSetting(key,value){
 if(!selected||!value||operation||blocked())return;
 if(selected[key]===value){drawSettings(selected);return}
 return commandSetting(false,{key,value})
}
$('bind').onclick=()=>commandSetting(true);
$('channel').onchange=()=>{msg('');channelHelp()};
$('unbind').onclick=()=>resetBinding();
$('openBound').onclick=async()=>{
 if(operation||!selected||blocked()||selected.scope!=='released')return;
 operation=true;renderControl();
 const version=++rev;
 const answer=await query('openSettingsTarget',selected.ticket).catch(()=>null);
 if(version!==rev)return;
 resetBinding();
 msg(answer?.ok?'已请求打开此会话。发送前请核对 Codex 输入栏。':'无法打开，请在 Codex 手动打开原会话。',answer?.ok?'ok':'error')
};
$('effortControl').oninput=e=>{
 if(!selected||operation)return;
 fill(e.target);
 const target=Dragon.labels[selected.allowed[+e.target.value]];
 $('desired').textContent='准备切到 '+target;
 e.target.setAttribute('aria-valuetext',target)
};
$('effortControl').onchange=e=>submitSetting('effort',selected?.allowed[+e.target.value]);
$('effortControl').onpointercancel=()=>{if(selected)drawSettings(selected)};
$('speedControl').onchange=e=>submitSetting('speed',e.target.checked?'fast':'standard');

function link(){
 const s=data.status;
 $('scope').textContent=(s.threadKnown?'已识别会话 ID':s.tabKnown?'按窗口标签识别切换，未确认会话 ID':'未识别当前会话')+(s.nextTurn?'。输入栏可能下轮生效，执行中的参数未公开。':'。');
 $('linkFacts').replaceChildren(...facts(s));
 const p=s.pending;
 $('check').disabled=!s.canCheck||!!p||!!data.trial;
 $('abort').hidden=!p;
 q('.return').hidden=!data.trial;
 for(const id of ['modelGoal','levelGoal','fastGoal'])$(id).disabled=!!p;
 $('models').disabled=!!p||modelBusy;
 renderControl();
 $('target').textContent=p?'等待核对 '+Object.values(p.target).join(' · ')+'　'+Math.max(0,Math.ceil((p.until-Date.now())/1000))+' 秒':
 data.trial?'预览模式下暂不核对':outcomes[s.outcome]||(!s.canCheck?'需要可识别的当前标签和输入栏':'')
}
function levelOptions(){
 const id=$('modelGoal').value,m=modelList.find(m=>m.id===id);
 $('levelGoal').replaceChildren(new Option('不核对档位',''),...(m?m.efforts:Dragon.stages).map(k=>new Option(Dragon.labels[k]||k,k)));
 $('modelNote').textContent=m?'服务返回的速度选项　'+(m.tiers.join(' · ')||'未列出')+'。速度控件不可见时，无法完成速度核对。':modelList.length?'已读到 '+modelList.length+' 个模型。列表仅代表本次官方接口返回的能力。':'';
}
levelOptions();$('modelGoal').onchange=levelOptions;
$('models').onclick=async()=>{
 modelBusy=true;link();$('modelNote').textContent='正在读取模型列表…';
 try{
   const r=await query('models');modelList=r.models||[];
   $('modelGoal').replaceChildren(new Option('不核对模型',''),...modelList.map(m=>new Option(m.id,m.id)));levelOptions();
   if(!r.ok)$('modelNote').textContent=reason(r);
   else if(r.partial)$('modelNote').textContent+=' 当前为部分列表。'
 }finally{modelBusy=false;link()}
};
$('check').onclick=async()=>{
 const target=Object.fromEntries([['model',$('modelGoal').value],['effort',$('levelGoal').value],['speed',$('fastGoal').value]].filter(e=>e[1]));
 const r=await query('check',target);if(!r.ok)toast(reason(r))
};
$('verify').onclick=async()=>{
 const value=$('url').value;$('url').value='';$('verify').disabled=true;$('linkResult').textContent='正在核验…';
 const epoch=session;
 try{const r=await query('link',value);
  $('linkResult').textContent=epoch!==session?'已切换会话，请重新核验。':r.ok?['已读取会话记录',r.model||'模型未知',Dragon.labels[r.effort]||'档位未知',r.foreground?'与已识别的当前会话一致':'无法确认是否在前台'].join(' · '):reason(r)
 }finally{$('verify').disabled=false}
};
const levels=['Low','Medium','High','XHigh','Max','Ultra','Persistent'];
let lastForm=null;
function showForm(changes){
 const v=view(data),next={key:v.key==='idle'?'high':v.key,family:v.machine?'codex':v.variant,mode:v.rest?'rest':v.wait?'approval':'work',boost:v.speed,...changes};
 action('preview',next)
}
function choice(id,labels,fn){
 labels.forEach((l,i)=>{const e=mk('button',l);e.onclick=()=>fn(i);$(id).append(e)})
}
const appearance={
 heroMode:{auto:'跟随模型',astra:'弦月',codex:'砚霜'},
 poseMode:{auto:'跟随任务',work:'工作',rest:'休息'}
};
museHost.appearanceError(()=>toast('未能保存常驻外观，已保留原设置。'));
for(const [id,options] of Object.entries(appearance)){
 for(const [value,label] of Object.entries(options)){
  const b=mk('button',label);b.dataset.value=value;
  b.onclick=()=>action('appearance',{[id]:value});
  $(id).append(b);
 }
}
choice('sisters',['弦月　GPT','砚霜　Codex'],i=>showForm({family:i?'codex':'astra'}));
choice('activities',['工作','休息','等待审批'],i=>showForm({mode:['work','rest','approval'][i]}));
choice('rungs',['低','中','高','极高','Max','Ultra','持续'],n=>showForm({key:Dragon.stages[n]}));
function select(row,n){all('button',$(row)).forEach((b,i)=>{b.classList.toggle('picked',i===n);b.setAttribute('aria-pressed',String(i===n))})}
function fill(e){e.style.setProperty('--fill',100*(+e.value-e.min)/(e.max-e.min)+'%')}
$('tier').oninput=e=>{fill(e.target);showForm({key:Dragon.stages[e.target.value]})};
$('awaken').onchange=e=>showForm({boost:e.target.checked});
$('glass').onclick=()=>tableau.press();
$('showhide').onclick=()=>action(data.hidden?'show':'hide');
function companion(v){
 const n=Dragon.stages.indexOf(v.key),i=+v.machine,s=data.status;
 for(const [id,options] of Object.entries(appearance))select(id,Object.keys(options).indexOf(data[id]||'auto'));
 $('petMode').textContent=data.trial?'预览模式':s.pending?'等待核对':v.custom?'常驻外观':v.fallback?'保留造型':v.live?'实时联动':'等待连接';
 $('petNote').textContent=data.trial?'选择「回到联动」恢复常驻外观。更改常驻选项也会结束预览。':
   v.example?'暂用高档示例，读到实际档位后自动跟随。':
   v.custom?'只改变桌宠造型，不会修改 Codex 的实际设置或任务状态。':
   v.fallback==='menu'?'正在选择档位，暂时保留原造型。':
   v.fallback?'任务状态尚未确认。当前造型仅供参考，恢复读数后自动跟随。':
   v.live?'跟随已确认的 Codex 输入栏。':'会话设置未确认，当前显示待机形态。';
 q('.back').disabled=!data.trial&&!s.pending;
 $('badge').textContent=v.light;$('kind').textContent=n>=0?Reverie.levelNames[n]+' · '+Reverie.ages[n]+' 岁':'未选档位';
 $('character').textContent=n<0?'FAUST DRAGON':Reverie.identity[i]+'   '+(n===6&&v.speed?Reverie.ultimate[i]:levels[n]);
 $('relic').textContent=n<0?'拖动右侧滑块开始预览':(v.rest?Reverie.activity:Cel.weapons)[i][n]+(v.speed?'  ·  神权觉醒':'');
 $('grade').textContent=n>=0?levels[n]:'待机';$('tier').value=Math.max(0,n);fill($('tier'));
 $('awaken').checked=v.speed;$('showhide').textContent=data.hidden?'显示桌宠':'隐藏桌宠';
 select('rungs',n);select('activities',n===-1?-1:v.rest?1:v.wait?2:0);select('sisters',n>=0?i:-1);
 const key=JSON.stringify([v.key,v.visualBoost,v.machine,v.variant,v.rest,v.wait]),immediate=lastForm&&!data.trial;
 lastForm=data.trial;
 tableau.options({width:$('glass').clientWidth||400,quality:data.quality,motion:data.motion,fx:data.fx,fps:data.fps});
 if(animKey!==key||immediate){
   animKey=key;
   tableau.change(v.key,v.visualBoost,v.machine,v.variant,!!immediate,v.rest,v.wait).catch(()=>{animKey='';toast('素材载入失败')})
 }
}
const fields=[
 ['scale','角色大小','调整角色尺寸，状态条文字大小保持不变。'],
 ['snap','贴边吸附','拖动结束时，靠近屏幕边缘会自动贴边。'],
 ['autoTurn','自动朝向','在左右半屏松开时，让龙娘朝向屏幕中央。'],
 ['flip','手动翻转','关闭自动朝向后，手动选择固定方向。'],
 ['press','动画反馈','点击角色时，身体轻轻回弹。'],
 ['fps','龙娘动画帧率','低功耗模式最高 30 帧。原生窗口拖动独立运行。',[[0,'自动 · 按画质与负载调整'],[60,'60 帧'],[45,'45 帧'],[30,'30 帧'],[24,'24 帧']]],
 ['gaze','眼睛跟随','工作时视线随鼠标轻微移动。'],
 ['quality','渲染画质','改变纹理分辨率、光效密度及帧率上限。',[['high','高画质'],['balanced','均衡'],['eco','低功耗']]],
 ['fx','星轨与粒子','保留礼服和道具，按需显示星尘和辉光。'],
 ['motion','动态演出','关闭后静态显示，可减少资源占用。'],
 ['localActivity','本地任务检测','只在本机匹配 Codex 会话文件中的任务开始、完成和中止标记。关闭后只看当前窗口。'],
 ['pinned','窗口置顶','在其他应用上方显示桌宠。'],
 ['locked','鼠标穿透','忽略桌宠上的点击和拖动，可从托盘打开面板。']
];
for(const [id,title,detail,options] of fields){
 const row=mk('label',null,'pref'),box=mk('div'),input=mk(options?'select':'input');
 input.id=id;input.setAttribute('aria-label',title);
 box.append(mk('strong',title),mk('small',detail));row.append(box);
 if(options){for(const [val,label] of options)input.append(new Option(label,val));row.append(input)}
 else if(id==='scale'){
   Object.assign(input,{type:'range',min:65,max:165,step:1});
   const wrap=mk('div',null,'row'),out=mk('output');out.id='percent';wrap.append(input,out);row.append(wrap)
 }else{input.type='checkbox';input.className='switch';row.append(input)}
 input.oninput=()=>{
  draft[id]=input.type==='checkbox'?input.checked:id==='quality'?input.value:Number(input.value);prefsUI()
 };
 $('prefs').append(row)
}
// Keep login state separate from appearance defaults and normal preference saves.
let loginState='loading',loginDraft=null,loginRead=0,saving=false;
const startupHints={
 loading:'正在读取 Windows 启动状态…',
 on:'已开启。登录 Windows 后自动显示桌宠，不打开面板。',
 off:'登录当前 Windows 账户后自动显示桌宠。默认关闭。',
 disabled:'Windows 已禁用此启动项。请到「设置 → 应用 → 启动」核对。',
 external:'此程序已由其他启动项管理。请在 Windows 启动设置中调整。',
 conflict:'检测到同名启动项，未改动。请先检查其他版本的启动设置。',
 unknown:'无法确认 Windows 启动状态。请重新打开设置，其他选项仍可使用。'
};
function loginUI(){
 const el=$('startup');
 el.disabled=saving||!['on','off'].includes(loginState);
 el.checked=loginDraft??(loginState==='on'||loginState==='external');
 $('startupHint').textContent=loginDraft===null?startupHints[loginState]:
   loginDraft?'保存后，下次登录 Windows 时自动启动此处的龙娘。':'保存后，龙娘将不再随 Windows 自动启动。';
}
async function readStartup(){
 if(saving)return;
 const seq=++loginRead;
 const info=await query('startup').catch(()=>null);
 if(saving||seq!==loginRead)return;
 const next=Object.hasOwn(startupHints,info?.state)?info.state:'unknown';
 if(next!==loginState)loginDraft=null;
 loginState=next;loginUI();prefsUI();
}
$('startup').oninput=()=>{
 const value=$('startup').checked;
 loginDraft=value===(loginState==='on')?null:value;
 prefsUI()
};
window.addEventListener('focus',()=>{if(page==='system')readStartup()});
function prefsUI(){
 if(!draft)return;
 for(const [id] of fields){const f=$(id);if(f.type==='checkbox')f.checked=draft[id];else f.value=draft[id]}
 $('flip').disabled=draft.autoTurn;$('percent').textContent=draft.scale+'%';fill($('scale'));
 loginUI();
 const changed=loginDraft!==null||fields.some(([id])=>base[id]!==draft[id]);
 $('save').disabled=$('discard').disabled=saving||!changed;
 $('default').disabled=saving;
 $('prefs').inert=saving;
 $('dirty').textContent=changed?'有未保存的修改':'更改将在保存后生效'
}
// The system form must not save stale appearance preferences from a
// previous response or a reset to defaults. Those are saved independently.
const systemFields=values=>Object.fromEntries(fields.map(([id])=>[id,values[id]]));
function sync(){
 const fresh=systemFields(data);
 if(!draft)draft={...fresh};else for(const [id] of fields)if(draft[id]===base[id])draft[id]=fresh[id];
 base=fresh;prefsUI()
}
$('default').onclick=()=>{draft=systemFields(data.defaults);prefsUI()};
$('discard').onclick=()=>{loginDraft=null;draft={...base};prefsUI()};
$('save').onclick=async()=>{
 if(saving)return;
 saving=true;loginRead++;prefsUI();
 const other=fields.some(([id])=>base[id]!==draft[id]);
 try{
  if(other){
   const r=await query('settings',draft);
   if(!r.ok){toast('保存失败，设置未更改');return}
   base=systemFields(r.prefs);draft={...base};
  }
  if(loginDraft!==null){
   const result=await query('saveStartup',{enabled:loginDraft,expected:loginState});
   loginDraft=null;
   loginState=Object.hasOwn(startupHints,result?.state)?result.state:'unknown';
   if(!result?.ok){toast((other?'其他设置已保存。':'')+'自启动未能确认，请核对开关状态');return}
  }
  toast('已保存设置')
 }catch{toast('未能确认保存结果，请核对设置');loginDraft=null;loginState='unknown'}
 finally{saving=false;prefsUI();if(loginState==='unknown'||loginState==='loading')readStartup()}
};
function refreshText(){
 const delay=Math.ceil(((data?.refreshAfter||0)-Date.now())/1000);
 $('refreshText').textContent=data?.reading?'读取中':delay>0?delay+' 秒后刷新':'刷新账户';
 $('refresh').disabled=data?.reading||delay>0
}
function active(){
 tableau.active(!!(data?.card&&page==='companion'&&(data.qa||!document.hidden)))
}
document.addEventListener('visibilitychange',active);
function paint(){
 active();
 if(!data)return;
 refreshText();
 const v=view(data);
 $('connection').classList.toggle('online',!!data.status.connected);
 $('connection').textContent=data.status.connected?'已连接 Codex':'等待 Codex';
 if(page==='home')account(v);
 if(page==='companion')companion(v);
 if(page==='link')link();
 if(page==='ledger')ledger();
 if(page==='resets')resets(v)
}
tab('home');
listen(d=>{
 if(page==='system'&&d.card&&!data?.card)readStartup();
 const changed=!data||data.revision!==d.revision;
 data=d;
 if(session!==d.status.sessionEpoch){
   if($('channel').value==='shared'&&(operation||selected)){
      const sending=operation&&selected;resetBinding();
      msg(sending?'窗口已切换，先前提交的结果未知。请重新核实原会话。':'窗口已切换，已解除原绑定。','error')
   }
   session=d.status.sessionEpoch;$('url').value='';$('linkResult').textContent=''
 }
 if(!data.card){$('url').value='';$('linkResult').textContent=''}
 if((!data.card||data.trial)&&(operation||selected||inMemoryLink||$('sessionLink').value))resetBinding();
 if(data.card&&!blocked()&&($('result').textContent==='请先退出预览。'||$('result').textContent==='请先结束输入栏核对。'))msg('');
 if(changed)sync();
 paint()
});
window.addEventListener('resize',()=>{if(data?.card)paint()});
let tick=0;
setInterval(()=>{
 if(!data?.card||document.hidden&&!data.qa)return;
 refreshText();if(page==='link'&&data.status.pending)link();
 if(!operation&&expires&&Date.now()>expires){resetBinding();msg(errors.EXPIRED)}
 if(++tick%5===0&&['home','resets'].includes(page))paint()
},1000);
})();
