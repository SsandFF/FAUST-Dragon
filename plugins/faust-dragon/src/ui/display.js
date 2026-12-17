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
  const watching=data.localActivity===true&&data.localWatching===true;
  const busy=watching&&data.localBusy===true;
  const ended=watching&&!busy&&data.localEnded===true&&s.activity==='unknown'&&
    (live||(s.state==='no-label'&&s.pose?.source==='gap'));
  const pose=trial?null:(busy&&!live&&data.localLook?{...data.localLook,source:'gap'}:s.pose);
  const tier=live?s.effort:pose?.effort;
  const hero=!trial&&['astra','codex'].includes(data.heroMode)?data.heroMode:null;
  const chosen=!trial&&['work','rest'].includes(data.poseMode)?data.poseMode:null;
  const custom=!!(hero||chosen),example=!trial&&(custom||busy)&&!stages.includes(tier);
  const key=trial||(stages.includes(tier)?tier:example?'high':'idle');
  const title=trial?labels[trial]:example?'示例 · 高':live?labels[s.effort]||'未识别':s.via==='slider'?'选择中':labels[key];
  const variant=trial?data.trialFamily:hero||family(live?s.model:pose?.model);
  const machine=variant==='codex';
  const speed=trial?!!data.trialBoost:live&&s.accelerated===true;
  const rest=key!=='idle'&&(trial?data.trialMode==='rest':chosen?chosen==='rest':
    !busy&&(ended||(live&&s.resting===true)||pose?.rest===true));
  const wait=!chosen&&(trial||!ended)&&key!=='idle'&&(trial?data.trialMode==='approval':
    !(busy&&data.localConcurrent)&&((live&&s.activity==='approval')||pose?.wait===true));
  const visualBoost=speed||pose?.boost===true;
  const stage=busy&&s.activity!=='working'&&s.activity!=='tool'&&!wait?'本机工作中':
    ended?'本机休息中':activities[s.activity]||'连接中';
  const fallback=pose&&key!=='idle'?pose.source:null;
  const hint=fallback==='gap'?'保留造型 · 待确认':fallback==='menu'?'等待确认':fallback==='held'?'休息造型 · 待确认':
    fallback==='minimized'?'最小化 · '+(rest?'休息造型':'档位参考'):
    fallback==='previous'?(rest?'上次档位 · 休息':'上次档位'):'';
  const actual=busy&&!wait?(live?stage:'工作 · 档位待确认'):ended?stage:
    hint||(live?(s.activity==='unknown'?'输入栏':stage):s.via==='slider'?'等待确认':source(s));
  const light=trial?'预览 · '+(rest?'休息':wait?'等待':'工作'):s.pending?'等待核对':
    example?'示例 · 未读到档位':chosen?'固定'+(rest?'休息':'工作')+' · '+(live?stage:'待确认'):actual;
  const speedName=trial?'1.5×':speedLabel(s);
  const speedText=trial?(speed?'演示 1.5×':'演示标准速度'):live?speedName:'速度未确认';
  document.body.style.setProperty('--accent',colors[stages.indexOf(key)]||colors[1]);
  return {key,title,live,variant,machine,rest,wait,speed,visualBoost,stage,light,fallback,custom,example,speedName,speedText,limit:status(data.quota)}
 }
 window.View={$,status,source,when,view,speedLabel,activities,family};
})();
