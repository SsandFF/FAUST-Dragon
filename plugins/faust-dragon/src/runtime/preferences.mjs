// Only presentation settings are persisted. No session identifier or preview state.
export const prefs=Object.freeze({
 scale:100,quality:'balanced',fps:0,fx:true,motion:true,pinned:true,locked:false,
 autoTurn:true,flip:false,snap:true,gaze:true,press:true,heroMode:'auto',poseMode:'auto',localActivity:true
});
export function sanitize(value={},base=prefs){
 const p={...prefs};
 for(const k of Object.keys(prefs)){
   const v=value?.[k],type=typeof prefs[k];
   const ok=k==='scale'?Number.isInteger(v)&&v>=65&&v<=165:
     k==='quality'?['high','balanced','eco'].includes(v):
     k==='heroMode'?['auto','astra','codex'].includes(v):
     k==='poseMode'?['auto','work','rest'].includes(v):
     k==='fps'?[0,24,30,45,60].includes(v):type==='boolean'&&typeof v===type;
   p[k]=ok?v:base[k]??prefs[k]
 }
 return p
}
export function place(b,a,snap=false){
 const w=Math.min(a.width,b.width),h=Math.min(a.height,b.height);
 const xLimit=a.x+a.width-w,yLimit=a.y+a.height-h;
 let x=Math.round(Math.max(a.x,Math.min(b.x,xLimit))),y=Math.round(Math.max(a.y,Math.min(b.y,yLimit)));
 if(snap){
   // Gentle edge snap. Keep manually chosen positions in the interior.
   if(x-a.x<32)x=a.x;else if(xLimit-x<32)x=xLimit;
   if(y-a.y<32)y=a.y;else if(yLimit-y<32)y=yLimit
 }
 return {x,y,width:w,height:h}
}
export function remember(list,quota){
 if(!quota?.ok||!Array.isArray(quota.windows)||!Number.isSafeInteger(quota.observedAt))return list;
 const windows=quota.windows.filter(v=>Number.isInteger(v.minutes)&&v.minutes>0&&Number.isFinite(v.remaining)&&v.remaining>=0&&v.remaining<=100)
  .map(({minutes,remaining,resetsAt})=>({minutes,remaining,resetsAt}));
 if(!windows.length)return list;
 // Do not splice two subscriptions into the same apparent history.
 const group=String(quota.planLabel||'')+':'+windows.map(x=>x.minutes).join('/');
 const last=list.at(-1);
 const item={group,at:quota.observedAt,windows};
 if(!last||last.group!==group||last.at>item.at)return [item];
 if(last.at===item.at)return [...list.slice(0,-1),item];
 return [...list.slice(-179),item]
}
