(()=>{
 const {labels,stages,colors}=Dragon;
 const $=id=>document.getElementById(id);
 const status=q=>{
  if(!q)return {text:'读取中',windows:[]};
  const rows=q.windows?.filter(w=>w.minutes>0&&Number.isFinite(w.remaining)&&w.remaining>=0&&w.remaining<=100)||[];
  const titles={CHECK_LOGIN:'检查登录',TIMEOUT:'刷新超时',CLI_MISSING:'未找到 Codex',NO_WINDOWS:'暂无窗口',UNAVAILABLE:'暂不可用'};
  if(!q.ok||!rows.length)return {text:titles[q.errorCode]||'额度未知',windows:[]};
  const fresh=Date.now()-q.observedAt<150000 && Date.now()>=q.observedAt;
  return {windows:rows.map(w=>({
   ...w,short:w.minutes===10080?'周':w.minutes===300?'5h':w.minutes%60===0?w.minutes/60+'h':w.minutes+'m',
   expired:!fresh||!!(w.resetsAt && w.resetsAt*1000<=Date.now()),pct:Number.isInteger(w.remaining)?w.remaining+'%':(w.remaining<.1&&w.remaining>0?'<0.1%':(Math.round(w.remaining*10)/10)+'%')
  }))};
 };
 const when=(ms,date=false)=>{
   if(!Number.isFinite(ms)||ms<=0)return '未知';
   const d=new Date(ms),num=a=>('0'+a).slice(-2);
   return (date?num(d.getMonth()+1)+'/'+num(d.getDate())+' ':'')+num(d.getHours())+':'+num(d.getMinutes())+(date?'':':'+num(d.getSeconds()));
 };
 const source=s=>({slider:'原生滑条',composer:'当前窗口',minimized:'最小化',last:'上次读数',default:'默认设置'}[s.via]||({closed:'未打开',unavailable:'暂未连接',ambiguous:'多个控件',minimized:'最小化','no-label':'等待控件'}[s.state]||'连接中'));
 const family=model=>/codex/i.test(model||'')?'codex':/sol|luna|terra/i.exec(model||'')?.[0].toLowerCase()||'astra';
 const activities={working:'工作中',approval:'等待批准',tool:'执行工具',settling:'即将休息',rest:'休息中',offline:'离线',unknown:'任务未确认'};
 const speedLabel=s=>s.speed==='standard'?'标准速度':s.speed==='fast15'?'1.5×':s.speed==='fast'?'Fast':s.speed==='other'?'其他速度':'速度未确认';
 function view(data){
  const s=data.status,live=!!s.confirmed,trial=data.trial;
  const key=trial||(live&&stages.includes(s.effort)?s.effort:'idle');
  const title=trial?labels[trial]:live?labels[s.effort]||'未识别':s.via==='slider'?'选择中':'待机';
  const variant=trial?data.trialFamily:family(s.model);
  const machine=variant==='codex';
  const speed=trial?!!data.trialBoost:live&&s.accelerated===true;
  const rest=key!=='idle'&&(trial?data.trialMode==='rest':live&&s.resting===true);
  const wait=key!=='idle'&&(trial?data.trialMode==='approval':live&&s.activity==='approval');
  const stage=activities[s.activity]||'连接中';
  const light=trial?'预览 · '+(rest?'休息':wait?'等待':'工作'):s.pending?'等待核对':live?(s.activity==='unknown'?'输入栏':stage):s.via==='slider'?'等待确认':source(s);
  const speedName=trial?'1.5×':speedLabel(s);
  const speedText=trial?(speed?'演示 1.5×':'演示标准速度'):live?speedName:'速度未确认';
  document.body.style.setProperty('--accent',colors[stages.indexOf(key)]||colors[1]);
  return {key,title,live,variant,machine,rest,wait,speed,stage,light,speedName,speedText,limit:status(data.quota)}
 }
 window.View={$,status,source,when,view,speedLabel,activities,family};
})();
