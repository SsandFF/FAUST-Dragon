import {app,BrowserWindow,Tray,Menu,screen,ipcMain,nativeImage,powerMonitor,session,shell} from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {CodexBridge} from './runtime/CodexBridge.mjs';
import {loginFlag,windowsStartup} from './runtime/startup.mjs';
import {LocalActivity} from './runtime/activity.mjs';
import {prefs,sanitize,place,remember} from './runtime/preferences.mjs';
import {QuotaFeed} from './runtime/quota.mjs';
import {emblem} from './runtime/icon.mjs';
const root=path.dirname(fileURLToPath(import.meta.url));
const qa=process.argv.includes('--qa-local');
const smoke=process.argv.includes('--probe-live');
const startup=windowsStartup(qa||smoke||process.platform!=='win32'||!app.isPackaged?null:app,process.execPath);
const local=path.resolve(path.dirname(process.execPath),'..',qa?'.test-profile':smoke?'.live-test':'.faust-local');
fs.mkdirSync(local,{recursive:true});
app.setPath('userData',local);
app.setPath('sessionData',path.join(local,'cache'));
app.setAppUserModelId('FAUST.Dragon');
app.setName('FAUST DRAGON');
app.commandLine.appendSwitch('disable-background-networking');
const locks=app.requestSingleInstanceLock();
let win,card,preview,tray,quotaFeed,sensor,icon,hoverTick,saveTick,refreshTick,sessionSuspended=false;
let hide=false,isIgnoring=false,drag=null,stopping=false;
let activityReader=null;
const choices=['low','medium','high','xhigh','max','ultra','persistent'];
let state={status:{state:'connecting'},quota:null,trial:null,trialBoost:false,trialFamily:'astra',trialMode:'work',...prefs,
  localBusy:false,localWatching:false,localEnded:false,localConcurrent:false,localLook:null,
  card:false,flipped:false,revision:0,qa:qa||smoke,paused:false,ledger:[],defaults:prefs};
let position=null;
const settings=path.join(local,'display.json');
const clamp=(v,lo,hi)=>Math.round(Math.max(lo,Math.min(v,hi)));
function readSettings(){
  if(qa||smoke)return;
  try{
    const obj=JSON.parse(fs.readFileSync(settings,'utf8'));
    Object.assign(state,sanitize(obj));
    if(Number.isSafeInteger(obj.x)&&Number.isSafeInteger(obj.y))position={x:obj.x,y:obj.y}
  }catch{}
}
function saveNow(){
  if(qa||smoke)return true;
  if(!exists(win))return false;
  const {x,y}=win.getBounds();
  try{
    fs.writeFileSync(settings+'.part',JSON.stringify({x,y,...sanitize(state)}));
    fs.renameSync(settings+'.part',settings);
    return true;
  }catch{return false}
}
function save(){clearTimeout(saveTick);saveTick=setTimeout(saveNow,255)}
function exists(w){return w&&!w.isDestroyed()}
function post(w,kind,...args){if(exists(w)&&!w.webContents.isDestroyed())w.webContents.send(kind,...args)}
function send(w){post(w,'state',w===card?state:{...state,ledger:[]})}
function notify(){
  send(win);if(state.card||qa||smoke)send(card);
  if(tray)tray.setToolTip('FAUST DRAGON · '+(state.trial?'形态预览':state.status.pending?'等待核对':
    state.status.confirmed?state.status.effort:state.status.pose?'保留造型 · 等待确认':'等待 Codex'));
}
function secure(bounds){
  const w=new BrowserWindow({show:false,backgroundColor:'#00000000',icon,
    webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,spellcheck:false,webviewTag:false,devTools:qa||smoke,backgroundThrottling:!(qa||smoke),...bounds.webPreferences},
    ...Object.fromEntries(Object.entries(bounds).filter(([k])=>k!=='webPreferences'))});
  w.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  w.webContents.on('will-navigate',e=>e.preventDefault());
  w.webContents.on('will-attach-webview',e=>e.preventDefault());
  return w;
}
function fit(bounds,d){return place(bounds,d.workArea)}
function dimensions(d){
  const k=Math.max(.45,Math.min(state.scale/100,(d.workArea.height-76)/450,(d.workArea.width-10)/424));
  return {width:Math.max(308,Math.round(424*k)),height:Math.round(450*k)+64}
}
function face(){
  if(!exists(win))return;
  const b=win.getBounds(),a=screen.getDisplayMatching(b).workArea;
  state.flipped=state.autoTurn?b.x+b.width*.5<a.x+a.width*.5:state.flip
}
function layout(center=false){
  if(!exists(win))return;
  const base=win.getBounds(),d=center?screen.getPrimaryDisplay():screen.getDisplayMatching(base),a=d.workArea;
  const {width,height}=dimensions(d);
  const b=center?{x:a.x+a.width-width-18,y:a.y+Math.round((a.height-height)*.3),width,height}:
    {x:base.x+Math.round((base.width-width)/2),y:base.y+base.height-height,width,height};
  win.setBounds(fit(b,d));face();save()
}
function showCard(show){
  if(!exists(card))return;
  state.card=show;
  if(show){
    if(card.isMinimized())card.restore();
    if(!qa&&!smoke){card.show();card.focus()}
  }else{sensor?.clearSettings();card.hide()}
  notify()
}
function gallery(){
  if(exists(preview)){preview.show();preview.focus();return}
  const a=screen.getPrimaryDisplay().workArea;
  preview=secure({frame:true,autoHideMenuBar:true,backgroundColor:'#100f24',title:'FAUST · 龙神图鉴',width:Math.min(a.width,1100),height:Math.min(a.height,810),minWidth:370,minHeight:540});
  preview.on('focus',top);preview.on('blur',()=>setImmediate(top));preview.on('closed',()=>setImmediate(top));
  preview.removeMenu();preview.once('ready-to-show',()=>{if(exists(preview)&&!qa&&!smoke)preview.show()});
  preview.on('closed',()=>{preview=null});
  preview.loadFile(path.join(root,'ui','preview.html'))
}
function activity(){
  if(!exists(win))return;
  state.paused=sessionSuspended||hide||win.isMinimized()||(!win.isVisible()&&!qa&&!smoke);
  post(win,'activity',!state.paused)
}
function showMain(show){
  if(!exists(win))return;
  hide=!show;state.hidden=hide;
  if(hide){stopDrag();win.hide();activity();return}
  layout();if(!qa&&!smoke)win.showInactive();activity();notify()
}
function ignore(value){
  if(exists(win)&&value!==isIgnoring) {
    isIgnoring=value;win.setIgnoreMouseEvents(value,{forward:true})
  }
}
function stopDrag(){
  if(!drag||!exists(win))return;
  const b=win.getBounds(),at=drag;drag=null;
  if(at.moved||b.x!==at.x||b.y!==at.y){
    const d=screen.getDisplayMatching(b),fit=place(b,d.workArea,state.snap);
    if(fit.x!==b.x||fit.y!==b.y)win.setBounds(fit);
    face();save();notify()
  }else if(state.press)post(win,'tap')
}
function nativeDrag(){
  // Windows owns the nonclient move loop. No polling cursor->setPosition loop.
  function startMove(){
    if(state.locked||drag||!exists(win))return;
    const {x,y}=win.getBounds();drag={x,y,moved:false};ignore(false)
  }
  if(process.platform==='win32'){
    win.hookWindowMessage(0x00a1,w=>{if(w?.length&&w[0]===2){startMove();setImmediate(()=>{if(drag&&!drag.moved&&!drag.inLoop)stopDrag()})}});
    win.hookWindowMessage(0x0231,()=>{startMove();if(drag)drag.inLoop=true});
    win.hookWindowMessage(0x0232,()=>setImmediate(stopDrag));
    for(const code of [0x00a2,0x0215,0x0202,0x001f])win.hookWindowMessage(code,()=>setImmediate(stopDrag));
    win.hookWindowMessage(0x00a5,()=>setImmediate(systemMenu))
  }
  win.on('will-move',()=>{startMove();if(drag)drag.moved=true});
  win.on('moved',()=>setImmediate(stopDrag));
  for(const name of ['minimize','restore','show','hide'])win.on(name,()=>{
    if(!exists(win))return;
    if(name==='minimize'||name==='hide'){state.paused=true;post(win,'activity',false)}
    else setImmediate(activity)
  })
}
function hover(){
  if(drag||hide||!exists(win)||sessionSuspended)return;
  const p=screen.getCursorScreenPoint(),b=win.getBounds(),x=p.x-b.x,y=p.y-b.y;
  if(x<0||y<0||x>=b.width||y>=b.height){
    if(!isIgnoring)ignore(true);
    if(hover.inside)win.webContents.send('hover',-1,-1);
    hover.inside=false;return;
  }
  if(hover.inside&&hover.x===x&&hover.y===y&&Date.now()-hover.at<500)return;
  hover.inside=true;hover.x=x;hover.y=y;hover.at=Date.now();win.webContents.send('hover',x,y)
}
function systemMenu(){
  const choice=(field,values)=>Object.entries(values).map(([value,label])=>({
    label,type:'radio',checked:state[field]===value,click:()=>command('appearance',{[field]:value})
  }));
  const menu=Menu.buildFromTemplate([
    {label:hide?'显示FAUST DRAGON':'隐藏FAUST DRAGON',click:()=>showMain(hide)},
    {label:'打开面板',click:()=>{showMain(true);showCard(true)}},
    {label:'七阶形态图鉴',click:gallery},
    {label:'常驻角色',submenu:choice('heroMode',{auto:'跟随模型',astra:'弦月',codex:'砚霜'})},
    {label:'常驻姿态',submenu:choice('poseMode',{auto:'跟随任务',work:'工作',rest:'休息'})},
    {label:'恢复自动跟随',enabled:!!state.trial||state.heroMode!=='auto'||state.poseMode!=='auto',
      click:()=>command('appearance',{heroMode:'auto',poseMode:'auto'})},
    {type:'separator'},
    {label:'调整大小',submenu:[70,85,100,120,140,160].map(z=>({label:z+'%',type:'radio',checked:state.scale===z,click:()=>command('scale',z)}))},
    {label:'粒子光效',type:'checkbox',checked:state.fx,click:()=>command('fx',!state.fx)},
    {label:'窗口置顶',type:'checkbox',checked:state.pinned,click:()=>command('pinned',!state.pinned)},
    {label:'省电模式',type:'checkbox',checked:state.quality==='eco',click:()=>command('quality',state.quality==='eco'?'balanced':'eco')},
    {label:'鼠标穿透',type:'checkbox',checked:state.locked,click:()=>command('locked',!state.locked)},
    {label:'复位位置',click:()=>{showMain(true);layout(true)}},
    {type:'separator'},{label:'退出FAUST DRAGON',click:()=>app.quit()}
  ]);
  if(tray)tray.popUpContextMenu(menu);else menu.popup();
}
function top(){
  if(exists(win))win.setAlwaysOnTop(state.pinned&&![card,preview].some(w=>exists(w)&&w.isFocused()),'floating')
}
function monitorActivity(){
  activityReader?.stop();activityReader=null;
  if(qa||!state.localActivity||stopping)return;
  activityReader=new LocalActivity(snapshot=>{
    if(stopping)return;
    Object.assign(state,snapshot);
    if(!snapshot.localWatching)state.localLook=null;
    else if(snapshot.localBusy&&state.status.confirmed&&choices.includes(state.status.effort)){
      state.localLook={effort:state.status.effort,model:state.status.model};
    }
    notify();
  });
  activityReader.start();
}
function configure(patch){
  const previous=sanitize(state),updated=sanitize(patch,previous);
  Object.assign(state,updated);
  if(!saveNow()){Object.assign(state,previous);return {ok:false,code:'WRITE'}}
  if(state.localActivity!==previous.localActivity)monitorActivity();
  if(state.scale!==previous.scale)layout();else face();
  top();
  if(state.locked!==previous.locked){
    ignore(true);hover.inside=false;post(win,'hover',-1,-1)
  }
  state.revision++;notify();save();
  return {ok:true,prefs:updated}
}
function command(name,value){
  switch(name){
    case 'interactive':if(!drag&&typeof value==='boolean')ignore(state.locked||!value);return;
    case 'card':showCard(typeof value==='boolean'?value:!state.card);return;
    case 'minimize':card.minimize();return;
    case 'maximize':if(card.isMaximized())card.unmaximize();else card.maximize();return;
    case 'menu':systemMenu();return;
    case 'gallery':gallery();return;
    case 'hide':showMain(false);notify();return;
    case 'show':showMain(true);return;
    case 'reset':showMain(true);layout(true);break;
    case 'quit':app.quit();return;
    case 'appearance':{
      if(!value||typeof value!=='object'||Array.isArray(value))return;
      const keys=Object.keys(value);
      if(!keys.length||keys.some(k=>!['heroMode','poseMode'].includes(k)))return;
      const previous=sanitize(state),next=sanitize(value,previous);
      if(keys.some(k=>value[k]!==next[k]))return;
      Object.assign(state,next);
      if(!saveNow()){Object.assign(state,previous);post(card,'appearance-error');return}
      state.trial=null;state.trialBoost=false;
      break
    }
    case 'preview':{
      sensor?.clearSettings();
      const p=typeof value==='string'?{key:value}:value;
      if(!p||!choices.includes(p.key))return;
      if(!state.trial)state.trialBoost=!!(state.status.confirmed&&state.status.accelerated);
      state.trial=p.key;
      if(['astra','codex','sol','luna','terra'].includes(p.family))state.trialFamily=p.family;
      if(['work','rest','approval'].includes(p.mode))state.trialMode=p.mode;
      if(typeof p.boost==='boolean')state.trialBoost=p.boost;
      sensor?.cancel();break
    }
    case 'fast':
      if(typeof value!=='boolean')return;
      state.trial=state.trial||(choices.includes(state.status.effort)?state.status.effort:'high');
      state.trialBoost=value;sensor?.cancel();break;
    case 'live':state.trial=null;state.trialBoost=false;sensor?.cancel();break;
    case 'cancel':sensor?.cancel();break;
    case 'refresh':quotaFeed?.refresh();return;
    case 'scale':case 'quality':case 'locked':case 'pinned':case 'fx':case 'motion':
      configure({[name]:value});return;
    default:return;
  }
  notify()
}
function allowed(e){return [win,card].some(w=>exists(w)&&e.sender===w.webContents&&e.senderFrame===w.webContents.mainFrame)}
ipcMain.on('ready',e=>{if(allowed(e))send(e.sender===card.webContents?card:win)});
ipcMain.on('action',(e,name,value)=>{if(allowed(e))command(name,value)});
ipcMain.handle('query',async(e,name,payload)=>{
  if(!allowed(e)||e.sender!==card.webContents)return {ok:false,code:'FORBIDDEN'};
  if(name==='startup')return {state:startup.read()};
  if(name==='saveStartup'){
    if(qa||smoke||stopping||!state.card||!card.isVisible()||card.isMinimized()||
       typeof payload?.enabled!=='boolean')return {ok:false,state:startup.read()};
    return startup.change(payload.enabled,payload.expected);
  }
  if(name==='settings')return configure(payload);
  if(!sensor)return {ok:false,code:'UNAVAILABLE'};
  if(name==='unbindSettings'){sensor.clearSettings();return {ok:true}}
  if(name==='bindSettings'||name==='applySettings'||name==='openSettingsTarget'){
    if(state.trial)return {ok:false,code:'IN_PREVIEW'};
    if(!canControl())return {ok:false,code:'UNAVAILABLE'};
    if(name==='openSettingsTarget')return sensor.openSettingsTarget(payload);
    return name==='bindSettings'?sensor.connectSettings(payload):sensor.changeSettings(payload)
  }
  if(name==='models')return sensor.models();
  if(name==='link')return sensor.verifyLink(payload);
  if(name==='check'){
    if(state.trial)return {ok:false,code:'IN_PREVIEW'};
    return sensor.request(payload)
  }
  return {ok:false,code:'INVALID'}
});
function canControl(){
  return !qa&&!smoke&&!stopping&&!sessionSuspended&&state.card&&exists(card)&&
    card.isVisible()&&!card.isMinimized()&&!state.trial&&!state.status?.pending
}
function start(){
  readSettings();
  session.defaultSession.setPermissionRequestHandler((_wc,_p,done)=>done(false));
  session.defaultSession.setPermissionCheckHandler(()=>false);
  session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(_d,done)=>done({cancel:true}));
  icon=nativeImage.createFromBitmap(emblem(),{width:64,height:64});
  const d=position?screen.getDisplayNearestPoint(position):screen.getPrimaryDisplay();
  const a=d.workArea,{width,height}=dimensions(d);
  const pos=position||{x:a.x+a.width-width-18,y:a.y+Math.round((a.height-height)*.3)};
  const opts={transparent:true,frame:false,skipTaskbar:true,resizable:false,maximizable:false,minimizable:false,fullscreenable:false,hasShadow:false,
    webPreferences:{preload:path.join(root,'preload.cjs')}};
  win=secure({...opts,title:'FAUST DRAGON · 龙娘桌宠',...fit({...pos,width,height},d),alwaysOnTop:state.pinned});
  win.removeMenu();
  nativeDrag();face();
  card=secure({frame:false,backgroundColor:'#f6f7fb',show:false,title:'FAUST DRAGON · 控制面板',
    minWidth:Math.min(835,a.width),minHeight:Math.min(562,a.height),width:Math.min(1144,a.width),height:Math.min(814,a.height),
    webPreferences:{preload:path.join(root,'preload.cjs')}});
  card.on('focus',top);card.on('blur',()=>setImmediate(top));
  card.on('hide',()=>setImmediate(top));card.on('minimize',()=>setImmediate(top));
  card.removeMenu();
  win.once('ready-to-show',()=>{if(!hide&&!qa&&!smoke)win.showInactive()});
  win.on('closed',()=>{win=null;if(!stopping)app.quit()});
  win.on('blur',stopDrag);
  card.on('close',e=>{if(!stopping){e.preventDefault();showCard(false)}});
  win.loadFile(path.join(root,'ui','desktop.html'));
  card.loadFile(path.join(root,'ui','panel.html'));
  if(!qa&&!smoke){
    tray=new Tray(icon.resize({width:32,height:32}));
    tray.setToolTip('FAUST DRAGON');
    tray.on('click',()=>{if(hide)showMain(true);else showCard(!state.card)});
    tray.on('right-click',systemMenu);
    ignore(true);
    hoverTick=setInterval(hover,26);
  }
  if(!qa){
    monitorActivity();
    sensor=new CodexBridge(status=>{
      if(state.status.sessionEpoch!==status.sessionEpoch)state.localEnded=false;
      state.status=status;
      if(status.confirmed&&choices.includes(status.effort)){
        if(state.localBusy)state.localLook={effort:status.effort,model:status.model};
        if(status.nextTurn&&!state.localBusy)state.localEnded=false;
      }
      notify()
    },{allowControl:canControl,openLink:url=>shell.openExternal(url)});
    sensor.start();
    quotaFeed=new QuotaFeed(q=>{
      state.quota=q;state.ledger=q.ok?remember(state.ledger,q):[];state.reading=false;notify();
    },undefined,60000,until=>{
      state.reading=true;state.refreshAfter=until;notify();
    });
    quotaFeed.refresh();
  }
  function suspended(){sensor?.clearSettings();sessionSuspended=true;stopDrag();activity()}
  function resumed(){sessionSuspended=false;activity();quotaFeed?.refresh();layout();notify()}
  powerMonitor.on('suspend',suspended);powerMonitor.on('resume',resumed);
  screen.on('display-metrics-changed',()=>layout());
  screen.on('display-removed',()=>layout());
}
if(!locks){app.quit()}else{
 app.on('second-instance',(_event,args)=>{if(!args.includes(loginFlag)&&exists(win)){showMain(true);showCard(true)}});
 app.on('before-quit',()=>{
  if(stopping)return;
  stopping=true;stopDrag();clearTimeout(saveTick);saveNow();clearInterval(hoverTick);clearTimeout(refreshTick);
  activityReader?.stop();quotaFeed?.close();sensor?.close();tray?.destroy();tray=null;
 });
 app.on('window-all-closed',()=>app.quit());
 app.whenReady().then(start);
}
