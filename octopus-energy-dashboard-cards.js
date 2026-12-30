// Octopus Energy Dashboard Cards v1.0.6 — independently developed, read-only HA cards.
(() => {
"use strict";
const ACCOUNT="octopus-account-card", REWARDS="octoplus-rewards-card";
const PINK="#ff79b8", GREEN="#81c995", RED="#f28b82", GREY="#9aa0a6", BLUE="#8fd3f4";
const ESC=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const numeric=v=>((typeof v==="number"||(typeof v==="string"&&v.trim()!==""))&&Number.isFinite(Number(v)))?Number(v):NaN;
const nonnegative=v=>{const n=numeric(v);return n>=0?n:NaN;};
const prop=(states,id)=>id?states?.[id]:undefined;
const state=(states,id)=>prop(states,id)?.state;
const unavailable=e=>!e||["unknown","unavailable","none",""].includes(String(e.state??"").toLowerCase());
const pounds=n=>Number.isFinite(n)?(n<0?"-":"")+"£"+Math.abs(n).toFixed(2):"—";
const count=n=>Number.isFinite(n)?n.toLocaleString("en-GB"):"—";
const fmt=(d,opts,tz)=>{try{return new Intl.DateTimeFormat("en-GB",{...opts,...(tz?{timeZone:tz}:{})}).format(d);}catch{return new Intl.DateTimeFormat("en-GB",opts).format(d);}};
const validDate=d=>d instanceof Date&&Number.isFinite(+d);
const monthKey=(d,tz)=>{if(!validDate(d))return null;try{const p=new Intl.DateTimeFormat("en-GB",{year:"numeric",month:"2-digit",...(tz?{timeZone:tz}:{})}).formatToParts(d);return p.find(x=>x.type==="year").value+"-"+p.find(x=>x.type==="month").value;}catch{return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");}};
// Invalid dates return null; an unknown time zone falls back to UTC without recursing.
const dateKey=(d,tz)=>{if(!validDate(d))return null;try{const p=new Intl.DateTimeFormat("en-GB",{year:"numeric",month:"2-digit",day:"2-digit",...(tz?{timeZone:tz}:{})}).formatToParts(d);return ["year","month","day"].map(k=>p.find(x=>x.type===k).value).join("-");}catch{return d.toISOString().slice(0,10);}};
const parseDateKey=s=>{
  if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;
  const d=new Date(s+"T00:00:00Z");
  return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s?d:null;
};
// Accepts "25.00", "-£50", "£1,234.50"; rejects ambiguous forms such as "25,00".
const parseAmount=v=>{
 if(typeof v!=="string")return numeric(v);
 const t=v.trim();
 if(!/^[+-]?\s*£?\s*(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(t))return NaN;
 return numeric(t.replace(/[£,\s]/g,""));
};
const parseHistory=raw=>{
  if(raw==null||raw==="")return {points:[],error:false,errorRows:[]};
  let rows=raw,lineNumbers=null;
  if(typeof raw==="string"){
    const text=raw.trim(); if(!text)return {points:[],error:false,errorRows:[]};
    if(text.startsWith("[")||text.startsWith("{")){try{rows=JSON.parse(text);}catch{return {points:[],error:true,errorRows:[]};}}
    else{
      // Split on the first separator only, so thousands separators in the amount survive.
      const lines=raw.split(/\r?\n/).map((line,i)=>[line,i+1]).filter(([line])=>line.trim());
      lineNumbers=lines.map(([,n])=>n);
      rows=lines.map(([line])=>{const m=line.match(/^\s*(\d{4}-\d{2}-\d{2})\s*(?:[,;\t]|\s)\s*(.*?)\s*$/);return m?[m[1],m[2]]:[line.trim()];});
    }
  }
  if(rows&&typeof rows==="object"&&!Array.isArray(rows))rows=Object.entries(rows);
  if(!Array.isArray(rows))return {points:[],error:true,errorRows:[]};
  const points=[],errorRows=[];
  rows.forEach((row,i)=>{
    if(!Array.isArray(row)||row.length!==2||!parseDateKey(row[0])||!Number.isFinite(parseAmount(row[1]))){errorRows.push(lineNumbers?lineNumbers[i]:i+1);return;}
    points.push({key:row[0],value:parseAmount(row[1]),source:"statement"});
  });
  return {points,error:errorRows.length>0,errorRows};
};
const ACCOUNT_FIELDS=[
 ["balance_entity","Account balance (£)",["sensor","input_number"],true],
 ["transactions_entity","Account Balance Events (optional)",["event","sensor"],false],
];
const REWARD_FIELDS=[
 ["points_entity","Octopoints balance",["sensor","input_number"],true],
 ["tokens_entity","Happy Hour tokens",["sensor","input_number"],false],
 ["legacy_hours_entity","Legacy Happy Hours estimate (optional)",["sensor","input_number"],false],
 ["saving_events_entity","Power Down / Saving Session events",["event","sensor"],false],
 ["power_events_entity","Power Up / Happy Hour events",["event","sensor"],false],
 ["electricity_spins_entity","Wheel of Fortune electricity spins (optional, auto-detected)",["sensor"],false],
 ["gas_spins_entity","Wheel of Fortune gas spins (optional, auto-detected)",["sensor"],false],
 ["scratchcard_entity","Scratchcard availability (optional, auto-detected)",["binary_sensor"],false],
];
const accountDefaults={title:"Octopus Account",balance_entity:"",transactions_entity:"",monthly_direct_debit:null,statement_history:""};
const rewardDefaults={title:"Octoplus Rewards",points_entity:"",tokens_entity:"",legacy_hours_entity:"",saving_events_entity:"",power_events_entity:"",electricity_spins_entity:"",gas_spins_entity:"",scratchcard_entity:""};
const accountId=id=>String(id??"").match(/^(?:sensor|event|binary_sensor)\.octopus_energy_(.+?)_(?:account_balance(?:_events)?|octoplus_(?:points|weekend_happy_hours|weekend_happy_hour_tokens|power_down_events|saving_session_events|power_up_events|free_electricity_session_events|scratchcard_available)|wheel_of_fortune_spins_(?:electricity|gas))$/)?.[1];
function autoConfig(states,kind){
  const keys=Object.keys(states||{}), accounts=new Set();
  for(const id of keys){
    const account=accountId(id);
    if(account)accounts.add(account);
  }
  const prefix=accounts.size===1?[...accounts][0]:null;
  const pick=(domain,suffix)=>prefix&&keys.includes(domain+".octopus_energy_"+prefix+"_"+suffix)?domain+".octopus_energy_"+prefix+"_"+suffix:"";
  if(kind===ACCOUNT)return {...accountDefaults,type:"custom:"+ACCOUNT,balance_entity:pick("sensor","account_balance"),transactions_entity:pick("event","account_balance_events")};
  return {...rewardDefaults,type:"custom:"+REWARDS,
    points_entity:pick("sensor","octoplus_points"),tokens_entity:pick("sensor","octoplus_weekend_happy_hour_tokens"),
    legacy_hours_entity:pick("sensor","octoplus_weekend_happy_hours"),
    saving_events_entity:pick("event","octoplus_power_down_events")||pick("event","octoplus_saving_session_events"),
    power_events_entity:pick("event","octoplus_power_up_events")||pick("event","octoplus_free_electricity_session_events"),
    electricity_spins_entity:pick("sensor","wheel_of_fortune_spins_electricity"),gas_spins_entity:pick("sensor","wheel_of_fortune_spins_gas"),scratchcard_entity:pick("binary_sensor","octoplus_scratchcard_available")};
}
// Pick the day's closing transaction: the one that no other same-day transaction follows.
// Transaction b follows a when |balance_after(b) - balance_after(a)| equals |amount(b)|.
// If the chain is ambiguous, keep the integration's newest-first order.
function endOfDay(group){
  if(group.length===1)return group[0];
  const follows=(b,a)=>{const amt=numeric(b.amount);return Number.isFinite(amt)&&Math.abs(Math.abs(numeric(b.balance_after)-numeric(a.balance_after))-Math.abs(amt))<0.005;};
  const tails=group.filter(t=>!group.some(o=>o!==t&&follows(o,t)));
  if(tails.length!==1)return group[0];
  const tail=tails[0],seen=new Set([tail]);let cur=tail;
  while(seen.size<group.length){
    const prev=group.filter(o=>!seen.has(o)&&follows(cur,o));
    if(prev.length!==1)return group[0];
    cur=prev[0];seen.add(cur);
  }
  return tail;
}
function deriveAccount(states,c,now=new Date(),tz){
  const balance=numeric(state(states,c.balance_entity)), dd=nonnegative(c.monthly_direct_debit);
  const manual=parseHistory(c.statement_history);
  const today=dateKey(now,tz);
  const dates=new Map();
  const tx=prop(states,c.transactions_entity);
  // The integration sorts transactions by posted date only, so the order within one day is not guaranteed.
  const txs=!unavailable(tx)&&Array.isArray(tx?.attributes?.transactions)?tx.attributes.transactions:[];
  const byDay=new Map();
  for(const t of txs){
    if(!today||!parseDateKey(t?.posted_date)||t.posted_date>today||!Number.isFinite(numeric(t.balance_after)))continue;
    if(!byDay.has(t.posted_date))byDay.set(t.posted_date,[]);
    byDay.get(t.posted_date).push(t);
  }
  for(const [key,group] of byDay){const t=endOfDay(group);dates.set(key,{key,value:numeric(t.balance_after),source:"transaction"});}
  // Manually entered statement snapshots take precedence on the same date.
  for(const p of manual.points)if(today&&p.key<=today)dates.set(p.key,p);
  if(today&&Number.isFinite(balance))dates.set(today,{key:today,value:balance,source:"live"});
  const points=[...dates.values()].sort((a,b)=>a.key.localeCompare(b.key));
  const status=!Number.isFinite(balance)?"AWAITING DATA":balance>0?"IN CREDIT":balance<0?"IN DEBIT":"BALANCED";
  return {balance,dd,annual:Number.isFinite(dd)?dd*12:NaN,points,status,historyError:manual.error,historyErrorRows:manual.errorRows,hasStatements:manual.points.length>0,hasTransactions:points.some(p=>p.source==="transaction"),live:Number.isFinite(balance)};
}
const timeValue=v=>{
  if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}T/.test(v))return NaN;
  return +new Date(v);
};
const realEvents=list=>list.filter(e=>e&&Number.isFinite(timeValue(e.start))&&Number.isFinite(timeValue(e.end))&&timeValue(e.end)>timeValue(e.start));
function nextEvent(list,now){
  return realEvents(list).filter(e=>timeValue(e.end)>+now).sort((a,b)=>{
    const active=x=>timeValue(x.start)<=+now?0:1;
    return active(a)-active(b)||timeValue(a.start)-timeValue(b.start);
  })[0]||null;
}
function wheelSpins(states,c){
  // Existing dashboards already select reward entities: keep automatic detection on that same account.
  const configured=new Set(REWARD_FIELDS.map(([key])=>accountId(c[key])).filter(Boolean));
  const discovered=new Set(Object.keys(states||{}).map(accountId).filter(Boolean));
  const accounts=configured.size?configured:discovered;
  const prefix=accounts.size===1?[...accounts][0]:null;
  const resolve=fuel=>{
    const explicit=c[fuel+"_spins_entity"];
    if(explicit)return explicit;
    const id=prefix?"sensor.octopus_energy_"+prefix+"_wheel_of_fortune_spins_"+fuel:"";
    return prop(states,id)?id:"";
  };
  const read=id=>{const n=nonnegative(state(states,id));return Number.isSafeInteger(n)?n:NaN;};
  const electricityId=resolve("electricity"),gasId=resolve("gas");
  const electricity=read(electricityId),gas=read(gasId);
  const autoScratch=prefix?"binary_sensor.octopus_energy_"+prefix+"_octoplus_scratchcard_available":"";
  const scratchId=c.scratchcard_entity||(prop(states,autoScratch)?autoScratch:"");
  const rawScratch=state(states,scratchId);
  const scratch=rawScratch==="on"?true:rawScratch==="off"?false:null;
  return {electricity,gas,electricityId,gasId,scratchId,scratch,visible:!!(electricityId||gasId||scratchId),total:Number.isFinite(electricity)&&Number.isFinite(gas)?electricity+gas:NaN};
}
// The integration's power up `events` list mixes two sources:
// - sessions joined through Octoplus (both regional Power Ups and booked Weekend Happy Hours),
//   which always have code null, and
// - the community free electricity feed (regional Power Ups), which has a string code.
// So code null alone does not mean a Weekend Happy Hour. A code-null session is treated as
// regional when it overlaps a coded feed session or falls on a weekday; otherwise it is a
// booked Weekend Happy Hour. Events with no code key at all stay unclassified.
const overlaps=(a,b)=>timeValue(a.start)<timeValue(b.end)&&timeValue(b.start)<timeValue(a.end);
const isWeekend=(e,tz)=>["Sat","Sun"].includes(fmt(new Date(e.start),{weekday:"short"},tz));
function classifyPowerUps(events,tz){
  const coded=events.filter(e=>typeof e.code==="string"&&e.code.trim()!=="");
  const happy=[],regional=[...coded];
  for(const e of events.filter(e=>e.code===null)){
    if(!isWeekend(e,tz)||coded.some(c=>overlaps(c,e)))regional.push(e);else happy.push(e);
  }
  return {happy,regional};
}
function deriveRewards(states,c,now=new Date(),tz){
  const points=nonnegative(state(states,c.points_entity));
  const hoursEntity=prop(states,c.legacy_hours_entity);
  const legacyHours=nonnegative(hoursEntity?.state);
  let tokens=nonnegative(state(states,c.tokens_entity));
  if(!Number.isFinite(tokens)&&!unavailable(hoursEntity))tokens=nonnegative(hoursEntity.attributes?.token_balance);
  const saving=prop(states,c.saving_events_entity), power=prop(states,c.power_events_entity);
  const savingAvailable=!unavailable(saving)&&Array.isArray(saving.attributes?.joined_events);
  const powerAvailable=!unavailable(power)&&Array.isArray(power.attributes?.events);
  const joined=savingAvailable?realEvents(saving.attributes.joined_events):[];
  const events=powerAvailable?realEvents(power.attributes.events):[];
  // Deduplicate repeated events using stable event id if available, otherwise timestamps.
  const uniq=list=>{const seen=new Set();return list.filter(e=>{const id=e.id!=null?"id:"+e.id:e.start+"|"+e.end+"|"+String(e.code);if(seen.has(id))return false;seen.add(id);return true;});};
  const monthly=uniq(joined).filter(e=>monthKey(new Date(e.start),tz)===monthKey(now,tz));
  const recorded=monthly.map(e=>nonnegative(e.rewarded_octopoints)).filter(Number.isFinite);
  const earned=savingAvailable?recorded.reduce((a,b)=>a+b,0):NaN;
  // Only sessions that have finished can be waiting for their reward.
  const pending=monthly.some(e=>timeValue(e.end)<=+now&&!Number.isFinite(nonnegative(e.rewarded_octopoints)));
  const {happy,regional}=classifyPowerUps(events,tz);
  return {points,tokens,legacyHours,wheel:wheelSpins(states,c),savingAvailable,powerAvailable,joinedCount:savingAvailable?monthly.length:NaN,earned,
    pending,
    saving:nextEvent(joined,now),
    happy:nextEvent(happy,now),
    regional:nextEvent(regional,now)};
}
function accountChart(data){
  const ps=data.points;if(!ps.length)return '<div class="empty">Add statement balances or select the recent transactions entity to see history.</div>';
  const W=600,H=185,L=48,R=15,T=14,B=28,plotW=W-L-R,plotH=H-T-B;
  const first=parseDateKey(ps[0].key),last=parseDateKey(ps.at(-1).key);
  const minDate=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth(),1)), maxDate=Math.max(+last,+minDate+86400000);
  const min=Math.min(0,...ps.map(p=>p.value)),max=Math.max(0,...ps.map(p=>p.value));
  const step=Math.max(50,Math.ceil((max-min)/6/50)*50);
  const yMin=Math.floor(min/step)*step,yMax=Math.max(yMin+step,Math.ceil(max/step)*step);
  const x=d=>L+((+d-+minDate)/(maxDate-+minDate))*plotW,y=v=>T+(yMax-v)/(yMax-yMin)*plotH,zero=y(0);
  const ticks=Math.min(10,Math.round((yMax-yMin)/step));
  const grid=Array.from({length:ticks+1},(_,i)=>{const v=yMin+i*step,yy=y(v);return `<line x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}" stroke="#fff" stroke-opacity="${v===0?.45:.08}" stroke-dasharray="${v===0?"4 3":"2 4"}"/><text x="${L-7}" y="${yy+4}" text-anchor="end" font-size="10" fill="${GREY}">${v<0?"-":""}£${Math.abs(v)}</text>`;}).join("");
  const months=(last.getUTCFullYear()-first.getUTCFullYear())*12+last.getUTCMonth()-first.getUTCMonth()+1;
  const monthStep=Math.max(1,Math.ceil(months/10));let labels="";
  for(let i=0;i<months;i+=monthStep){
    const date=new Date(Date.UTC(minDate.getUTCFullYear(),minDate.getUTCMonth()+i,1));
    const label=fmt(date,{month:"short",...(months>12?{year:"2-digit"}:{})},"UTC");
    labels+=`<text x="${x(date)}" y="${H-7}" text-anchor="middle" font-size="10" fill="${GREY}">${ESC(label)}</text>`;
  }
  let lines="";
  const segment=(a,b,col)=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col}" stroke-width="2.5" stroke-linecap="round"/><path d="M ${a[0]} ${zero} L ${a[0]} ${a[1]} L ${b[0]} ${b[1]} L ${b[0]} ${zero} Z" fill="${col}" fill-opacity=".11"/>`;
  for(let i=1;i<ps.length;i++){
    const a=ps[i-1],b=ps[i],p=[x(parseDateKey(a.key)),y(a.value)],q=[x(parseDateKey(b.key)),y(b.value)];
    if(a.value*b.value<0){const r=[p[0]+(q[0]-p[0])*(-a.value/(b.value-a.value)),zero];lines+=segment(p,r,a.value<0?RED:GREEN)+segment(r,q,b.value<0?RED:GREEN);}
    else lines+=segment(p,q,a.value<0||b.value<0?RED:GREEN);
  }
  const dots=ps.map(p=>`<circle cx="${x(parseDateKey(p.key))}" cy="${y(p.value)}" r="${p.source==="live"?4.5:3}" fill="${p.value<0?RED:GREEN}" stroke="${p.source==="live"?"#fff":"none"}" stroke-width="1.2"><title>${ESC(fmt(parseDateKey(p.key),{day:"numeric",month:"short",year:"numeric"},"UTC"))} · ${pounds(p.value)} · ${p.source==="live"?"Latest reported balance":p.source==="statement"?"Statement":"Transaction"}</title></circle>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" class="balance-chart" role="img" aria-label="Account balance history in pounds, positive for credit and negative for debit">${grid}${lines}${dots}${labels}</svg>`;
}
const STYLE=`
:host{display:block;font-family:var(--primary-font-family,Roboto,Arial,sans-serif)}
*{box-sizing:border-box}
ha-card{display:block;overflow:hidden;background:radial-gradient(circle at top left,rgba(255,90,165,.15) 0%,rgba(20,26,46,.96) 38%,rgba(8,12,24,.98) 100%);border-radius:18px;padding:16px;border:1px solid rgba(255,90,165,.35);border-top:3px solid rgba(255,90,165,.65);box-shadow:0 0 18px rgba(255,90,165,.1);color:#c7b8d8;container-type:inline-size}
ha-card.rewards{padding:14px;background:radial-gradient(circle at top left,rgba(255,0,126,.15) 0%,rgba(20,26,46,.96) 38%,rgba(8,12,24,.98) 100%);border-color:rgba(255,0,126,.45);border-top-color:rgba(255,0,126,.65)}
.header{display:flex;align-items:center;gap:8px;color:#ff79b8;font-size:23px;font-weight:800;margin-bottom:14px}
.header ha-icon{width:23px;height:23px;--mdc-icon-size:23px;flex:none}
.account-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}
.account-grid>div{min-width:0}.account-grid>div+div{border-left:1px solid rgba(255,255,255,.12);padding-left:14px}
.label{font-size:12px;font-weight:600;color:#c7b8d8}.big{font-size:30px;font-weight:800;color:white;margin-top:3px;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.detail{font-size:11px;color:#9aa0a6;margin-top:6px}.balance-status{display:inline-block;margin-top:5px;padding:3px 8px;border-radius:6px;font-size:10px;font-weight:800;color:var(--status);background:color-mix(in srgb,var(--status) 9%,transparent);border:1px solid color-mix(in srgb,var(--status) 27%,transparent)}
.divider{border-top:1px solid rgba(255,255,255,.10);margin:14px 0 12px}
.chart-title{margin-bottom:5px}.balance-chart{display:block;width:100%;height:auto;max-height:190px;overflow:visible}.chart-note{display:flex;justify-content:space-between;gap:8px;font-size:10px;color:#9aa0a6;margin-top:2px;flex-wrap:wrap}
.empty,.warning{font-size:12px;color:#c7b8d8;padding:12px 0}.warning{color:#f28b82}
.metric-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.metric{background:radial-gradient(circle at top left,rgba(255,90,165,.13),rgba(15,19,34,.98) 85%);border:1px solid rgba(255,90,165,.45);border-radius:12px;padding:9px 5px;text-align:center;min-width:0}
.metric ha-icon{width:19px;height:19px;--mdc-icon-size:19px;color:#ff79b8}
.metric-value{font-size:26px;line-height:30px;font-weight:800;color:#ff79b8;margin-top:3px;overflow-wrap:anywhere}
.metric-label{font-size:11px;font-weight:600;color:#d8bfd2;margin-top:4px}.metric-detail{font-size:10px;color:#9aa0a6;margin-top:3px}
.event-row{display:grid;grid-template-columns:22px minmax(0,1fr) auto;align-items:center;gap:8px;padding:10px;margin-top:7px;border-radius:12px;border:1px solid color-mix(in srgb,var(--event-color) 21%,transparent);background:rgba(20,26,46,.85)}
.event-row ha-icon{width:20px;height:20px;--mdc-icon-size:20px;color:var(--event-color)}.event-name{font-size:14px;font-weight:700;color:var(--event-color)}.event-detail{font-size:11px;line-height:15px;color:#b8bfc9;margin-top:3px}.event-status{font-size:10px;font-weight:800;color:var(--event-status);white-space:nowrap}
.bonus-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-top:7px}
.bonus{display:flex;align-items:center;justify-content:center;gap:8px;min-width:0;padding:10px 5px;border:1px solid rgba(255,255,255,.14);border-radius:12px;background:rgba(20,26,46,.85);color:#aeb2bf;text-align:center;text-decoration:none}
.bonus ha-icon{flex:none;width:20px;height:20px;--mdc-icon-size:20px}
.bonus-label{font-size:13px;font-weight:700}
.bonus-detail{font-size:11px;line-height:15px;margin-top:3px}
.bonus-active{color:#ff79b8;border-color:rgba(255,90,165,.42)}
a.bonus:hover,a.bonus:focus-visible{outline:2px solid #ff79b8;outline-offset:2px}
@container(max-width:350px){.bonus{gap:4px}.bonus-label{font-size:12px}.bonus-detail{font-size:10px}}
.more{border:0;background:none;color:inherit;text-align:left;padding:0;width:100%;font:inherit;cursor:pointer}.more:focus-visible{outline:2px solid #ff79b8;outline-offset:3px;border-radius:3px}
@container(max-width:350px){.big{font-size:clamp(21px,8cqw,30px)}.metric-value{font-size:23px}.event-row{gap:6px;padding:9px}.event-name{font-size:13px}.event-status{font-size:9px}.balance-chart{max-height:none}}
@container(max-width:260px){.account-grid{grid-template-columns:1fr}.account-grid>div+div{padding:10px 0 0;border-left:0;border-top:1px solid rgba(255,255,255,.12)}.event-row{grid-template-columns:20px minmax(0,1fr)}.event-status{grid-column:2}}
`;
const header=(icon,title)=>`<div class="header"><ha-icon icon="${icon}"></ha-icon><span>${ESC(title)}</span></div>`;
const metric=(icon,value,label,detail)=>`<div class="metric"><ha-icon icon="${icon}"></ha-icon><div class="metric-value">${ESC(value)}</div><div class="metric-label">${ESC(label)}</div>${detail?`<div class="metric-detail">${ESC(detail)}</div>`:""}</div>`;
function wheelRow(w){
  if(!w.visible)return "";
  const total=Number.isFinite(w.total)?count(w.total)+(w.total===1?" spin available":" spins available"):"Total unavailable";
  const parts=[w.electricityId?"Electricity: "+count(w.electricity):"",w.gasId?"Gas: "+count(w.gas):""].filter(Boolean).join(" · ");
  const tile=(label,icon,detail,secondary,active)=>{
    const tag=active?"a":"div";
    const attrs=active?' href="https://octopus.energy/dashboard/" target="_blank" rel="noopener noreferrer" aria-label="'+label+' — open Octopus account"':"";
    return `<${tag} class="bonus${active?" bonus-active":""}"${attrs}><ha-icon icon="${icon}"></ha-icon><div><div class="bonus-label">${label}</div><div class="bonus-detail">${detail}</div>${secondary?`<div class="bonus-detail">${secondary}</div>`:""}</div></${tag}>`;
  };
  const wheel=w.electricityId||w.gasId?tile("Spin the Wheel","mdi:star-circle-outline",parts,total,w.electricity>0||w.gas>0):"";
  const scratch=w.scratchId?tile("Scratchcard","mdi:ticket-outline",w.scratch===true?"Available now":w.scratch===false?"None available":"Unavailable","",w.scratch===true):"";
  return `<section class="bonus-grid" aria-label="Octoplus rewards availability">${wheel}${scratch}</section>`;
}
function eventRow(name,icon,colour,event,available,empty,kind,now,tz){
  let status=available?"NO SESSION":"NO DATA",detail=available?empty:"Awaiting Octopus data",statusColour=GREY,extra="";
  if(event){
    const start=new Date(event.start),end=new Date(event.end),active=now>=start&&now<end;
    status=active?"LIVE NOW":"UPCOMING";statusColour=colour;
    const day=fmt(start,{weekday:"short",day:"numeric",month:"short"},tz),time=d=>fmt(d,{hour:"2-digit",minute:"2-digit",hourCycle:"h23"},tz);
    detail=day+" · "+time(start)+"–"+(dateKey(start,tz)!==dateKey(end,tz)?fmt(end,{day:"numeric",month:"short"},tz)+" ":"")+time(end);
    if(kind==="saving"){const pts=nonnegative(event.octopoints_per_kwh);if(Number.isFinite(pts))extra=count(pts)+" pts/kWh · "+(pts/8).toFixed(1)+"p/kWh";}
    if(kind==="happy")extra="0p/kWh event";
  }
  return `<div class="event-row" style="--event-color:${colour};--event-status:${statusColour}"><ha-icon icon="${icon}"></ha-icon><div><div class="event-name">${ESC(name)}</div><div class="event-detail">${ESC(detail)}</div>${extra?`<div class="event-detail">${ESC(extra)}</div>`:""}</div><div class="event-status">${status}</div></div>`;
}
class BaseCard extends HTMLElement{
 constructor(){super();this.attachShadow({mode:"open"});}
 setConfig(c){this._config={...this.constructor.defaults,...c};this.render();}
 // Home Assistant sets hass on every state change in the whole system. Re-rendering each time
 // rebuilt the shadow DOM, hid chart tooltips and dropped keyboard focus, so only re-render
 // when a selected entity's state object or the time zone changed.
 set hass(h){const old=this._hass;this._hass=h;if(this.needsRender(old,h))this.render();}
 needsRender(old,h){
  if(!old||!this._rendered)return true;
  if(old.config?.time_zone!==h?.config?.time_zone)return true;
  return this.constructor.fields.some(([k])=>{const id=this._config?.[k];return id&&old.states?.[id]!==h?.states?.[id];});
 }
 connectedCallback(){this.render();}
 _setMarkup(markup){
  if(this._lastMarkup===markup)return false;
  this.shadowRoot.innerHTML=markup;
  this._lastMarkup=markup;
  return true;
 }
 getGridOptions(){return {columns:12,rows:"auto",min_columns:6};}
 moreInfo(id){if(!id||!prop(this._hass.states,id))return;this.dispatchEvent(new CustomEvent("hass-more-info",{detail:{entityId:id},bubbles:true,composed:true}));}
}
class AccountCard extends BaseCard{
 static defaults=accountDefaults;static fields=ACCOUNT_FIELDS;static getStubConfig(h){return autoConfig(h?.states,ACCOUNT);}
 static getConfigElement(){return document.createElement(ACCOUNT+"-editor");}
 getCardSize(){return 4;}
 // The live balance is plotted on today's date, so also redraw when the day changes.
 needsRender(old,h){return super.needsRender(old,h)||dateKey(new Date(),h?.config?.time_zone)!==this._day;}
 render(){
  if(!this._config||!this._hass)return;
  const c=this._config,d=deriveAccount(this._hass.states,c,new Date(),this._hass.config?.time_zone);
  this._day=dateKey(new Date(),this._hass.config?.time_zone);this._rendered=true;
  const color=!Number.isFinite(d.balance)?GREY:d.balance<0?RED:GREEN;
  const account=`<div class="label">Account Balance</div><div class="big" style="color:${color}">${pounds(Math.abs(d.balance))}</div><div class="balance-status" style="--status:${color}">${d.status}</div>`;
  const balanceControl=prop(this._hass.states,c.balance_entity)?`<button class="more" aria-label="Account balance more information">${account}</button>`:account;
  const source=d.hasStatements&&d.hasTransactions?"Statement and transaction balances":d.hasStatements?"Statement balances":d.hasTransactions?"Recent transaction balances":"Reported balance";
  const changed=this._setMarkup(`<style>${STYLE}</style><ha-card>${header("mdi:wallet-outline",c.title||accountDefaults.title)}<div class="account-grid"><div>${balanceControl}</div><div><div class="label">Monthly Direct Debit</div><div class="big">${pounds(d.dd)}</div><div class="detail">${Number.isFinite(d.annual)?pounds(d.annual)+" annually":"Enter amount in card editor"}</div></div></div><div class="divider"></div><div class="label chart-title">Account Balance History</div>${d.historyError?`<div class="warning">${d.historyErrorRows.length?"Couldn't read statement row"+(d.historyErrorRows.length>1?"s ":" ")+d.historyErrorRows.join(", ")+".":"Couldn't read the statement history."} Use YYYY-MM-DD, amount (for example 2026-01-15, -50.00).</div>`:""}${accountChart(d)}<div class="chart-note"><span>${source}</span><span style="color:${d.live?color:GREY}">${d.live?"● Latest reported balance":"Awaiting balance data"}</span></div></ha-card>`);
  if(changed)this.shadowRoot.querySelector("button.more")?.addEventListener("click",()=>this.moreInfo(this._config.balance_entity));
 }
}
class RewardsCard extends BaseCard{
 static defaults=rewardDefaults;static fields=REWARD_FIELDS;static getStubConfig(h){return autoConfig(h?.states,REWARDS);}
 static getConfigElement(){return document.createElement(REWARDS+"-editor");}
 getCardSize(){return 6;}
 needsRender(old,h){
  if(super.needsRender(old,h))return true;
  const before=wheelSpins(old.states,this._config||{}),after=wheelSpins(h.states,this._config||{});
  return Object.keys(after).some(k=>!Object.is(before[k],after[k]));
 }
 connectedCallback(){super.connectedCallback();if(!this._timer)this._timer=setInterval(()=>this.render(),30000);}
 disconnectedCallback(){if(this._timer){clearInterval(this._timer);this._timer=null;}}
 render(){
  if(!this._config||!this._hass)return;
  const c=this._config,now=new Date(),tz=this._hass.config?.time_zone,d=deriveRewards(this._hass.states,c,now,tz);
  this._rendered=true;
  const tokenDetail=Number.isFinite(d.legacyHours)?count(d.legacyHours)+" at 2 tokens/session (estimate)":"Token cost varies by event";
  this._setMarkup(`<style>${STYLE}</style><ha-card class="rewards">${header("mdi:gift-outline",c.title||rewardDefaults.title)}<div class="metric-grid">${metric("mdi:ticket-confirmation-outline",count(d.tokens),"Happy Hour Tokens",tokenDetail)}${metric("mdi:cash-multiple",count(d.points),"Octopoints Balance",Number.isFinite(d.points)?pounds(d.points/800)+" equivalent":"")}${metric("mdi:lightning-bolt-outline",count(d.joinedCount),"Saving Sessions","Joined this month")}${metric("mdi:medal-outline",count(d.earned),"Points Earned",d.pending?"Reported this month · pending":"Reported this month")}</div>${eventRow("Saving Sessions","mdi:lightning-bolt-outline",PINK,d.saving,d.savingAvailable,"No joined Saving Session scheduled","saving",now,tz)}${eventRow("Weekend Happy Hour","mdi:power-plug-outline",GREEN,d.happy,d.powerAvailable,"No free hour booked","happy",now,tz)}${eventRow("Regional Power Up","mdi:battery-charging-outline",BLUE,d.regional,d.powerAvailable,"No regional Power Up scheduled","regional",now,tz)}${wheelRow(d.wheel)}</ha-card>`);
 }
}
class Editor extends HTMLElement{
 constructor(){super();this.attachShadow({mode:"open"});this._search={};}
 // Home Assistant echoes each config-changed back through setConfig. Skip rebuilding the form for
 // that echo so focus stays on the control the user just changed.
 setConfig(c){const next={...this.constructor.defaults,...c},echo=this._sent!==undefined&&JSON.stringify(next)===this._sent;this._config=next;if(!echo||!this.shadowRoot.children.length)this.render();}
 set hass(h){const old=Object.keys(this._hass?.states||{}).join("|");this._hass=h;if(old!==Object.keys(h?.states||{}).join("|")||!this.shadowRoot.children.length)this.render();}
 connectedCallback(){this.render();}
 update(k,v){this._config={...this._config,[k]:v,type:"custom:"+this.constructor.kind};this._sent=JSON.stringify(this._config);this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:{...this._config}},bubbles:true,composed:true}));}
 options(key,domains,search=""){
  const selected=this._config[key]||"",q=search.trim().toLowerCase(),entities=Object.entries(this._hass?.states||{}).filter(([id,e])=>domains.includes(id.split(".")[0])&&(!q||(id+" "+(e.attributes?.friendly_name||"")).toLowerCase().includes(q))).sort(([a],[b])=>a.localeCompare(b));
  if(selected&&!entities.some(([id])=>id===selected))entities.unshift([selected,this._hass?.states[selected]]);
  return `<option value="" ${!selected?"selected":""}>Select an entity…</option>`+entities.map(([id,e])=>`<option value="${ESC(id)}" ${id===selected?"selected":""}>${ESC(e?.attributes?.friendly_name?e.attributes.friendly_name+" ("+id+")":id)}</option>`).join("");
 }
 render(){
  if(!this._config)return;
  const c=this._config,fields=this.constructor.fields;
  const pickers=fields.map(([k,label,domains,req])=>`<div class="field"><label for="select-${k}">${ESC(label)}${req?" (required)":""}</label><input data-search="${k}" aria-label="Search ${ESC(label)}" placeholder="Search entity ID or friendly name" value="${ESC(this._search[k]||"")}"><select id="select-${k}" data-key="${k}">${this.options(k,domains,this._search[k])}</select>${k==="transactions_entity"?'<p>Optional: enable Account Balance Events in the Octopus Energy integration (disabled by default). It provides up to 10 recent transactions. Leave blank if unavailable.</p>':""}</div>`).join("");
  const isAccount=this.constructor.kind===ACCOUNT;
  const history=typeof c.statement_history==="string"?c.statement_history:JSON.stringify(c.statement_history||[]);
  this.shadowRoot.innerHTML=`<style>:host{display:block;color:var(--primary-text-color);font-family:var(--primary-font-family,Roboto,sans-serif)}.field{display:grid;gap:6px;margin-bottom:14px}label{font-weight:600;font-size:14px}input,select,textarea{box-sizing:border-box;width:100%;min-width:0;background:var(--card-background-color,var(--primary-background-color,#fff));color:var(--primary-text-color,#222);border:1px solid var(--divider-color,#888);border-radius:6px;padding:10px;font:inherit}textarea{resize:vertical}p{font-size:12px;color:var(--secondary-text-color);margin:0 0 12px}</style><div class="field"><label for="title">Card title</label><input id="title" data-text="title" value="${ESC(c.title)}"></div><p>Search for a sensor or helper and select it in the dropdown. Select entities from the same Octopus account.</p>${pickers}${isAccount?`<div class="field"><label for="dd">Add direct debit amount here (£ per month)</label><input id="dd" type="number" min="0" step="0.01" placeholder="Enter monthly payment" value="${Number.isFinite(nonnegative(c.monthly_direct_debit))?ESC(c.monthly_direct_debit):""}"></div><div class="field"><label for="history">Statement balance history (optional)</label><textarea id="history" rows="5" data-text="statement_history" placeholder="YYYY-MM-DD, amount&#10;2026-01-15, -50.00&#10;2026-02-15, 25.00">${ESC(history)}</textarea><p>Enter dates and signed balances in GBP, one per line. Positive is credit, negative is debit. The latest reported balance is added automatically. History is stored in your dashboard configuration; this card does not send it elsewhere.</p></div>`:'<p>Prefer the newer Power Down event entity. Older Saving Session events are also supported. The legacy Happy Hours count is only a two-token estimate; actual booking costs vary.</p>'}`;
  for(const e of this.shadowRoot.querySelectorAll("[data-search]"))e.addEventListener("input",()=>{const k=e.dataset.search;this._search[k]=e.value;this.shadowRoot.querySelector("#select-"+k).innerHTML=this.options(k,fields.find(f=>f[0]===k)[2],e.value);});
  for(const e of this.shadowRoot.querySelectorAll("select[data-key]"))e.addEventListener("change",()=>this.update(e.dataset.key,e.value));
  for(const e of this.shadowRoot.querySelectorAll("[data-text]"))e.addEventListener("change",()=>this.update(e.dataset.text,e.value));
  this.shadowRoot.querySelector("#dd")?.addEventListener("change",e=>{const n=nonnegative(e.target.value);this.update("monthly_direct_debit",Number.isFinite(n)?n:null);});
 }
}
class AccountEditor extends Editor{static defaults=accountDefaults;static kind=ACCOUNT;static fields=ACCOUNT_FIELDS;}
class RewardsEditor extends Editor{static defaults=rewardDefaults;static kind=REWARDS;static fields=REWARD_FIELDS;}
for(const [tag,cls] of [[ACCOUNT,AccountCard],[REWARDS,RewardsCard],[ACCOUNT+"-editor",AccountEditor],[REWARDS+"-editor",RewardsEditor]])if(!customElements.get(tag))customElements.define(tag,cls);
window.customCards=window.customCards||[];
for(const item of [{type:ACCOUNT,name:"Octopus Account",description:"Account balance, direct debit and balance history.",preview:true},{type:REWARDS,name:"Octoplus Rewards",description:"Octopoints, Happy Hour tokens, energy events and Wheel of Fortune spins.",preview:true}])if(!window.customCards.some(c=>c.type===item.type))window.customCards.push(item);
if(typeof module!=="undefined"&&module.exports)module.exports={deriveAccount,deriveRewards,parseHistory,parseAmount,autoConfig,nextEvent,classifyPowerUps,endOfDay,dateKey,monthKey,accountChart,numeric};
})();
