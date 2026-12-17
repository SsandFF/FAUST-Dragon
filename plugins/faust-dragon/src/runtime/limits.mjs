// Adapted from gpt-niang-usage-windows-forms v1.1.0, MIT. See UPSTREAM-LICENSE.txt.
import {identifyPlan,quotaWindowLabel} from './plan.mjs';
export function normalizeLimits(result, now=Date.now()) {
  const hasBuckets=result && Object.hasOwn(result,'rateLimitsByLimitId') && result.rateLimitsByLimitId!==null;
  const limit = hasBuckets ? result.rateLimitsByLimitId?.codex : result?.rateLimits;
  if(!limit || typeof limit!=='object' || Array.isArray(limit))return {ok:false,queryOk:false,source:'official',observedAt:now,...identifyPlan(null,null),windows:[],errorCode:'INVALID_LIMITS',error:'Codex 额度接口未返回有效额度数据'};
  const windows = [];
  let invalid=false;
  for (const key of ['primary','secondary']) {
    const raw = limit?.[key];
    const mins = raw?.windowDurationMins;
    const used = raw?.usedPercent;
    const reset = raw?.resetsAt;
    if(raw===null || raw===undefined)continue;
    if(typeof raw!=='object' || Array.isArray(raw) || !Number.isSafeInteger(mins) || mins<=0 || typeof used!=='number' || !Number.isFinite(used) || used<0 || used>100){invalid=true;continue;}
    if(windows.some(window=>window.minutes===mins)){invalid=true;continue;}
    // DateTimeOffset must also be able to represent the Beijing (+08:00) view.
    windows.push({label:quotaWindowLabel(mins),minutes:mins,used,remaining:100-used,resetsAt:typeof reset==='number' && Number.isFinite(reset) && reset>0 && reset<=253402271999?reset:null});
  }
  windows.sort((a,b)=>a.minutes-b.minutes);
  return {ok:windows.length>0,queryOk:!invalid,source:'official',observedAt:now,...identifyPlan(null,limit.planType),windows,...(invalid?{errorCode:'INVALID_WINDOWS',error:'Codex 额度接口返回的窗口数据不完整'}:windows.length===0?{errorCode:'NO_WINDOWS',error:'当前账户未提供可显示的额度窗口'}:{})};
}
