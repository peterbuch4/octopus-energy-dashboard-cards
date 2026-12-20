const assert=require("node:assert/strict");
global.HTMLElement=class{};global.customElements={get:()=>undefined,define:()=>{}};global.window={};
const {deriveAccount,deriveRewards,parseHistory,parseAmount,autoConfig,nextEvent,classifyPowerUps,endOfDay,dateKey,monthKey,accountChart,numeric}=require("../octopus-energy-dashboard-cards.js");
const state=(v,a={})=>({state:v,attributes:a});
const now=new Date("2026-12-19T12:00:00Z"),zone="Europe/London";
let cfg={balance_entity:"sensor.balance",transactions_entity:"event.transactions",monthly_direct_debit:60,statement_history:"2026-08-15, -50\n2026-09-15, 25.45\n2026-11-15, 100\n2026-12-20, 999"};
const states={"sensor.balance":state("200.10"),"event.transactions":state("2026-12-19T11:00:00Z",{transactions:[{posted_date:"2026-12-18",balance_after:150},{posted_date:"2026-12-18",balance_after:100},{posted_date:"2026-11-15",balance_after:200},{posted_date:"2026-12-12",balance_after:null}]})};
let d=deriveAccount(states,cfg,now,zone);
assert.equal(d.balance,200.10);assert.equal(d.status,"IN CREDIT");assert.equal(d.annual,720);assert.equal(d.dd,60);
assert.deepEqual(d.points.map(p=>p.value),[-50,25.45,100,150,200.10]);
assert.equal(d.points.at(-1).source,"live");
assert.equal(d.points[2].source,"statement");
assert.ok(accountChart(d).includes("#f28b82"));assert.ok(accountChart(d).includes("#81c995"));
d=deriveAccount({"sensor.balance":state("-10")},{...cfg,statement_history:"",monthly_direct_debit:""},now,zone);
assert.equal(d.status,"IN DEBIT");assert.ok(Number.isNaN(d.annual));assert.equal(d.points.length,1);
d=deriveAccount({"sensor.balance":state("0")},{...cfg,statement_history:"",monthly_direct_debit:0},now,zone);
assert.equal(d.status,"BALANCED");assert.equal(d.annual,0);
d=deriveAccount({"sensor.balance":state("unavailable")},{...cfg,statement_history:"invalid"},now,zone);
assert.equal(d.status,"AWAITING DATA");assert.equal(d.points.length,0);assert.ok(d.historyError);
assert.ok(parseHistory("2026-02-30, 12").error);assert.ok(parseHistory("2026-03-01, ").error);
assert.deepEqual(parseHistory('{"2026-03-01":-12.25}').points,[{key:"2026-03-01",value:-12.25,source:"statement"}]);
assert.ok(Number.isNaN(numeric(null)));assert.ok(Number.isNaN(numeric(false)));assert.ok(Number.isNaN(numeric("")));
const saving={start:"2026-12-19T10:00:00Z",end:"2026-12-19T13:00:00Z",octopoints_per_kwh:800,rewarded_octopoints:null,id:1};
const upcoming={start:"2026-12-22T17:00:00Z",end:"2026-12-22T18:00:00Z",id:2};
const past={start:"2026-12-10T17:00:00Z",end:"2026-12-10T18:00:00Z",rewarded_octopoints:320,id:3};
const old={start:"2026-11-10T17:00:00Z",end:"2026-11-10T18:00:00Z",rewarded_octopoints:999,id:4};
const happy={start:"2026-12-20T13:00:00Z",end:"2026-12-20T14:00:00Z",code:null};
const regional={start:"2026-12-21T13:00:00Z",end:"2026-12-21T14:00:00Z",code:"regional"};
const rewards={points_entity:"sensor.points",tokens_entity:"sensor.tokens",legacy_hours_entity:"sensor.legacy",saving_events_entity:"event.saving",power_events_entity:"event.power"};
const rs={"sensor.points":state("1200"),"sensor.tokens":state("8"),"sensor.legacy":state("4",{token_balance:8}),"event.saving":state("2026-12-19T10:00:00Z",{joined_events:[upcoming,past,old,saving,past]}),"event.power":state("2026-12-19T10:00:00Z",{events:[regional,happy,{...regional,code:undefined}],available_events:[{...happy,start:"2026-12-19T12:00:00Z"}]})};
let r=deriveRewards(rs,rewards,now,zone);
assert.equal(r.points,1200);assert.equal(r.tokens,8);assert.equal(r.legacyHours,4);assert.equal(r.joinedCount,3);assert.equal(r.earned,320);
// The only unrewarded session is still running, so nothing is pending yet.
assert.equal(r.pending,false);
{const ended=deriveRewards({...rs,"event.saving":state("x",{joined_events:[past,{...saving,id:9,start:"2026-12-18T10:00:00Z",end:"2026-12-18T11:00:00Z"}]})},rewards,now,zone);assert.equal(ended.pending,true);}
assert.equal(r.saving,saving);assert.equal(r.happy,happy);assert.equal(r.regional,regional);
r=deriveRewards({...rs,"sensor.tokens":state("unavailable"),"sensor.legacy":state("4",{token_balance:7})},rewards,now,zone);assert.equal(r.tokens,7);
r=deriveRewards({"event.saving":state("unavailable",{joined_events:[]})},rewards,now,zone);assert.equal(r.savingAvailable,false);assert.ok(Number.isNaN(r.earned));
r=deriveRewards({"event.saving":state("2026-12-19T00:00:00Z",{joined_events:[]})},rewards,now,zone);assert.equal(r.savingAvailable,true);assert.equal(r.earned,0);
assert.equal(nextEvent([{start:"2026-12-18T00:00:00Z",end:"2026-12-17T00:00:00Z"},upcoming,saving],now),saving);
assert.equal(monthKey(new Date("2026-06-30T23:30:00Z"),zone),"2026-07");
const a={"sensor.octopus_energy_a_example_account_balance":{},"sensor.octopus_energy_a_example_octoplus_points":{},"event.octopus_energy_a_example_octoplus_saving_session_events":{},"event.octopus_energy_a_example_octoplus_power_down_events":{},"event.octopus_energy_a_example_octoplus_power_up_events":{}};
assert.equal(autoConfig(a,"octopus-account-card").balance_entity,"sensor.octopus_energy_a_example_account_balance");
assert.equal(autoConfig(a,"octoplus-rewards-card").saving_events_entity,"event.octopus_energy_a_example_octoplus_power_down_events");
assert.equal(autoConfig({...a,"sensor.octopus_energy_a_other_account_balance":{}},"octopus-account-card").balance_entity,"");
delete a["event.octopus_energy_a_example_octoplus_power_down_events"];
assert.equal(autoConfig(a,"octoplus-rewards-card").saving_events_entity,"event.octopus_energy_a_example_octoplus_saving_session_events");
// Joined regional Power Ups come through with code null, like booked Weekend Happy Hours.
const joinedRegionalWeekday={id:"77",code:null,start:"2026-12-21T13:00:00+00:00",end:"2026-12-21T14:00:00+00:00"};
const joinedRegionalWeekend={id:"78",code:null,start:"2026-12-26T13:00:00+00:00",end:"2026-12-26T14:00:00+00:00"};
const feedWeekend={id:"f1",code:"FREE-1",start:"2026-12-26T13:00:00+00:00",end:"2026-12-26T14:00:00+00:00"};
let pu=classifyPowerUps([joinedRegionalWeekday,joinedRegionalWeekend,feedWeekend,happy],zone);
assert.deepEqual(pu.happy,[happy]);
assert.deepEqual(pu.regional.map(e=>e.id).sort(),["77","78","f1"]);
r=deriveRewards({"event.power":state("x",{events:[joinedRegionalWeekday]})},{power_events_entity:"event.power"},now,zone);
assert.equal(r.happy,null);assert.equal(r.regional,joinedRegionalWeekday);
// Same-day transactions: choose the closing balance even when the API lists them out of order.
const sameDay=[{posted_date:"2026-12-18",amount:60,balance_after:90},{posted_date:"2026-12-18",amount:20,balance_after:150},{posted_date:"2026-12-18",amount:30,balance_after:170}];
// 170 -> 150 (charge 20) -> 90 (charge 60): 90 is the day's closing balance.
assert.equal(endOfDay(sameDay).balance_after,90);
assert.equal(endOfDay([sameDay[1],sameDay[0],sameDay[2]]).balance_after,90);
d=deriveAccount({"event.transactions":state("x",{transactions:[sameDay[1],sameDay[0],sameDay[2]]})},{transactions_entity:"event.transactions"},now,zone);
assert.equal(d.points.find(p=>p.key==="2026-12-18").value,90);
// Ambiguous chains keep the integration's order.
assert.equal(endOfDay([{amount:50,balance_after:150},{amount:50,balance_after:100}]).balance_after,150);
// Statement amounts people commonly type.
assert.deepEqual(parseHistory("2026-01-15, £25.00\n2026-02-15, -£1,234.50\n2026-03-15\t12").points.map(p=>p.value),[25,-1234.5,12]);
assert.ok(Number.isNaN(parseAmount("25,00")));
const bad=parseHistory("2026-01-15, 10\n\n15/02/2026, 5\n2026-03-15, x");
assert.deepEqual(bad.errorRows,[3,4]);assert.deepEqual(bad.points.map(p=>p.value),[10]);
// Invalid dates no longer recurse forever.
assert.equal(dateKey(new Date("x"),zone),null);assert.equal(dateKey(new Date("2026-06-30T23:30:00Z"),"Not/AZone"),"2026-06-30");
console.log("Account, balance history, direct debit, reward events, migration fallback and multi-account tests passed.");
