"use strict";
const dims=['团队履约','技术实测','重复性','工艺资源','客户验证','经济与资金','知识产权','合规治理'];
const guide=['分工、可用人月、同类交付、替补能力。只看与任务有关的履历与承诺。','目标与实测分列。核对方法、量纲、阈值方向、测试工况和原始记录。','独立批次、取样位置、复测分布和异常剔除依据。','材料相容、设备参数、连续窗口、维护、换料和外协能力。','目标场景、收样签收、实机试验、认证及订单分别核实。','核建设期到账、成本分母、可售面积、售价与营收。','发明权属、许可范围、质押状态、转让及共有约定。','核主体代码、同案角色、履行状态、许可与已获专项任务。'];
const strength=[1.6,2.35,1.85,1.9,1.55,1.7,1.45,1.4];
const rank=['不利','缺证','支持'];
const stages=['申报与初筛','立项评估','方案与立项','实施与管控','验收转化'];
const stepNames=['受理','立项评估','立项评审','任务会签','试验准备','制样','指标复核','工艺放大','稳定性','综合复核','移交验收','转化跟踪'];
const byStage=m=>[0,0,1,2,2,3,3,3,3,3,3,4,4][m];
const roles=['项目经理','技术评委','产业评委','投资评委','授权主任'];
const gates=['技术成熟度与前期数据','知识产权权属与处置权','同内容市级资助排查','材料核实及诚信承诺','团队履约与转化安排','样件交付与实测记录','实施主体或设立方案','建设期资金覆盖'];
const criteria={I:[['技术创新性','技术可行性','市场潜力','团队能力','验证必要性'],[20,30,25,15,10],[1,2]],II:[['技术指标与成熟度','工程化与产能方案','市场与客户验证','经济性与资金','团队与组织','知识产权与合规'],[25,20,20,15,10,10],[0,2]]};
function grade(t,v){
const [names,w,key]=criteria[t], pts=v.map(row=>Array.isArray(row)&&row.length===w.length&&row.every(x=>Number.isFinite(x)&&x>=0&&x<=10&&x*2%1===0)?row.reduce((a,x,j)=>a+Math.round(x*w[j]),0):null);
if(pts.length!==3||!pts.every(x=>x!==null))return {label:'待评',msg:'须收齐技术、产业、投资三份有效票。缺票不计零分。',pts};
const tot=pts.reduce((a,b)=>a+b,0),spread=Math.max(...pts)-Math.min(...pts),av=names.map((_,i)=>v.reduce((a,r)=>a+r[i],0));
const ok=key.every(i=>av[i]>=21);
return {label:spread>200?'待复议':tot>=2400&&ok?'A':tot>=1950?'B':'C',pts,mean:(tot/30).toFixed(2),range:(spread/10).toFixed(1),av,msg:key.map(i=>names[i]+' '+(av[i]/3).toFixed(2)).join(' · ')+(spread>200?'。极差大于 20，冻结定级，请主任指定外部复议。':tot>=2400&&!ok?'。关键维度未达 7，最高为 B。':'。')}}
function ruling(c){
if(c.dec)return {...c.dec,locked:true};
let g=c.gates||[];
if(g.includes('否决'))return{label:'C',msg:'已登记明确否决依据，停止后续打分。'};
if(!c.verified||g.length!==(c.track==='I'?5:8)||!g.every(x=>x==='通过'))return {label:'待补',msg:'确认轨道与资格后开启独立评审。'};
return grade(c.track,[1,2,3].map(i=>c.votes?.[i]?.v))}
function calc(c,prior=50,factors=strength,override=null){
let used=new Set();let logit=Math.log(prior/(100-prior)),points=[prior];
let ds=dims.map((name,i)=>{
let rows=c.facts.filter(f=>f.dim===i&&!f.closed),kinds=new Set(rows.map(f=>f.kind)),conf=kinds.has('bad')&&kinds.has('good');
let picked=c.picks?.[i],level=override?.[i]??picked?.level??0;
let atom=picked?.atom;if(!override&&level&&atom){if(used.has(atom))level=0;else used.add(atom)}
let rel=override?.[i]!==undefined?1:(picked?.rel??.65),lr=factors[i]**(level*rel);
let before=100/(1+Math.exp(-logit));logit+=Math.log(lr);let after=100/(1+Math.exp(-logit));points.push(after);
let lead=rows.find(r=>r.kind==='bad')||rows.find(r=>r.kind==='ask')||rows[0];
return {name,rows,lead,i,conf,level,rel,lr,before,after,effect:after-before,picked}});
let out=points[8];ds.forEach(d=>{d.delta=out-100/(1+Math.exp(-(logit-Math.log(d.lr))))});
return {ds,out,points,n:ds.filter(d=>d.level).length}}
const pct=x=>x.toFixed(1)+'%',sign=x=>(x>0?'+':'')+x.toFixed(1);
function light(r){
const d=r.done||r.expect;
const n=d&&r.due?Math.round((Date.parse(d)-Date.parse(r.due))/86400000):r.bias;
let label=r.block||r.stop||n>14?'红':r.wait||n>0?'黄':!Number.isFinite(n)?'待补':'绿';
return {n,label,kind:{红:'bad',黄:'ask',绿:'good'}[label]||'',why:r.stop?'拟中止':r.block?'关键阻断':n>14?'超过 14 天':r.wait?'待协调':n>0?'进度延迟':Number.isFinite(n)?'计划内':'补预计日期'}}
const templates=[
['M-031','低黏光学保护膜','II',5,'涂布与模切 · 4 人','边部复测单','中部剥离力 12.4，边缘 17.3 g/25mm，高于约定上限 16。','同卷边部复测并附剥离角与线速度。','+--?+?+?'],
['M-027','电池复合支撑层','I',3,'多孔成膜 · 3 人','母片编号重复','三张样条来自同一母片。缺少独立制备与横向强度记录。','补独立制备批号及横向测试。','?+-+??+?'],
['M-036','低压净水复合膜','II',4,'水处理 · 6 人','连续台架待锁定','任务需要连续 90 小时，现有授权时段只有 48 小时。','确认整段机时和换台后的重新标定条件。','+++--?++'],
['M-024','导热柔性界面膜','I',3,'电子材料 · 5 人','试制窗口已确认','两批盲样均完成测试。接收方已确认板级试制日期。','按任务书锁定导热及阻燃验收条件。','++++++?+'],
['M-033','食品包装阻隔涂层','I',2,'包装材料 · 3 人','许可仍在会签','现有许可只覆盖研究，未覆盖委托放大量产。','取得覆盖委托试制的书面许可。','?+??++-?'],
['M-021','微滤组件清洗工艺','II',5,'工业过滤 · 7 人','单线预算缺口','申报规划两个班次，报价与人力预算只覆盖一个班次。','补核第二班人员和清洗剂的可用预算。','+++++-??']
];
const demoLines=[['核心岗位已安排','技术、制样和交付各有责任岗，关键设备操作岗具备同类交付记录。'],['原始测试可追溯','留存工况、样号与校验记录，试验在约定窗口内。'],['独立批次可复测','两批独立制备记录均有同条件读数与样号。'],['工位窗口匹配','共享机组已核对介质与有效幅宽，候选时段满足任务时长。'],['客户确认试用','试用范围、接收日期与反馈人已确认。仍需正式验收。'],['验证预算已落实','任务预算、可支配余额和付款时间均有匹配记录。'],['许可覆盖试制','试验区域、委托主体、期限与实施方式均获书面同意。'],['治理手续已核','主体登记一致，批准的验证范围内已核专项与合规文件。']];
function demo(){
let cases=templates.map(([id,title,track,trl,team,topic,detail,ask,profile],j)=>{
let hit=[1,2,3,4,6,5][j];return{id,title,track,trl,team,gates:[],docs:[],facts:[...profile].map((s,i)=>{
let missed=s==='?',kind=s==='+'?'good':s==='-'?'bad':'ask',t=missed?dims[i]+'待核实':demoLines[i][0],d=missed?'当前材料不足以确认。'+guide[i]:demoLines[i][1];
if(i===hit){t=topic;d=detail}else if(s==='-'){t=i===2?'缺少跨批重复试验':'试用时间已推迟';d=i===2?'只有同卷平行测试，无法回答批次一致性。':'客户验证窗口暂未重新锁定。'}
return {dim:i,kind,title:t,detail:d,ask:i===hit?ask:guide[i],quote:d,file:'模拟核验记录',loc:'记录 '+(i+1)}})}});
let board=[['W-11','抗雾复合涂层',1,0,'收齐样件清单','技术组'],['W-12','柔性覆铜基膜',2,4,'补充同批测试记录','评审组'],['W-13','超薄绝缘层',4,0,'提交试制任务书','工艺组'],['W-14','耐紫外防护膜',7,12,'复测加速老化后的透光率','检测组'],['W-15','中空纤维组件',8,16,'第三批样卷未交','试制组'],['W-16','高通量净水膜',9,0,'连续测试中断，协调备用台架','设备组'],['W-17','透明导电膜',11,-1,'补齐归档索引','项目组']].map(([id,title,m,bias,task,owner],i)=>({id,title,m,bias,task,owner,wait:i===3,block:i===5,due:'2027-01-'+[15,12,17,11,10,24,18][i],tech:i===6?'已签收':i>2?'复核中':'未提交',market:i===6?'已签收':i>3?'编制中':'未提交',gate:i>=3&&i<=5?'M'+(i-1):'无',logs:[]}));
let x=cases[3];Object.assign(x,{verified:true,checked:3,gates:Array(5).fill('通过'),reason:'模拟已收齐示例，专用于核验试算。',votes:{1:{v:[8,7,9,8,9]},2:{v:[8,8,8,7,9]},3:{v:[9,8,9,8,8]}},picks:{}});
x.facts.forEach((f,i)=>{if(f.kind!=='ask')x.picks[i]={atom:'演练样本-'+i,reason:'模拟已核 · '+f.title,level:f.kind==='bad'?-1:1,rel:.65}});
cases[0].subject='模拟 · 澄光薄膜项目组';cases[0].signals=[{cluster:'试制样卷',type:'首发',title:'样卷进入试用',ref:'送样简报 · 第 1 页',body:'已签收两卷，测试报告尚待返回。',date:'2026-12-16',time:'2026-12-17',side:'待核实'},{cluster:'试制样卷',type:'转载',title:'合作方复述送样进展',ref:'试制周报 · 第 4 页',body:'引用同一份签收记录，不能独立证明已经通过验收。',date:'2026-12-18',time:'2026-12-19',side:'相反材料'}];
let orgs=[{name:cases[0].subject,owners:[['模拟 · 青弧材料','65%'],['模拟 · 试制团队','35%']],changes:[],state:'模拟登记'},{name:'模拟 · 青弧材料',owners:[['模拟 · 平台甲','60%'],['模拟 · 团队乙','40%']]}];
return {cases,board,orgs,docs:[],resources:[['L-1','精密涂布','共享','水系材料','先核残留与清洗要求','可约','需确认连续时段'],['L-2','气体测试','自有','常压单气','混合气另委托','检修','开放日待定'],['L-3','截面分析','外部','截面成像','留干样与倍率要求','委托','先询价']],prior:50,lr:[...strength],events:[],label:'模拟演练'}}
