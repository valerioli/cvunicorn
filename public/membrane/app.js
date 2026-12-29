const trials=window.onsite?.trials||[['均衡','I',[[8,7,9,8,9],[8,8,8,7,9],[9,8,9,8,8]],'三票齐备'],['分歧','II',[6,8,9].map(v=>Array(6).fill(v)),'须外部复议'],['底线','I',[8,9,9].map(v=>[v,6,v,10,9]),'技术项不足'],['待评','II',[7,8].map(v=>Array(6).fill(v)),'尚缺一份票']];

"use strict";
const $=x=>document.getElementById(x), $$=s=>Array.from(document.querySelectorAll(s)),val=id=>$(id).value.trim(),enc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const ic={plus:'M12 4v16M4 12h16',folder:'M2 5h8l2 3h10v12H2z',box:'M3 4h18v16H3zM3 9h18M9 9v11',cols:'M3 4h18v16H3zM9 4v16M15 4v16',doc:'M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h6',equip:'M3 9l9-6 9 6v12H3zM7 21v-8h10v8M7 17h10',lens:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',calc:'M3 6h6M15 6h6M3 18h10M19 18h2M12 3v6M16 15v6',mix:'M5 3v18M12 3v18M19 3v18M2 9h6M9 16h6M16 7h6',down:'M6 9l6 6 6-6',user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 6 0 0 1 16 0v2',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2',file:'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4',close:'M6 6l12 12M18 6L6 18',db:'M3 6a9 3 0 0 0 18 0 9 3 0 0 0-18 0v12a9 3 0 0 0 18 0V6M3 12a9 3 0 0 0 18 0',lab:'M8 3h8M10 3v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15h10'};
function icon(k){return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="'+ic[k]+'"/></svg>'}
const btn=(label,key,arg='',cl='',ico='')=>'<button type="button" class="'+cl+'" data-do="'+key+'" data-arg="'+enc(arg)+'">'+(ico?icon(ico):'')+enc(label)+'</button>';
const tag=(s,k='')=>'<span class="tag '+k+'">'+enc(s)+'</span>',inp=(id,v='',typ='text',extra='')=>'<input type="'+typ+'" id="'+id+'" value="'+enc(v)+'" '+extra+'>',sel=(id,items,v)=>'<select id="'+id+'">'+items.map((x,i)=>'<option value="'+i+'"'+(+v===i?' selected':'')+'>'+enc(x)+'</option>').join('')+'</select>',area=(id,v='',hint='')=>'<textarea id="'+id+'" maxlength="3000" placeholder="'+enc(hint)+'">'+enc(v)+'</textarea>',lab=(title,html)=>'<label>'+title+html+'</label>',note=s=>'<div class="note">'+s+'</div>',empty=s=>'<div class="empty">'+s+'</div>',tbl=(h,body,css='')=>'<div class="tablewrap"><table class="'+css+'"><thead><tr>'+h.split('|').map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>',tr=(...xs)=>'<tr>'+xs.map(v=>'<td>'+v+'</td>').join('')+'</tr>';
const iso=()=>new Date().toLocaleString('sv-SE').slice(0,16);
let db,mode,tab=0,view='desk',role=0,cur,q='',flt=0,boardFilter=0,gallery=true,printed='',oldPos=0,toastTimer,drawerKey='',stale=false,rev='',focusEl;
const sheet=$('sheet'),storeKey='membrane-poc-v6'+(window.onsite?'-offline':''),mem=new Map();
function snack(s){clearTimeout(toastTimer);$('toast').textContent=s;toastTimer=setTimeout(()=>$('toast').textContent='',4200)}
function get(){return db.cases.find(c=>c.id===cur)||db.cases[0]}
function begin(raw){
db=raw||demo();if(db.base)prepareRows();rev=db.rev||'';mode=db.label;cur=db.cases.find(c=>c.id.endsWith('102'))?.id||db.cases[0]?.id;
role=0;tab=0;flt=0;q='';view='desk';boardFilter=0;
}
function save(action,ref=cur){
if(stale)return location.reload();
if(action)db.events.unshift({time:iso(),role:roles[role],ref,action});
db.rev=crypto.randomUUID();try{
const o=JSON.parse(localStorage.getItem(storeKey)||'null');if(o&&o.rev!==rev){stale=true;return location.reload()}
const raw=JSON.stringify(db,(k,v)=>k==='docs'&&v===db.docs?persistDocs(db.label==='赛包离线'?v.slice(window.onsite.docs.length):v):v);
localStorage.setItem(storeKey,raw);rev=db.rev;
}catch{snack('本机存储空间不足，本次改动仅在当前页面保留。')} }
async function load(){
let raw;
try{raw=JSON.parse(localStorage.getItem(storeKey))}catch{}
if(raw&&raw.label==='赛包离线'&&window.onsite){if(raw.version!==window.onsite.version)raw=null;else raw.docs=[...window.onsite.docs,...raw.docs]}
if(raw)await restorePages(raw.docs);
begin(raw||(window.onsite?structuredClone(window.onsite):null));

}
window.addEventListener('storage',async e=>{if(e.key===storeKey){if(sheet.open||view==='print'){stale=true;location.reload()}else{const before=[role,view,cur,tab];await load();[role,view,cur,tab]=before;if(!db.cases.some(x=>x.id===cur))cur=db.cases[0]?.id;render()}}});
function panel(t,html,foot='',key=''){
$('toast').textContent='';drawerKey=key;if(!sheet.open)focusEl=document.activeElement;
sheet.innerHTML='<div class="dhead between"><div><div class="tiny">模拟　/　'+roles[role]+'</div><h2>'+enc(t)+'</h2></div><div class="tools">'+inp('dockWidth',parseFloat(document.body.style.getPropertyValue('--dock'))||44,'range','min=34 max=60 aria-label="调节核验宽度"')+btn(pinDock?'已固定':'固定','pin')+btn('全屏','full')+'<button aria-label="关闭" class="ghost" data-do="close">'+icon('close')+'</button></div></div><div class="dcontent stack" style="display:block">'+html+'<p id="err" class="red" role="alert"></p></div><div class="dfoot">'+(foot||btn('完成','close'))+'</div>';
if(!sheet.open)sheet.show();document.body.classList.add('docked');sheet.querySelector('.dcontent').scrollTop=0;
}
function close(){if(lastPdf){lastPdf.destroy().catch(()=>{});lastPdf=null}job++;previewSeq++;cursorToken++;document.body.classList.remove('docked');sheet.classList.remove('wide');pinDock=false;if(stale)return location.reload();sheet.close();sheet.replaceChildren();drawerKey='';focusEl?.focus({preventScroll:true})}
function err(s){if($('draftErr')&&(!sheet.open||document.activeElement?.closest('#draftPane'))){$('draftErr').innerText=s;$('draftErr').scrollIntoView({block:'nearest'});return}if(!$('err')||!sheet.open)return snack(s);$('err').innerText=s;$('err').scrollIntoView({block:'nearest'})}
sheet.oncancel=e=>{e.preventDefault();close()};
function commit(s,id){close();if(!matches().includes(get())){flt=0;q=''}save(s,id);render();snack(s)}
function manager(){return role===0||role===4}
function score(c){return calc(c,db.prior,db.lr)}
const navs=[['desk','项目研判','box'],['board','服务看板','cols'],['resource','设备工位','equip'],['audit','资料与记录','db']];
function pageTop(title,sub,acts=''){return '<div class="between topline"><div class="row"><h1>'+title+'</h1><span class="sub">'+sub+'</span></div><div class="tools">'+acts+'</div></div>'}
function render(){
$('bar').innerHTML='<div><div class="brand"><svg viewBox="0 0 38 35" aria-hidden="true"><path d="M2 10L21 1l15 7-19 9Z" fill="#aee9ff"/><path d="m2 17 5-2 10 5 14-7 5 2-19 10Z" fill="#71c1ff"/><path d="m2 25 5-2 10 5 14-7 5 2-19 10Z" fill="#8da4ff"/></svg>膜研<span>概念验证工作台</span></div><nav>'+navs.filter(n=>manager()||n[0]==='desk').map(([k,l,i])=>btn(l,'nav',k,view===k?'on':'',i)).join('')+'</nav><span class="flag">'+(mode==='赛包离线'?'比赛离线模拟':'本机模拟')+'</span><button class="identity" data-do="role" data-arg=""><span class="avatar">'+roles[role][0]+'</span>'+roles[role]+icon('down')+'</button></div>';
$('app').innerHTML=(view==='board'?board():view==='resource'?resourcesPro():view==='audit'?audit():view==='print'?printed:desk())+'<div class="foot">模拟数据　·　角色演练，仅此浏览器保存　·　不连接真实征信，不外发通知。所有条件概率为假设推演，未经历史校准。</div>';
if(view==='resource')redrawR();if(view==='desk'){rail();if(tab===6&&get())refreshTool(get());const item=document.querySelector('.item.on'),box=$('rows');if(item&&box){if(innerWidth<941)box.scrollLeft=item.offsetLeft-box.offsetLeft;else if(item.offsetTop+item.offsetHeight>box.clientHeight)box.scrollTop=item.offsetTop-130}}
}
function matches(){return db.cases.filter(c=>(!flt||(flt===1?ruling(c).label==='待补':!c.dec&&ruling(c).label!=='待补'))&&[c.id,c.title,c.subject,c.team].join(' ').toLowerCase().includes(q.toLowerCase()))}
function rail(){
let m=matches();$('rows').innerHTML=m.map(c=>{let r=ruling(c),pending=priority(c);return '<button class="item '+(cur===c.id?'on':'')+'" data-do="select" data-arg="'+enc(c.id)+'"><span class="itop"><span class="caseID">'+enc(c.id)+(c.short?'　'+enc(c.short):'')+'</span>'+tag(c.dec?'已签 '+r.label:manager()?(r.label.length===1?'建议 '+r.label:r.label):c.votes?.[role]?'已提交':'我的评审',!manager()?'':c.dec?'good':r.label==='待复议'?'bad':r.label==='待补'?'ask':'')+'</span><b title="'+enc(c.title)+'">'+enc(c.title)+'</b><span class="progress8">'+dims.map((_,i)=>'<i class="'+(c.facts.some(f=>f.dim===i&&f.doc!=null)?'yes':'')+'"></i>').join('')+'</span><span class="sub">'+enc(!manager()?'仅本人选票':c.dec?c.dec.route:c.id==='M-024'?'三票示例 · 可看条件推演':pending?.title||r.msg)+'</span></button>'}).join('')||empty('没有匹配项目');
}
function priority(c){return [...c.facts].filter(f=>!f.closed&&f.kind!=='good').sort((a,b)=>Number(b.kind==='bad')-Number(a.kind==='bad'))[0]}
function chart(b){
const x=i=>26+i*57,y=n=>99-n*.83;let points=b.points.map((n,i)=>x(i)+','+y(n)).join(' ');
return '<svg class="trend" viewBox="0 0 514 131" role="img" aria-label="按八维逐项更新，最终概率 '+pct(b.out)+'"><defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#75adff" stop-opacity=".34"/><stop offset="1" stop-color="#dceeff" stop-opacity=".1"/></linearGradient></defs><polygon points="26,104 '+points+' 482,104" fill="url(#wash)"/><path d="M14 '+y(db.prior)+'H499" stroke="#9baed1" stroke-dasharray="4 4"/><polyline points="'+points+'" stroke="#365ec3" stroke-width="2.4" fill="none"/>'+b.points.map((n,i)=>{let a=b.ds[i-1],col=!i?'#8da2bf':a.level<0?'#b8482b':a.level>0?'#2945b1':'#93a3be';return '<g><title>'+enc(i?dims[i-1]:'先验')+' '+pct(n)+'</title><circle cx="'+x(i)+'" cy="'+y(n)+'" r="'+(i===8?5.5:4.4)+'" stroke="'+col+'" stroke-width="2.3" fill="'+(i===8?col:'white')+'"/><text x="'+x(i)+'" y="'+(y(n)-10)+'" text-anchor="middle" class="n" style="fill:'+col+'">'+n.toFixed(0)+'</text><text x="'+x(i)+'" y="123" text-anchor="middle">'+['先验','团队','实测','重复','工艺','客户','资金','产权','合规'][i]+'</text></g>'}).join('')+'</svg>'
}
function desk(){
let c=get();const actions=manager()?(!window.offlineOnly&&!window.onsite?btn('授权联调','bridge'):'')+btn('合作方案','decide','','','mix')+btn('导入 BP','import','','primary','plus'):btn('切换岗位','role');
const side='<div class="rail"><div class="railhead"><div class="find">'+icon('lens')+inp('query',q,'search','aria-label="搜索项目" placeholder="项目名或受理号"')+'</div><div class="railbuttons">'+['全部 '+db.cases.length,'待补','评审中'].map((t,i)=>btn(t,'filter',i,flt===i?'on':'')).join('')+'</div></div><div id="rows" class="railscroll"></div></div>';
return pageTop('项目研判',manager()?'候选项目 · '+db.cases.length+' 项':'独立选票 · 仅显示本人意见',actions)+'<div class="work">'+side+'<div id="detail" class="panel">'+(c&&matches().includes(c)?detail(c):empty('没有匹配项目，请调整筛选或新建收件。'))+'</div></div>'}
function detail(c){
let b=score(c),r=ruling(c),p=priority(c),expert=!manager(),s=c.dec,review=r.label!=='待补',state=expert?'独立评审':s?'已签认':review?'资格已核':'资格待核';
return '<div class="headcase"><div class="between"><div class="grow"><div class="meta"><span class="caseID">'+enc(c.id)+'</span>'+tag(c.track+' 轨'+(c.verified?'':'候选'))+''+tag('本地保密 · 配方不外发')+(c.labTeam?tag('高校筹建 · 注册支持'):'')+'<span class="sub">'+enc(c.trl?'自评 TRL '+c.trl:'TRL 待核')+'</span></div><h1 style="margin-top:5px">'+enc(c.title)+'</h1></div><div class="tools">'+(manager()?btn('项目方预览','portal',-1)+btn('补件','supp','','','folder')+btn('评估单','report','','','file'):'')+'</div></div>'+
(expert?'':summaryBox(c,p,r))+'</div>'+
'<div class="leadact"><div class="grow"><b>'+enc(expert?'独立判断，不展示其他评委意见':s?s.route+' · '+s.label:(s?.owner||'项目经理')+'　·　'+(review?'当前处置 '+r.label:'下一步'))+'</b><div class="sub">'+enc(expert?'资料核对完毕后，在本人选票中提交。':s?s.next:review?r.msg:p?.ask||r.msg)+'</div></div>'+(expert?'':btn('核验行动包','sop',Math.max(0,c.facts.indexOf(p)),'link'))+btn(expert?'我的选票':s?(s.board?'查看服务':'办理处置'):review?'查看评审':p?'核对证据':'核资格',expert?'tab':s?'transfer':review?'tab':p?'fact':'tab',expert||review||!p?1:c.facts.indexOf(p),'primary')+'</div>'+
'<div class="tabs">'+[manager()?'八维证据':'核验材料','资格与评审','团队与资料','主体与线索','条件推演','跟进记录','工程复算','市场尽调','原档案'].map((s,i)=>!manager()&&i>=3?'':btn(s,'tab',i,tab===i?'on':'')).join('')+'</div>'+
(tab===1?reviewPane(c):tab===2?profile(c):tab===3?river(c)+rights(c)+trail(c)+(investigate(c)):tab===6?workshop(c):tab===7?market(c):tab===8?cabinet(c)+deltas(c)+mosaic(c):tab===4?modelView(c,b):tab===5?logPane(c):(expert?dimensions(c,b,expert):heat(c,b)+archiveFacts(c)+deltas(c)+engineering(c)+dimensions(c,b,expert)))
}
function dimensions(c,b,expert){
let held=halt(c,b);let ds=b.ds.slice().sort((a,b)=>Number(b.lead?.kind==='bad')-Number(a.lead?.kind==='bad')||a.i-b.i);
return tbl('维度|当前依据|'+(held?'材料':'独立影响 / 点')+'|操作',ds.map(d=>{
let lead=d.lead,k=d.picked?(d.level>0?'good':d.level<0?'bad':'ask'):lead?.kind||'ask',state=d.picked?rank[d.level+1]:d.conf?'有冲突':k==='good'?'待确认':k==='bad'?'疑点':'待核';
return tr('<b>'+dims[d.i]+'</b><br>'+tag(expert?'材料 '+d.rows.length:state,k),btn(lead?.title||'等待补充材料','dim',d.i,'textact')+'<div class="sub">'+enc(d.picked?.reason||lead?.detail||guide[d.i])+'</div>',held?d.rows.length+' 条':'<span class="delta '+(d.level?k:'sub')+'"><i><i style="width:'+Math.min(50,Math.abs(d.delta)*2.2)+'%;'+(d.delta>0?'left':'right')+':50%"></i></i>'+sign(d.delta)+'</span>',btn('核对','dim',d.i,'link','doc'))}).join(''),'dimtable')+
'<div class="pad sub">'+(expert?'仅展示材料。试算与汇总在经理和授权主任的演练视图中查看。':'独立影响为移除此维后的概率差，不能直接相加。同维不叠加，未核与冲突默认不加权。')+'</div>'}
function profile(c){return '<div class="inset stack"><h2>基础信息</h2><div class="fields"><p>申报单位<br><b>'+enc(c.subject||'待登记')+'</b></p><p>团队与分工<br><b>'+enc(c.team||'待登记')+'</b></p></div><p class="sub">'+enc(c.member||'待核核心岗位、同类交付与投入时间。')+'</p>'+(manager()?'<div>'+btn('维护团队资料','editTeam')+'</div>':'')+'<h2>材料索引</h2>'+((c.docs||[]).map(i=>srcRow(i)).join('')||note('独立演练项目仅提供模拟记录。从收件导入文档可查看文本和定位。'))+'</div>'}
function logPane(c){return '<div class="inset stack"><div class="between"><h2>跟进与补件</h2>'+btn('新增跟进','log','','','plus')+'</div>'+events(c.id)+'</div>'}
function events(ref){return db.events.filter(e=>!ref||e.ref===ref).slice(0,150).map(e=>'<div class="line"><div class="sub">'+enc(e.time+'　'+e.ref+'　'+e.role)+'</div>'+enc(e.action)+'</div>').join('')||empty('还没有办理记录。')}
function profileEditor(c){panel('团队与交付能力','<div class="stack">'+lab('单位或团队',inp('org',c.subject))+lab('核心角色与人数',inp('team',c.team))+lab('负责人、分工、人月、备岗与同类交付',area('member',c.member))+note('不采集年龄、性别、籍贯等属性。登记不加分，需在团队履约中核实具体履约依据。')+'</div>',btn('保存资料','saveTeam','','primary'))}


function rawQuote(f){return evidenceAnchor(f)+(f.correction?note('原始 → 复核 V'+(f.revisions.length+1)+'　'+enc(f.correction.from+' → '+f.correction.value)):'')+ '<div class="cardsrc">'+enc((f.file||'手工登记')+'　'+(f.loc||''))+'</div>'+(f.quote?'<div class="snippet">'+enc(f.quote)+'</div>':'')+(f.file&&db.docs.some(d=>d.file===f.file)?btn('查看档案文本','src',f.doc??db.docs.findIndex(d=>d.file===f.file),'link','doc'):'')}
function evidence(c,i,first){
let d=score(c).ds[i];if(!d)return;
let fs=c.facts.map((f,j)=>({...f,j})).filter(f=>f.dim===i).sort((a,b)=>Number(b.j===first)-Number(a.j===first));
panel(dims[i]+' · 证据核对',note(guide[i])+(fs.map(f=>'<div class="line margin">'+tag(f.closed?'已处理':f.kind==='bad'?'疑点':f.kind==='ask'?'待核':'支持',f.closed?'':f.kind)+'　<b>'+enc(f.title)+'</b><p>'+enc(f.detail)+'</p>'+rawQuote(f)+'<p class="sub">'+enc(f.closed||f.review||f.ask)+'</p>'+(manager()&&!f.closed&&!c.dec?btn('记录处置','resolve',f.j,'link')+btn('补件通知与走访','sop',f.j,'link'):'')+'</div>').join('')||empty('本维尚未取得材料。'))+(manager()?'<div class="line stack"><h3>本维综合意见</h3>'+note('同维所有证据只计一次。取值相反时默认中性。已签项目应先发起复核。')+(fs.length?lab('本次判断所用证据','<select id="atomic">'+fs.filter(f=>!f.closed).map(f=>'<option value="'+f.j+'">'+enc(f.title)+'</option>').join('')+'</select>'):'')+lab('判断',sel('level',rank,d.level+1))+lab('可信折扣',sel('cred',['线索 · 0.35','材料可定位 · 0.65','独立复核 · 1.00'],[.35,.65,1].indexOf(d.rel)))+lab('采信依据',area('why',d.picked?.reason,'请写明使用了哪份材料和仍存局限'))+(halt(c)?'':('<div class="sub">当前似然比 '+d.lr.toFixed(3)+'。移除此维，结果变化 '+sign(-d.delta)+' 个百分点。</div>'))+'</div>':''),manager()&&!c.dec?btn('补件','supp',i)+btn('保存判断','pick',i,'primary'):btn('关闭','close'))}
function setting(){
panel('条件概率 · 参数与依据','<div class="stack">'+note('事件为在本轮约定期限内完成约定验证任务并提交可核记录。缺少任务或期限时仅演示条件变化。初始先验 50% 和似然比由产品假设设定，未用历史样本校准。')+lab('基础概率 % · 5 至 95',inp('prior',db.prior,'number','min="5" max="95" step="1"'))+
tbl('维度|正向似然比|取得证据的方式',dims.map((t,i)=>tr(t,inp('lr'+i,db.lr[i],'number','min="1" max="4" step="0.01" style="width:78px" aria-label="'+t+'"'),guide[i])).join(''))+
'<div><h3>如何复算</h3><p>先验赔率为 p ÷ (1 − p)。各维取一次似然比，支持取正幂，不利取负幂，缺失及冲突取 1。幂的绝对值为可信折扣 0.35、0.65 或 1。逐项相乘得到新赔率 O，概率为 O ÷ (1 + O)。</p><p>维度暂按条件独立估计，团队和工艺等共因可能重复影响。相同事实只分给一个维度，相关线索先降权。模型不决定资格、评级或资金承诺。</p><p>试点按轨道与期限收集已完结结果，冻结决策时点之前的证据。以历史频率平滑先验，按时间留出回测，检查 Brier 分数与分组校准。数据不足不宣称准确率。</p></div></div>',btn('恢复假设','resetModel')+btn('应用到所有项目','setModel','','primary'))}
function sim(c){if(halt(c))return snack(halt(c));
panel('情景试算 · '+c.id,'<div class="stack">'+note('将某维替换为完全核实后的假设，其他维度与当前一致。试算不保存，不改评审记录。')+'<div class="gradebox" id="simout"></div><div class="fields">'+dims.map((d,i)=>lab(d,sel('try'+i,['维持现状','不利','缺证','支持'],0))).join('')+'</div><div class="sub">对照不同先验，检查结果对起始判断的敏感性。</div><div id="alt"></div></div>',btn('结束试算','close'),'sim');simcalc(c)}
function simcalc(c){
let ov={};dims.forEach((_,i)=>{let z=+val('try'+i);if(z)ov[i]=z-2});let r=calc(c,db.prior,db.lr,ov),b=score(c);
$('simout').innerHTML='<b>试算后 '+pct(r.out)+'　'+sign(r.out-b.out)+' 点</b>'+chart(r);$('alt').innerHTML=tbl('起始假设|现状|试算',[30,50,70].map(n=>tr(n+'%',pct(calc(c,n,db.lr).out),pct(calc(c,n,db.lr,ov).out))).join(''))}
function reviewPane(c){
let r=ruling(c),t=c.track,g=c.gates||[],n=t==='I'?5:8,passed=c.verified&&g.length===n&&g.every(x=>x==='通过');
let a='<div class="inset stack"><div class="between"><h2>'+t+' 轨 · '+g.filter(x=>x==='通过').length+' / '+n+' 项通过</h2>'+(manager()&&!c.dec?btn('核验资格','gate','','primary'):'')+'</div><div class="chips">'+gates.slice(0,n).map((s,i)=>tag(s+' · '+(g[i]||'未核'),g[i]==='通过'?'good':g[i]==='否决'?'bad':'ask')).join('')+'</div><div class="sub">'+enc(c.reason||'资格、轨道需要人工确认。')+'</div>';
if(manager()){
a+='<div class="gradebox"><h2>'+(r.locked?'已签认 ':r.label.length===1?'建议 ':'')+enc(r.label)+(r.mean?'　均分 '+r.mean+'　极差 '+r.range:'')+'</h2>'+enc(r.msg)+'</div>';
if(passed)a+=tbl('独立选票|状态|个人得分',[1,2,3].map((i)=>tr(roles[i],c.votes?.[i]?'已提交':'待提交',r.mean&&r.pts?(r.pts[i-1]/10).toFixed(1):'—')).join(''));
a+='<div class="tools">'+(passed&&!r.locked?btn('切换评委','role')+btn('导入选票','jsonVotes'):'')+(r.label==='待复议'&&role===4?btn('登记外部复议','reconsider','','primary'):'')+(!r.locked&&r.label.length===1?(role===4?btn('签认与处置','sign','','primary'):btn('切换至主任','role',4)):'')+(r.locked?btn('办理处置','transfer','','primary')+(!r.board&&role===4?btn('重开复核','reopen'):''):'')+btn('规则试算','trial','','','calc')+'</div>'
}else if(!passed)a+=note('资格尚未通过，本轮投票未开放。');
else if(c.votes?.[role])a+=note('已提交本轮独立票。已锁定。')+tbl('维度|本人分值',criteria[t][0].map((k,j)=>tr(k,c.votes[role].v[j])).join(''));
else if(!r.locked)a+='<div>'+btn('填写本人选票','vote','','primary')+'</div>';
return a+'</div>'}
function resetRound(c,why){
if(c.votes&&Object.keys(c.votes).length||c.dec){(c.history||=[]).push({votes:c.votes,dec:c.dec,track:c.track,reason:c.reason,gates:c.gates,time:iso(),why});c.round=(c.round||1)+1}
c.votes={};c.dec=null;c.verified=false;c.revisit=null}
function editInPlace(title,form,foot,key){
 if(sheet.open)close();let c=get(),target=$('detail');if(!target)return;
 let anchors=(c.docs||[]).map(i=>{let f=c.facts.find(t=>t.doc===i);return sourceBtn(i,f?.loc||'',db.docs[i].file,c.facts.indexOf(f))}).join('');
 target.innerHTML='<section class="inset editHere" id="draftPane" data-mode="'+key+'"><div class="between"><h2>'+enc(title)+'</h2>'+btn('取消填写','cancelForm')+'</div><div class="editGrid"><div>'+form+'<p class="red" id="draftErr" role="alert"></p>'+foot+'</div><aside><b>对照材料 · '+c.docs.length+'</b>'+anchors+'</aside></div></section>';
 target.scrollIntoView({block:'start'})
}
function moveDeal(){
 let panel=$('detail'),body=sheet.querySelector('.dcontent'),foot=sheet.querySelector('.dfoot');
 if(drawerKey!=='deal'||!panel||!body)return;
 panel.innerHTML='<section class="inset editHere" id="draftPane" data-mode="deal"><div class="between"><h2>合作与验证费用</h2>'+btn('取消填写','cancelForm')+'</div></section>';
 let draft=$('draftPane');$('err').id='draftErr';draft.append(...body.childNodes,...foot.childNodes);close();panel.scrollIntoView({block:'start'})
}
function gate(c){
editInPlace('轨道与资格 · '+c.id,'<div class="stack">'+lab('复核轨道',sel('track',['I 轨 · 概念验证 TRL 2–3','II 轨 · 中试产业化 TRL 4–5'],c.track==='II'?1:0))+note('任一明确否决先停止评分。缺材料标待补。轨道、依据或门槛改变后重开轮次，已有票封存。')+gates.map((x,i)=>'<div class="between" id="gr'+i+'" '+(i>4&&c.track==='I'?'hidden':'')+'><b>'+x+'</b>'+sel('g'+i,['未核','通过','待补','否决'],Math.max(0,['未核','通过','待补','否决'].indexOf(c.gates?.[i])))+'</div>').join('')+lab('资格依据与轨道理由',area('reason',c.reason,'列明已核材料、实质否决或待补凭证'))+lab('复核 TRL',inp('trl',c.checked||c.trl,'number','min="1" max="9" step="1"'))+'</div>',btn('确认本轮资格','saveGate','','primary'),'gate')}
function ballot(c){
const [ns,ws]=criteria[c.track];
editInPlace(roles[role]+' · '+c.id,'<div class="stack">'+note('独立盲评，各维均需填写 0 至 10 分，最小间隔为 0.5。提交后不能改票。')+tbl('维度|权重|本人评估',ns.map((s,i)=>tr(s,ws[i]+'%',inp('s'+i,'','number','step="0.5" min="0" max="10" required aria-label="'+s+'"'))).join(''),'scoreform')+lab('判断依据与保留意见',area('memo'))+'<label class="check"><input type="checkbox" id="clear">确认无须回避，并已独立判断</label></div>',btn('提交选票','sendVote','','primary'),'vote')}
function jsonVotes(c){
panel('导入本轮三张选票',note('仅导入当前项目的模拟票。核对票号、项目编号、评审角色、评审代号及单项分。本人已提交的轮次不可覆盖。')+'<div class="stack margin">'+lab('标准选票 JSON','<input type="file" id="ticketfile" accept=".json">')+btn('下载空白模板','blankVote')+'</div>',btn('核对并导入','receiveVotes','','primary'))}
async function receiveVotes(c){
try{let f=$('ticketfile').files[0];if(!f||f.size>2000000)throw Error('请选择小于 2 MB 的选票文件。');let data=JSON.parse((await f.text()).replace(/^\uFEFF/,''));
if(!Array.isArray(data)||data.length!==3||Object.keys(c.votes||{}).length||c.dec||ruling(c).label!=='待评')throw Error('仅支持尚未投票的当前项目三票数组。');
let vs={},unique=new Set(),ids=new Set(),ns=criteria[c.track][0];
for(let row of data){let i=['','技术','产业','投资'].indexOf(row.评审角色),who=String(row.评审代号||'').trim(),tid=String(row.票号||'').trim();
if(i<=0||vs[i]||unique.has(who)||!who||!tid||ids.has(tid)||row.项目编号!==c.id||Object.keys(row.单项分||{}).length!==ns.length||Object.keys(row).some(k=>!['评审角色','评审代号','票号','项目编号','单项分'].includes(k)))throw Error('项目不符、字段或轨道不符、评委或票号重复。');
let v=ns.map(k=>row.单项分[k]);if(grade(c.track,[v,v,v]).label==='待评')throw Error('分数或维度无效。');vs[i]={v,memo:'独立票 '+tid,who};ids.add(tid);unique.add(who)}
c.votes=vs;commit('已核验并导入三张独立票')
}catch(e){err(e.message)}}
function trial(){
panel('评分规则试算','<div class="stack">'+note('隔离算例，与业务票无关。先按各维贡献四舍五入至一位小数，再比较未截断的平均分。')+lab('用例',sel('trcase',trials.map(x=>x[0]+'　'+x[1]+' 轨 · '+x[3]),3))+'<div id="trybody"></div><div class="gradebox" id="res"></div><p class="sub">均分达到 80 且技术和市场均达 7 才建议 A。其余达到 65 为 B，低于 65 为 C。极差大于 20 优先冻结。</p></div>',btn('退出试算','close'),'trial');trialBuild()}
function trialBuild(){
let [,t,v]=trials[+val('trcase')];$('trybody').innerHTML=tbl('维度|技术|产业|投资',criteria[t][0].map((s,j)=>tr(s,...[0,1,2].map(i=>inp('v'+i+j,v[i]?.[j],'number','min="0" max="10" step="0.5" aria-label="'+roles[i+1]+s+'" style="width:68px;padding:5px"')))).join(''));trialCalc()}
function trialCalc(){let [,t]=trials[+val('trcase')],r=grade(t,[0,1,2].map(i=>criteria[t][0].map((_,j)=>$('v'+i+j).valueAsNumber)));$('res').innerHTML='<b>'+r.label+(r.mean?'　均分 '+r.mean+'　极差 '+r.range:'')+'</b><p>'+r.msg+'</p>'}
function signPane(c){
let r=ruling(c);panel('签认 · '+c.id,'<div class="stack">'+note('规则建议 '+r.label+'。签认等级与服务处置。投资另行立项。')+lab('服务去向',sel('route',({A:['立项评估'],B:['培育跟踪'],C:['书面反馈','转介']})[r.label],0))+lab('签认意见与限制',area('opinion'))+lab('下一步交付物',inp('nextstep'))+'<div class="fields">'+lab('责任岗',inp('owner','项目经理'))+loadBars()+lab('截止日',inp('due','','date'))+'</div></div>',btn('确认签发','seal','','primary'))}
function transfer(c){if(!c.dec)return;
let r=c.dec;if(r.board){view='board';boardFilter=0;render();boardOpen(db.board.findIndex(x=>x.id===c.id));return}
panel('已签认 · '+c.id,'<div class="stack"><h2>'+enc(r.label+' · '+r.route)+'</h2>'+note(enc(r.opinion))+'<p>'+enc(r.owner+'　'+r.due+'　'+r.next)+'</p>'+note(r.label==='C'?'书面反馈不进入在办看板。':r.label==='B'?'仅跟踪培育任务，保留初筛阶段，不自动立项。':'转入立项评估，保留原单与签认意见。')+'</div>',r.label==='C'?btn('生成反馈单','report','','primary'):btn('确认建档','archive','','primary'))}


const reportStates=['未提交','编制中','复核中','退回补充','已签收'];

function prepareRows(){
 const lines=db.docs[112]?.text.split('\n')||[];
 for(let r of db.board){
 let base=lines.find(x=>x.startsWith('跟进台账 ')&&x.includes(r.id));if(!base)continue;
 r.records=lines.filter(x=>/^(跟进日志|阶段评审记录) /.test(x)&&x.includes(r.id)).map(l=>{
 let [_,name,at]=l.match(/^(\S+) A(\d+) /)||[],obj={};for(let y of l.split(' | ')){let m=y.match(/(?:^| )([A-Z])\d+ (.+)/);if(m)obj[m[1]]=m[2]}
 return {name,at,fields:obj}
 });
 let reviewed=r.records.filter(x=>x.name==='阶段评审记录').at(-1)?.fields;
 r.original??=base.match(/ F\d+ (\d+-\d+-\d+)/)?.[1]||r.due;
 r.stageNote=reviewed?reviewed.D+' · '+reviewed.G:'尚无阶段评审';
 r.station??=r.coord||r.risk;
 let tech=r.reports?.length?r.gate+' 已收件':reviewed?.D==='结题'?'结题已签收':'未单列';
 if(r.tech==='待核')r.tech=tech;
 if(r.market==='待核')r.market='未单列';
 for(let s of [r.tech,r.market])if(!reportStates.includes(s))reportStates.push(s)
 }}
function fileTrail(r){
 return (r.reports||[]).map(i=>sourceBtn(i,'第1页',r.gate+' 阶段报告')).join('')
}
function activityRows(r){
 if(!r.records)return (r.logs||[]).map(t=>'<div class="line">'+enc(t)+'</div>').join('');
 return '<p class="sub">跟进台账未单列的双报告不推断为通过。阶段签收和评审结论单独记录。</p>'+r.records.map(({name,at,fields:x})=>{
 let evalRow=name==='阶段评审记录';
 return '<div class="line">'+sourceBtn(112,name+' '+(evalRow?'G':'H')+at,name+' · 第'+at+'行')+'<b>'+enc(evalRow?[x.D,x.G,x.F].join('　'):[x.B,x.E,x.G].join('　'))+'</b><p>'+enc([x.H,x.I,x.J,x.K,x.L].filter(Boolean).join(' · '))+'</p></div>'
 }).join('')
}
function board(){
const rows=db.board.map((v,i)=>({...v,i,...light(v)})),show=rows.filter(x=>(!meeting||['红','黄'].includes(x.label))&&(!boardFilter||x.label===['','红','黄','绿','待补'][boardFilter]));
let filters=['全部','红','黄','绿','待补'].map((s,i)=>btn(s+' '+(i?rows.filter(x=>x.label===s).length:rows.length),'bf',i,boardFilter===i?'on':'')).join('');
let h=pageTop('服务看板',db.base?'快照 '+db.base:'模拟项目 · 独立双报告',btn(meeting?'内部全量':'主任周例会','meeting','','primary')+btn('项目方预览','portal',show[0]?.i??-1)+btn(gallery?'台账视图':'阶段视图','gallery','','','cols')+btn('导出台账','exportBoard','','','file'))+'<div class="between tools" style="margin-bottom:17px"><div class="chips">'+filters+'</div>'+btn('预警口径','lights','','link')+'</div>';
h+=loadBars();if(meeting)return h+meetingPlan(show);if(!gallery)return h+'<div class="panel">'+tbl('项目|流程 / 技术|预警|责任岗|下次交付|技术报告|市场报告',show.map(r=>tr(btn(r.title,'bo',r.i,'link long')+'<div class="caseID">'+enc(r.id)+'</div>','M'+r.m+' / '+enc(r.gate),tag(r.label+' · '+r.why,r.kind),enc(r.owner),enc(r.task),enc(r.tech),enc(r.market))).join(''))+'</div>';
return h+'<div class="boardwrap"><div class="board">'+stages.map((s,j)=>{let items=show.filter(x=>byStage(x.m)===j).sort((a,b)=>['红','黄','待补','绿'].indexOf(a.label)-['红','黄','待补','绿'].indexOf(b.label));return '<div class="lane"><h3>'+s+tag(items.length)+'</h3>'+items.map(r=>'<div class="stageItem"><button class="tile panel" data-do="bo" data-arg="'+r.i+'"><span class="between">'+tag(r.label+' · '+r.why,r.kind)+'<span class="tiny">流程 M'+r.m+'</span></span><b>'+enc(r.title)+'</b>'+lanes(r)+'<span class="sub">'+enc(r.task)+'</span><span class="tiny">'+enc(r.stageNote||r.owner)+'</span><span style="border-top:1px solid #e3e9f3;padding-top:8px" class="tiny">技术 '+enc(r.tech)+'　市场 '+enc(r.market)+'</span></button><div class="rowRefs">'+boardOrigins(r)+fileTrail(r)+'</div></div>').join('')+(!items.length?empty('本阶段无匹配项目'):'')+'</div>'}).join('')+'</div></div><p class="foot">设备故障等关键阻断优先于日期偏差。工作流编号与技术门禁分别记录。</p>'}
function boardOpen(i){
const r=db.board[i],l=light(r);if(!r)return;
panel(r.title,'<div class="stack"><div class="between"><b>'+enc(r.id)+'</b>'+tag(l.label+' · '+l.why,l.kind)+'</div>'+note('流程 M'+r.m+' '+stepNames[r.m-1]+'　/　技术门禁 '+enc(r.gate)+'<br>'+enc(r.risk||r.task)+'<br>偏差 '+(Number.isFinite(l.n)?l.n+' 天':'待补')+(r.expect||r.done?'':' · 沿用快照，实际或预计日期待补'))+
'<div class="tools">'+boardOrigins(r)+fileTrail(r)+btn('编辑跟进','bedit',i,'primary')+btn('项目方预览','portal',i)+btn('催办预览','notice',i)+btn('阶段报告','breport',i)+ (db.cases.some(c=>c.id===r.id)?btn('查看原单','ref',r.id):'')+'</div>'+
tbl('交付|当前状态',tr('技术报告',enc(r.tech))+tr('市场报告',enc(r.market))+tr('责任岗',enc(r.owner))+tr('基准日',enc(r.original||r.due))+tr('当前计划',enc(r.due))+tr('下一步',enc(r.task)))+
(r.progress?note(enc(r.progress)):'')+'<h3>办理记录</h3>'+activityRows(r)+events(r.id)+'</div>')}
function bedit(i){
let r=db.board[i];panel('跟进 · '+r.id,'<div class="stack"><div class="fields">'+lab('业务节点',sel('step',stepNames.map((v,j)=>'M'+(j+1)+' '+v),r.m-1))+lab('技术门禁',sel('technical',['无','M1 配方','M2 指标','M3 放大','M4 稳定'],r.gate==='无'?0:+r.gate.slice(1)))+lab('技术报告',sel('tech',reportStates,reportStates.indexOf(r.tech)))+lab('市场报告',sel('market',reportStates,reportStates.indexOf(r.market)))+lab('计划日',inp('bdue',r.due,'date'))+lab('预计完成日',inp('expect',r.expect,'date'))+lab('实际完成日',inp('done',r.done,'date'))+lab('责任人',inp('owner',r.owner))+'</div><div class="tools">'+[['block','关键阻断'],['wait','待协调'],['stop','拟中止']].map(([k,t])=>'<label class="check"><input type="checkbox" id="'+k+'" '+(r[k]?'checked':'')+'>'+t+'</label>').join('')+'</div>'+lab('待协调设备',inp('station',r.station||''))+lab('最晚拍板日',inp('decisionBy',r.decisionBy||'','date'))+lab('当前风险',inp('risk',r.risk))+lab('下一步交付',inp('task',r.task))+lab('本次记录与变更原因',area('bm'))+note('节点名为建议映射。改期、关闭阻断或变更业务节点须切换主任，并保留原计划。')+'</div>',btn('保存跟进','bsave',i,'primary'))}
function bsave(i){
let r=db.board[i],m=+val('step')+1,gate=+val('technical'),critical=$('block').checked,tech=reportStates[+val('tech')],market=reportStates[+val('market')],due=val('bdue');
if(!due||!val('task')||!val('owner')||!val('bm'))return err('请填计划日、责任人、下一步与本次记录。');
if(m!==12&&capacity(val('owner'),r.id)>=3)return err('责任人已达到 3 个在办项目，请改派。');if(role!==4&&(due!==r.due||m!==r.m||r.block&&!critical||r.stop&&!$('stop').checked))return err('该变更需要授权主任。');
if(m>r.m&&(critical||$('stop').checked||r.block||m>r.m+1))return err('请先解除阻断并保存依据。每次最多推进一个节点。');
if(m===12&&[tech,market].some(x=>x!=='已签收'))return err('两份报告均签收后才能转化归档。');
if(r.due!==due||r.expect||r.done)r.bias=null;
let old=r.due;r.original||=r.due;Object.assign(r,{due,tech,market,m,station:val('station'),decisionBy:val('decisionBy'),gate:gate?'M'+gate:'无',task:val('task'),risk:val('risk'),owner:val('owner'),block:critical,wait:$('wait').checked,stop:$('stop').checked,expect:val('expect'),done:val('done')});
commit((old!==due?'改期 '+old+' 至 '+due+'。':'')+'流程 M'+m+'，技术 '+r.gate+'。'+val('bm'),r.id)}
function bReport(i){let r=db.board[i];panel('阶段报告 · '+r.id,'<div class="stack">'+note('先预览拟写入内容。理论推算、未测、连续中断仅作风险提示，不自动通过门禁。')+(r.reports||[]).map(j=>srcRow(j)).join('')+lab('选择一份新报告',inp('stagefile','','file','accept=".docx,.pdf,.txt"'))+btn('读取并预览','previewB',i)+lab('本轮进展摘要',area('brief',r.brief||''))+lab('后续交付',inp('future',r.task))+'<div id="reportHint" class="sub"></div><p class="sub">原进展　'+enc(r.progress||'无')+'</p></div>',btn('确认回写','writeB',i,'primary'),'breport')}
let staged;
async function previewB(i){
let f=$('stagefile').files[0];try{let doc=f?(await parseFile(f))[0]:db.docs[db.board[i].reports?.[0]];
if(!doc||!doc.text)throw Error('请先选择可读的报告。');
let ids=doc.text.match(/MN-\d{4}-\d{3}/g)||[];if(ids.length&&!ids.includes(db.board[i].id))throw Error('项目编号与报告不一致。');
let rows=doc.text.split('\n').filter(x=>/理论|中断|未测|未完成|待协调|拟中止|故障|推算|失效|待补/.test(x)).slice(0,8);
if(drawerKey!=='breport')return;
$('brief').value=(rows.join('\n')||doc.text).slice(0,570);$('reportHint').textContent='候选差异 '+rows.length+' 处。核实原件后确认，将保留旧摘要。';staged=doc
}catch(e){err(e.message)}}
function resource(){return pageTop('设备工位',db.resources.length+' 项 · 候选安排',btn('匹配需求','match','','primary','lens'))+'<div class="panel"><div class="pad tools"><div class="find">'+icon('lens')+inp('resquery','','search','placeholder="介质、设备或参数" aria-label="筛工位"')+'</div>'+tag('仅模拟排期，不构成预约')+'</div>'+tbl('工位|适用范围|限制条件|状态|近期安排',db.resources.map((x,i)=>tr('<div class="caseID">'+enc(x[0])+'</div>'+btn(x[1],'res',i,'link long'),enc(x[3]),enc(x[4]),tag(x[5],/未配置|改造|故障|检修/.test(x[5])?'ask':''),enc(x[6]))).join(''),'resrows')+'</div>'}
function matcher(){panel('核对设备条件','<div class="stack">'+lab('关键词，用空格分隔',inp('mat','','text','placeholder="如 涂布 水系"'))+lab('工作净幅 mm（选填）',inp('mm','','number','min=0'))+btn('检索工位','runMatch','','primary')+'<div id="matchlist"></div></div>')}
function matchRes(){
const terms=val('mat').split(/\s+/).filter(Boolean);if(!terms.length)return err('请先输入一个关键词。');
let q=terms.join(' '),rows=db.resources.map((a,i)=>({a,i,n:terms.filter(s=>a.join(' ').toLowerCase().includes(s.toLowerCase())).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n);
$('matchlist').innerHTML=rows.map(({a,i})=>{let t=a.join(' '),ban=/NMP/i.test(q)&&/水系|严禁|拒收|不接/.test(t)||/混气/.test(q)&&t.includes('单气'),max=t.match(/([\d,]+)\s*mm/i);return '<div class="line">'+btn(a[1],'res',i,'link long')+tag(ban?'介质冲突':max&&+val('mm')>+max[1].replaceAll(',','')?'核对超幅':/未配置|改造|检修/.test(a[5])?'本机不可排':'候选 · 待确认',ban?'bad':'ask')+'<div class="sub">'+enc(a[4]+' · '+a[6])+'</div></div>'}).join('')||empty('没有匹配工位，转外协询证。')}
function srcRow(i){let d=db.docs[i];return d?'<div class="src">'+btn(d.file,'src',i,'link long','doc')+' '+tag(d.status||'已解析',d.text?'':'ask')+'</div>':''}
function audit(){return pageTop('资料与记录',db.docs.length+' 个文件',btn('评分自测','trial','','','calc')+btn('切换数据','reset')+btn('导入收件','import','','primary','plus'))+cabinet(get(),true)+'<div class="work" style="grid-template-columns:minmax(0,1fr) minmax(0,1.4fr)"><div class="panel inset"><h2>操作记录</h2>'+events()+'</div><div class="panel inset stack"><div class="between"><h2>材料全文检索</h2>'+tag('模拟 · 本机')+'</div><div class="find">'+icon('lens')+inp('docq','','search','placeholder="搜索原文、文件名或主体代码" aria-label="全文检索"')+'</div><div id="doclist">'+(db.docs.map((d,j)=>srcRow(j)).join('')||empty('从收件导入材料后可检索。'))+'</div></div></div>'}
function documentPanel(i){inspect(i).catch(e=>err(e.message))}
function fillFrag(i){
let d=db.docs[i],s=val('loc').toLowerCase(),arr=d.text.split('\n').filter(x=>!s||x.toLowerCase().includes(s));$('frag').innerHTML=arr.length&&d.text?'<div class="sub">'+arr.length+' 行，最多显示 600 行</div><div class="snippet" style="max-height:none">'+enc(arr.slice(0,600).join('\n'))+'</div>':empty('未匹配到文本。'+(d.status||''))}
function download(data,name,mime='application/json'){
let u=URL.createObjectURL(new Blob([data],{type:mime})),a=document.createElement('a');a.href=u;a.download='模拟-'+name;a.click();setTimeout(()=>URL.revokeObjectURL(u),8000)}
function report(c){memo(c,0)}

// A dossier always resolves through an immutable digest. No URLs from documents execute.
let pinDock=false,wideDock=false,meeting=false,caseTab='',cursorToken=0;
const domains=['工商与关联','团队履约','技术与实测','市场与客户','专利与许可','资金与合规'];
const assetDB=()=>new Promise((ok,no)=>{const r=indexedDB.open(storeKey+'-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('bytes');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function archiveBytes(d){
 const b=mem.get(d.hash);if(!b)return;
 const store=await assetDB();try{await new Promise((ok,no)=>{let tx=store.transaction('bytes','readwrite');tx.objectStore('bytes').put(b,d.hash);tx.oncomplete=ok;tx.onabort=no})}finally{store.close()}}
async function fetchBytes(i,asPDF=false){
 let d=db.docs[i];if(!d||(!manager()&&!get().docs.includes(i)))return;
 let h=asPDF?d.snap||d.hash:d.hash, b=mem.get(h);
 if(!b&&window.originals64?.[h])b=Uint8Array.from(atob(window.originals64[h]),c=>c.charCodeAt(0));
 if(!b&&d.hash===window.onsite?.docs?.[i]?.hash){let r=await fetch('./'+(asPDF?'proof':'asset')+'/'+i);if(!r.ok)throw Error('原档暂不可用');b=new Uint8Array(await r.arrayBuffer())}
 if(!b){try{let s=await assetDB();b=await new Promise((ok,no)=>{const r=s.transaction('bytes').objectStore('bytes').get(h);r.onsuccess=()=>ok(r.result);r.onerror=no});s.close()}catch{}}
 if(!b&&d.file==='文本摘录')b=new TextEncoder().encode(d.text)
 if(b&&await fileHash(b)!==h)throw Error('文件校验失败，已停止显示。');return b
}
const sourceBtn=(i,loc='',title='看原档',j=-1)=>Number.isInteger(i)&&db.docs[i]?btn(title,'inspect',JSON.stringify([i,loc,j]),'link','file'):'';
const toolsFor=(i,loc='')=>'<div class="tools filetools">'+(/\.(csv|xlsx)$/i.test(db.docs[i].file)?sourceBtn(i,loc,'原表格'):'')+(db.docs[i].snap?btn('PDF 原页','proof',JSON.stringify([i,loc])):'')+btn('下载原件','bytes',i)+(db.docs[i].snap?btn('存 PDF','getPDF',i):btn('打印 PDF','printSource',i))+'</div>';
function sheetRef(s){return String(s||'').match(/(?:^|\s)([A-Z]{1,3}\d+)(?:\s|$)/)?.[1]||''}
async function gridOf(d,raw,spot){
 let out=[],sheets=[];
 if(/\.csv$/i.test(d.file)){
  let rows=[],r=[],f='',quoted=false,s=decoder(raw).replace(/\r\n/g,'\n');
  for(let k=0;k<=s.length;k++){let ch=s[k]??'\n';if(ch==='"'){if(quoted&&s[k+1]==='"'){f+='"';k++}else quoted=!quoted}else if(!quoted&&(ch===','||ch==='\n')){r.push(f);f='';if(ch==='\n'){rows.push(r);r=[]}}else f+=ch}
  sheets.push(['原表',rows.map((r,i)=>r.map((x,j)=>[colStr(j+1)+(i+1),x,'']))])
 }else{
  let z=await JSZip.loadAsync(raw);guard(z);
  const get=async k=>xml(await z.file(k).async('string')), shared=z.file('xl/sharedStrings.xml')?nodes(await get('xl/sharedStrings.xml'),'si').map(a=>txt(a,'t')):[], rels=nodes(await get('xl/_rels/workbook.xml.rels'),'Relationship');
  let book=await get('xl/workbook.xml'),fmtExcel=await dateReader(z,book);for(let a of nodes(book,'sheet')){
   let to=rels.find(r=>r.getAttribute('Id')===a.getAttribute('r:id'))?.getAttribute('Target');if(!to)continue;
   const sh=await get(to.startsWith('/')?to.slice(1):'xl/'+to);
   sheets.push([a.getAttribute('name'),nodes(sh,'row').filter(row=>nodes(row,'c').length).map(row=>nodes(row,'c').map(t=>{let v=fmtExcel(t,txt(t,'v'));return [t.getAttribute('r')||'',t.getAttribute('t')==='s'?shared[+v]||'':v||txt(t,'t'),txt(t,'f')]}))])
  }
 }
 return sheets
}
function colStr(n){let s='';while(n){s=String.fromCharCode(65+(n-1)%26)+s;n=Math.floor((n-1)/26)}return s}
function showGrid(sheets,where){
 let sel=$('gridSel'),[name,rows]=sheets[+sel.value],ref=sheetRef(where),rn=(where.match(/第(\d+)/)||[])[1],cols=1;
 const data=rows.map((r,k)=>{let o={},row=k+1;for(let [id,val,f] of r){let x=id.match(/([A-Z]+)(\d+)/);if(!x)continue;let index=[...x[1]].reduce((a,b)=>26*a+b.charCodeAt(0)-64,0);row=+x[2];cols=Math.max(cols,index);o[index]='<td title="'+enc(id)+'" data-cell="'+enc(id)+'" class="'+(id===ref||+rn===row?'target':'')+'">'+enc(val)+(f?'<small>='+enc(f)+'</small>':'')+'</td>'}return [row,o]});
 const table=$('gridOut');if(!table)return;
 const n=Math.min(cols,120);
 let first=ref?+ref.match(/\d+/)[0]:+rn||1;
 let start=Math.max(0,data.findIndex(r=>r[0]>=first)-150);
 table.innerHTML=tbl('行|'+Array.from({length:n},(_,i)=>colStr(i+1)).join('|'),data.slice(start,start+650).map(([k,r])=>'<tr><th>'+k+'</th>'+Array.from({length:n},(_,i)=>r[i+1]||'<td data-cell="'+colStr(i+1)+k+'" class="'+(colStr(i+1)+k===ref?'target':'')+'"></td>').join('')+'</tr>').join(''),'cells')+(n<cols||data.length>650?note('当前只显示局部，下载原表查看全部。'):'');
 const box=table.querySelector('.tablewrap'),pos=table.querySelector('.target');if(pos){let row=pos.parentElement.cells,first=pos.cellIndex,w=row[0].offsetWidth;while(first>1&&pos.offsetLeft+pos.offsetWidth-row[first-1].offsetLeft<=box.clientWidth-w-40&&pos.cellIndex-first<2)first--;box.scrollLeft=Math.max(0,row[first].offsetLeft-w);box.scrollTop=pos.offsetTop-box.clientHeight*.37}
 table.onclick=e=>{let t=e.target.closest('td');if(t){table.querySelectorAll('.target').forEach(x=>x.classList.remove('target'));t.classList.add('target');$('gpos').textContent=name+' · '+t.dataset.cell+'　'+t.innerText}}
}
function printText(i){
 const d=db.docs[i];if(!d||!manager())return;close();view='print';oldPos=scrollY;printed=pageTop('材料阅览','',btn('返回原单','back')+btn('打印 / 存为 PDF','print')).replace('topline','topline noprint')+'<article class="paper"><h2>'+enc(d.file)+'</h2><small>模拟 · 提取文本排印本，版式以原件为准</small><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+enc(d.text)+'</pre></article>';render()
}
async function inspect(i,where='',j=-1,pdfOnly=false){
 let d=db.docs[i],c=get(),token=++cursorToken;
 if(!d||(!manager()&&!c.docs.includes(i)))return;
 let pg=+(String(where).match(/(?:第|幻灯片\s*|^)(\d+)\s*(?:页|$)/)?.[1]||1),table=/\.(xlsx|csv)$/i.test(d.file);
 if((pdfOnly||!table)&&(pageable(d)||d.snap)){
  if(d.reflow){let ln=d.text.split('\n').findIndex(s=>where&&s.includes(sheetRef(where)||where));return previewPage(i,d.linePages?.[ln+1]||pg,j,false,where,"",pdfOnly)}if(!where||/页|幻灯片/.test(where)||!d.snap)return previewPage(i,pg,j,false,where)
  panel('定位原页','按底档段落查找…','','locating');
  let f=await pdfOpen(await fetchBytes(i,true)),key=(c.facts[j]?.quote||d.text.split('\n').find(t=>t.includes(where))?.split(where)?.[1]?.trim()?.slice(0,10)||where).replace(/\s/g,'').slice(0,12);
  try{for(let x=1;x<=f.numPages&&x<=60;x++){
   if(token!==cursorToken||drawerKey!=='locating')return;
   let s=(await(await f.getPage(x)).getTextContent()).items.map(v=>v.str).join('').replace(/\s/g,'');if(s.includes(key)){pg=x;break}
  }}finally{await f.destroy()}
  if(token===cursorToken&&drawerKey==='locating')return previewPage(i,pg,j,false,where);return
 }
 panel(table?'定位原表':'材料文本','<div class="stack"><b>'+enc(d.file)+'</b>'+toolsFor(i,where)+(table?'<b id="gpos">'+enc(where||'选择单元格查看内容')+'</b><div id="cells">正在核对原表…</div>':'')+'<details '+(!table?'open':'')+'><summary>提取文本 · 全文定位</summary>'+lab('关键字',inp('loc',$('docq')?.value||''))+'<div id="frag"></div></details><small>SHA-256　'+enc(d.hash)+'</small></div>','',String(i));fillFrag(i);
 if(table)try{let b=await fetchBytes(i);if(!b)throw Error();let arr=await gridOf(d,b,where);if(token!==cursorToken||!$('cells'))return;$('cells').innerHTML=sel('gridSel',arr.map(x=>x[0]),Math.max(0,arr.findIndex(x=>where.includes(x[0]))))+'<div id="gridOut"></div>';$('gridSel').onchange=()=>showGrid(arr,'');showGrid(arr,where)}catch{if($('cells'))$('cells').textContent='无法定位当前表，请核对原件或阅览件。'}
}
function cabinet(c,all=false){
 let ids=all?db.docs.map((_,i)=>i):c.docs,groups=domains.map((t,k)=>ids.filter(i=>(db.docs[i].domain??2)===k)),sums=ids.filter(i=>db.docs[i].snap).length;
 return '<div class="inset archive"><div class="between"><h2>原档案　'+ids.length+' 份</h2>'+tag(sums+' 份 PDF · 打开时复核指纹')+'</div><div class="domains">'+groups.map((g,t)=>'<details><summary>'+domains[t]+'　<b>'+g.length+'</b></summary>'+g.map(i=>'<div>'+sourceBtn(i,'',db.docs[i].file)+'<small>'+enc((db.docs[i].collected||'采集时间未载')+'　'+(db.docs[i].hash||'').slice(0,12))+'</small></div>').join('')+'</details>').join('')+'</div></div>'
}
function trail(c){
 let edges=c.links||[],people=[...new Set(edges.map(o=>o.person))],ev=c.signals||[];
 return '<div class="inset"><div class="between"><h2>人员与持股路径</h2>'+tag(edges.length+' 条任职 / 出资记录')+'</div>'+
 (edges.length?ownership(c):'')+
 '<div class="between"><h2>多源时间线　'+ev.length+'</h2>'+btn('登记线索','addSignal','','','plus')+'</div>'+
 ev.map(s=>'<div class="signal"><time>'+enc(s.date||'日期待核')+'</time><div><div>'+tag(s.type)+' '+tag(s.side,s.side==='相反'?'bad':'')+' '+sourceBtn(s.doc,s.loc, s.title,c.facts.findIndex(f=>f.doc===s.doc&&f.loc===s.loc))+'</div><p>'+enc(cleanBody(s))+'</p><small>'+enc(s.loc||s.ref)+'　'+enc(s.time?'收录 '+s.time:'')+'</small></div></div>').join('')+'</div>'+cabinet(c)
}
// Parsed pages, OCR boxes and table indices are immutable. Keep the small workflow state separate.
async function keepPages(d){
 const key='pages-v1-'+crypto.randomUUID(),store=await assetDB();
 try{await new Promise((ok,no)=>{const t=store.transaction('bytes','readwrite');
 t.objectStore('bytes').put({text:d.text,pages:d.pages,linePages:d.linePages},key);t.oncomplete=ok;t.onabort=no})}
 finally{store.close()}
 d.pageKey=key
}
function persistDocs(items){
 return items.map(d=>{if(!d.pageKey)return d;let {text,pages,linePages,...tiny}=d;return tiny})
}
async function restorePages(docs){
 let list=docs.filter(d=>d.pageKey);if(!list.length)return;
 let store;
 try{store=await assetDB();let t=store.transaction('bytes');
 await Promise.all(list.map(d=>new Promise(ok=>{const get=t.objectStore('bytes').get(d.pageKey);
 get.onsuccess=()=>{if(get.result)Object.assign(d,get.result);ok()};get.onerror=()=>ok()})))}
 catch{}finally{store?.close()}
 let missing=list.filter(d=>d.text==null);for(let d of missing){d.text='';d.status='本机索引缺失，请补交原件'}
 if(missing.length)snack('缺失 '+missing.length+' 份本机索引，请核查并补交原件。')
}

function ownership(c){
 const edges=c.links||[],others=[...new Set(edges.filter(x=>x.org!==c.subject).map(x=>x.org))];
 const org=db.orgs.find(x=>x.name===c.subject);
 const summary=others.map(name=>{
 let refs=edges.filter(x=>x.org===name),o=db.orgs.find(x=>x.name===name),owners=refs.filter(x=>!x.end&&/%$/.test(x.pct)),hold=owners.reduce((t,x)=>t+parseFloat(x.pct),0);
 let tasks=c.tool===3&&db.docs[104].text.includes(name),co=o?.addr&&org?.addr===o.addr;
 return '<div class="joiners"><div class="from">'+[...new Set(refs.map(x=>x.person))].map(k=>{
 let parts=refs.filter(x=>x.person===k);
 return '<div>'+parts.map((x,j)=>sourceBtn(62,'第'+x.row+'行',(!j?k+'　':'')+(x.job||x.pct||x.rel)+(x.end?' · 已退出':''))).join('')+'</div>'}).join('')+'</div><div class="joint">'+sourceBtn(o?.archive??refs[0].doc,refs[0].code,name)+'<div>'+(owners.length?tag(owners.length+' 名关联人合计持股 '+fmt(hold)+'%','ask'):'')+(co?tag('同址待核','ask'):'')+(tasks?sourceBtn(104,name,'专项承担单位')+sourceBtn(105,'第3页','在研指标重合待核'):'')+'</div></div></div>'
 }).join('');
 let here=edges.filter(x=>x.org===c.subject);
 return '<div class="network mergeNet"><div>'+sourceBtn(c.network,'',c.subject)+'<small>主体任职及出资</small>'+here.map(x=>sourceBtn(62,'第'+x.row+'行',x.person+' · '+(x.pct||x.job||x.rel))).join('')+'</div><div>'+summary+'</div></div><small>以人员标识连接任职与投资。汇总仅含原表未退出记录，实际控制及同址关系须另核。</small>'
}
function cleanBody(s){
 if(s.doc===104&&db.base)return '专项公示　·　项目名称、承担单位、经费与执行周期见原文。对照任务书核实人员及指标，不能仅凭重合认定重复申报。';
 if(db.base&&s.type!=='申报材料'&&/^(主体命中。|仅作交叉核查)/.test(s.body))return (s.body.startsWith('主体')?'主体全称命中。':'关联线索，需排除其他主体。')+'原文见'+s.type+'，核对当事人、时点及适用范围。';
 return (s.body||'').replace(/\s*\|\s*|\s{3,}/g,' · ')
}
function riverName(s){
 if(s.doc===104)return '专项拨付公示';
 if(s.doc===16)return '商业化宣传';
 if(s.doc===67&&s.title.includes('cnipa'))return '专利公报';
 if(s.type==='登记快照')return s.title.startsWith('主体登记')?'主体设立':s.title.startsWith('关联企业')?'关联方登记':'登记快照';
 if(/\.pdf$|\.xlsx?$|\.html$/.test(s.title))return s.title.match(/^CN\d+[A-Z]?/)?.[0]||s.type;
 return s.title
}
function tension(c){
 let list={1:[[8,'第9行','中心拉伸'],[8,'第12行','边部夹持失效']],2:[[11,'幻灯片 16','第三年营收目标'],[9,'Sheet4_车速良率与产能上限底稿 D20','线速与良率封顶']],3:[[16,'锁定订单','宣传称锁定订单'],[15,'第1页','协议无保底量']],4:[[17,'第17页','分期资金计划'],[22,'第2页','配套资金仍为意向']],5:[[19,'第一节','两家客户试用陈述'],[17,'第31页','挑战与氦检仍需分验']],6:[[21,'通量与泡点初测 G6','纯水初测'],[21,'通量与泡点初测 I6','浆液与溶剂工况缺测']]};
 return '<div class="conflict">'+list[c.tool].map(x=>sourceBtn(...x)).join('　⇄　交叉核对　')+'</div>'
}


async function makeReadingCopy(d){
 if(d.snap)return;
 let b=mem.get(d.hash);
 if(!b&&d.file==='文本摘录'){b=new TextEncoder().encode(d.text);mem.set(d.hash,b)}
 if(!b)return;
 if(/\.pdf$/i.test(d.file)&&decoder(b.slice(0,5))==='%PDF-'){d.snap=d.hash;d.count=d.pages?.length;return}
 const W=1240,H=1754,can=document.createElement('canvas');can.width=W;can.height=H;
 const g=can.getContext('2d'),chunks=[],offset=[0];let len=0,n=0;
 function add(t){let a=typeof t==='string'?new TextEncoder().encode(t):t;chunks.push(a);len+=a.length}
 function start(id){offset[id]=len;add(id+' 0 obj\n')}
 function finish(){add('\nendobj\n')}
 add('%PDF-1.4\n');
 async function emit(){
  n++;let id=3*n,cmd='q 595 0 0 842 0 0 cm /X Do Q',image=await new Promise(cb=>can.toBlob(cb,'image/jpeg',.90));
  start(id);add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /X '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>');finish();
  start(id+1);add('<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+image.size+' >>\nstream\n');add(new Uint8Array(await image.arrayBuffer()));add('\nendstream');finish();
  start(id+2);add('<< /Length '+cmd.length+' >>\nstream\n'+cmd+'\nendstream');finish()
 }
 function page(){g.fillStyle='white';g.fillRect(0,0,W,H);g.fillStyle='#143885';g.font='bold 26px Microsoft YaHei';g.fillText('模拟   /   本机阅览件    '+d.file,60,66,1110);g.font='20px Microsoft YaHei';g.fillText('原始指纹  '+d.hash.slice(0,24)+'     ·     '+(n+1)+'     ·     版式以原件为准',60,1710);g.fillStyle='#192f4c'}
 page();d.linePages={};
 if(/\.(jpg|jpeg|png|webp|bmp)$/i.test(d.file)){
  let img=await createImageBitmap(new Blob([b])),r=Math.min(1120/img.width,1570/img.height);
  d.imgRect=[60/W,100/H,img.width*r/W,img.height*r/H];g.drawImage(img,60,100,img.width*r,img.height*r);img.close()
 }else{
  let y=120,k=0;d.pages=[];
  for(let ln of d.text.split('\n')){
   k++;d.linePages[k]=n+1;
   let arr=Array.from(ln||' ');
   for(let j=0;j<arr.length;){
    if(y>1653){await emit();page();y=120;if(!j)d.linePages[k]=n+1}
    let count=0,w=0;while(j+count<arr.length&&w<1030){w+=arr[j+count].charCodeAt(0)>255?22:13;count++}
    g.font='22px Microsoft YaHei';let printed=arr.slice(j,j+count).join('');g.fillText(printed,60,y,1110);
    let folio=d.pages[n]??={boxes:[],text:'',status:'排印阅览件'};folio.boxes.push({s:printed,x:60/W,y:(y-24)/H,w:Math.min(1110,g.measureText(printed).width)/W,h:30/H});folio.text+=printed+'\n';j+=count;y+=32
   }
  }
 }
 await emit();start(1);add('<< /Type /Catalog /Pages 2 0 R >>');finish();start(2);add('<< /Type /Pages /Count '+n+' /Kids ['+Array.from({length:n},(_,j)=>(3+j*3)+' 0 R').join(' ')+'] >>');finish();
 let x=len;add('xref\n0 '+offset.length+'\n0000000000 65535 f \n');for(let i=1;i<offset.length;i++)add(String(offset[i]).padStart(10,'0')+' 00000 n \n');
 add('trailer << /Root 1 0 R /Size '+offset.length+' >>\nstartxref\n'+x+'\n%%EOF');
 let bytes=new Uint8Array(await new Blob(chunks).arrayBuffer());d.snap=await fileHash(bytes);d.count=n;d.reflow=true;mem.set(d.snap,bytes);await archiveBytes({hash:d.snap})
}


const checklist=[
 '统一社会信用代码 注册资本 成立日期 股东 认缴 实缴 法定代表人 董事 监事 经理 章程 住所 变更 曾用名 分支机构 经营范围 控股 合伙人',
 '团队分工 负责人 研发人员 技术负责人 联合创始人 博士 教授 产业化 试制 工程师 兼职 任职 退出 出资人 关联 质量人员 人月 交付',
 '试样 批次 厚度 取样 复测 孔径 通量 拉伸 剥离力 穿刺 热收缩 雾度 电阻 湿度 温度 纯度 粒径 选择性',
 '市场容量 用量 出货 客户 样品 收样 订单 合同 最低采购量 单价 认证 交期 账期 回款 毛利率 竞品 进口替代 销售收入',
 '专利号 申请日 授权公告日 权利人 申请人 发明人 权利要求 许可 转让 质押 登记号 共有 独占 有效期 收益分配 终止 代理机构 权属',
 '产能 良率 投资 预算 现金流 授信 借款 保全 原告 被告 执行 履行 环评 验收 安全生产 资助 拨付 504'
].map(r=>r.split(' '));
function indexHits(c,t,q){
 let a=[];for(let j of [...c.docs].sort((a,b)=>+(db.docs[b].domain===t)-+(db.docs[a].domain===t))){
 let d=db.docs[j],k=d.text.indexOf(q);if(k<0)continue;
 let prev=d.text.slice(0,k),line=d.text.slice(prev.lastIndexOf('\n')+1,k),where=(prev.match(/(?:第\d+页|幻灯片 \d+)/g)||[]).pop()||line.match(/^第\d+行/)?.[0]||line.match(/^.{1,32}?\s[A-Z]+\d+\b/)?.[0]||q;
 if(/xlsx$/i.test(d.file)){let cells=[...line.matchAll(/\b[A-Z]+\d+\b/g)];if(cells.length)where=line.slice(0,cells[0].index)+cells.at(-1)[0]}
 a.push({j,where,frag:d.text.slice(Math.max(0,k-33),k+62)})
 }return a
}
function mosaic(c){
 return '<div class="inset mosaic"><div class="between"><h2>108 项尽调索引</h2><small>蓝 · 有词项　灰 · 尚未定位　绿 · 已复核</small></div>'+checklist.map((row,t)=>'<div class="mrow"><b>'+domains[t]+'</b><div>'+row.map((q,k)=>'<button data-do="topic" data-arg="'+(18*t+k)+'" title="'+q+'" aria-label="'+q+'" class="'+(c.dd?.[q]?'ok':c.docs.some(i=>db.docs[i].text.includes(q))?'found':'')+'">'+q+'</button>').join('')+'</div></div>').join('')+'<small>检索仅提供定位。同词、同名及共用台账可能涉及其他主体，人工确认后才记录为已复核。</small></div>'
}
function topic(c,i){
 let q=checklist.flat()[i],a=indexHits(c,Math.floor(i/18),q);
 panel(q+' · '+a.length+' 份出现',note('核对当事人、时间与口径。词项命中不进入评分。')+a.map(({j,where,frag})=>'<div class="sourceLine">'+sourceBtn(j,where,db.docs[j].file+' · '+where)+'<p>'+enc(frag).split(q).join('<mark>'+q+'</mark>')+'</p></div>').join('')+(a.length?lab('本次依据',sel('ddWhich',a.map(x=>db.docs[x.j].file),Math.max(0,a.findIndex(x=>x.j===c.dd?.[q]?.doc))))+lab('复核结论 · 内部记录',area('ddReason',c.dd?.[q]?.why||'')):empty('暂未命中，登记补件后再核对。')),a.length&&!c.dec?btn('保存复核','dSave',i,'primary'):'')
}
function archiveFacts(c){
 let events=c.signals||[],court=[...new Set(events.filter(s=>s.doc>=80&&s.doc<=100).map(s=>s.doc))],a=c.links||[],o=db.orgs?.find(x=>x.name===c.subject),price=marketData(c).params;
 return '<div class="riskline">'+(c.tool?sourceBtn(court[0],'' ,'司法底档 '+court.length+' 份 · 待分角色'):'')+(c.tool===3?sourceBtn(c.bench.bid,'第9页','专项比对 · 3 项同值'):'')+(price[2]?btn('成本假设 '+fmt(price[3])+' / 单价 '+fmt(price[2]),'tab',7,'link'):'')+(c.labTeam?tag('高校筹建 · 先核成果授权'):'')+'</div>'
}
function rights(c){
 if(!c.links)return '';
 let o=db.orgs.find(o=>o.name===c.subject);if(!o)return '';
 let a=o.owners,extra=db.orgs.filter(p=>p.name!==o.name&&p.addr===o.addr&&p.addr);
 return '<div class="equity"><div class="between"><b>'+sourceBtn(o.archive,o.code,'主体 · '+o.name)+'</b>'+sourceBtn(62,'第'+(c.links[0]?.row||1)+'行','任职与持股原表')+'</div>'+svg(855,53,a.map(([name,v],i)=>{let from=a.slice(0,i).reduce((t,x)=>t+(parseFloat(x[1])||0),0),n=parseFloat(v)||0;return rect(from*8.54,3,8.54*n-2,13,[blue,green,'#96b3ee','#76a4ff'][i%4])+txtAt(from*8.54,39,name+' '+fmt(n)+'%',gray,'start',14)}).join(''))+(extra.length?'<p>同址待核 '+extra.map(x=>sourceBtn(x.archive,x.code,x.name)).join('')+'</p>':'')+'</div>'
}
function boardOrigins(r){
 if(!db.base)return '';
 let k=db.docs.findIndex(d=>d.file.includes('日常跟进台账')&&d.file.endsWith('xlsx')),match=db.docs[k]?.text.split('\n').find(l=>l.startsWith('跟进台账 ')&&l.includes(r.id));
 return match?sourceBtn(k,'跟进台账 '+match.match(/\bB\d+\b/)?.[0],'台账原表'):''
}
function meetingPlan(rows){
 return '<div class="standup">'+rows.map(r=>{
 let hit=r.task?.match(/(\d+)\s*月\s*(\d+)\s*日/),at=r.decisionBy||(hit?hit[1]+' 月 '+hit[2]+' 日前 · 推定':'需确认'),overlap=r.station&&rows.filter(a=>a.station===r.station).length>1,why=r.risk&&r.risk!=='无'?r.risk:r.task;
 return '<div class="panel inset"><div class="between">'+tag(r.why,r.kind)+btn(r.title,'bo',r.i,'link long')+btn('项目方预览','portal',r.i,'link')+'</div><h2>'+enc(why)+'</h2><p>'+enc(r.task)+'</p><div class="between"><b>拍板　'+enc(at)+'</b>'+tag((r.station||r.coord||r.risk||'未提请协调')+(overlap?' · 多项目共用':' '),overlap?'bad':'')+'</div>'+lanes(r)+boardOrigins(r)+fileTrail(r)+btn('登记协调','bedit',r.i,'link')+'</div>'
 }).join('')+'</div>'
}
function benchRows(c){
 let b=c.bench;if(!b)return '';
 let pages=(db.docs[b.ref].text||'').split(/第\d+页 /);
 return '<details class="sourceLine"><summary>细分赛道基准全文 · 点击参数核对原页</summary>'+[b.page,b.page+1].map(n=>(pages[n]||'').split('\n').filter(x=>/\d/.test(x)&&!x.includes('http')&&!x.includes('SAM-POC')).map(t=>'<div>'+sourceBtn(b.ref,'第'+n+'页',t.replace(/\s+/g,' ').trim())+'</div>').join('')).join('')+'</details>'
}

function findSpot(id){let row=db.docs[28]?.text?.split('\n').find(x=>new RegExp(' B\\d+ '+id+'\\b').test(x))||'';return row.match(/^(.+? B\d+) /)?.[1]||''}


function collectNumbers(c){
 let vals=[],seen=new Set();
 for(let i of c.docs){
 let d=db.docs[i],where='';for(let row of d.text.split('\n')){
  let prefix=row.match(/^(第\d+[页行]|段\d+|幻灯片 \d+|.{1,40}?\s[A-Z]{1,3}\d+\b)/);if(prefix)where=prefix[1]
  let pg=Number(where.match(/^第(\d+)页/)?.[1]||0),f=c.facts.findIndex(x=>x.doc===i&&x.quote&&x.quote.includes(row.slice(0,14)));
  for(let x of row.matchAll(/(?:≤|≥|>|<)?\s*\d[\d,，]*(?:\.\d+)?(?:\s*、\s*\d+(?:\.\d+)?)*\s*(?:g\s*\/\s*25\s*mm|kPa|MPa|GPa|Nm³|m³|L\s*\/[^ 。]{1,14}|μm|µm|mm|nm|℃|°C|微米|毫米|纳米|万平方米|万平米|亿元|万元|元\/㎡|元|吨|㎡|小时|h\b|天|个月|%|％|批次|批|人次|人月|套|台)/gi)){
   if(/[0-9A-Za-z_]/.test(row[x.index-1]||'')&&!/^\s/.test(x[0]))continue;
   let ref=where;if(/\.xlsx$/i.test(d.file)){let at=[...row.slice(0,x.index+1).matchAll(/(?:^|\s)([A-Z]{1,3}\d+)\b/g)].at(-1);if(at)ref=where.replace(/\s[A-Z]{1,3}\d+$/,' '+at[1])}
   let val=x[0].trim(),key=i+'|'+ref+'|'+val;if(seen.has(key))continue;seen.add(key);
   let hint=row.slice(Math.max(0,x.index-26),x.index+val.length+26).trim(),type=/目标|拟|计划|预算|预计/.test(hint)?'目标假设':/实测|测得|检测/.test(hint)?'实测表述':'材料原文';
   vals.push({doc:i,loc:ref,value:val,hint,type: d.pages?.[pg-1]?.status.includes('OCR')?'OCR 待核':type,f});
   if(vals.length>=200)return vals
  }
 }}
 return vals
}
function autoLab(c){
 let vals=collectNumbers(c);
 return '<div class="inset"><div class="between"><h2>原文量值 · '+vals.length+' 条候选</h2><small>逐页抽取，不自动认定达标</small></div><div class="qGrid">'+vals.map(x=>'<button data-do="quant" data-arg="'+enc(JSON.stringify([x.doc,x.loc,x.value,x.f]))+'"><small>'+enc(x.type)+' · '+enc(x.loc||'查原文')+'</small><b>'+enc(x.value)+'</b><span>'+enc(x.hint)+'</span></button>').join('')+'</div></div>'+(!vals.length?note('未捕获带单位的量值，核查材料完整性。'):'')+dimensions(c,score(c),false)
}
function matchBoxes(lines,page,key,box){
 let norm=s=>s.toLowerCase().replace(/[\s,，]/g,''),kw=norm(key);if(!kw)return 0;
 let all=[...lines,...(page?.boxes||[])],text=all.map(v=>norm(v.s)).join(''),a=text.indexOf(kw),pos=0,hits=0;
 for(let l of all){let s=norm(l.s);
 if(s&&((a>=0&&pos+s.length>a&&pos<a+kw.length)||(a<0&&s.length>2&&(kw.includes(s)||s.includes(kw)||s.length>9&&kw.includes(s.slice(0,8)))))){box(l,'match');hits++}
 pos+=s.length}
 return hits
}
function thumbNav(nav,doc,pg,i,j,serial){
 for(let k=1;k<=doc.numPages;k++)nav.insertAdjacentHTML('beforeend',btn('P'+k,'showPage',[i,k,j].join('/'),pg===k?'on':''));
 nav.scrollTop=Math.max(0,(pg-2)*88)
 const draw=async()=>{for(let a of nav.children){
 if(serial!==previewSeq||!a.isConnected)return;
 if(a.offsetTop+a.offsetHeight<nav.scrollTop||a.offsetTop>nav.scrollTop+480||a.dataset.draw)continue;
 a.dataset.draw='1';
 try{let p=await doc.getPage(+a.dataset.arg.split('/')[1]),w=p.getViewport({scale:1}),v=p.getViewport({scale:Math.min(114/w.width,142/w.height)}),can=document.createElement('canvas');can.width=v.width;can.height=v.height;await p.render({canvasContext:can.getContext('2d'),viewport:v}).promise;a.prepend(can)}catch{}
 }}
 nav.onscroll=draw;draw()
}


const blue='#3368cc',red='#c93432',green='#058566',gray='#617b9e',fmt=x=>Number(x).toLocaleString('zh-CN',{maximumFractionDigits:2}),svg=(w,h,body)=>'<svg viewBox="0 0 '+w+' '+h+'" class="plot" role="img">'+body+'</svg>',rect=(x,y,w,h,fill=blue)=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+h+'" rx="4" fill="'+fill+'"/>',txtAt=(x,y,text,col=gray,align='start',sz=12)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" font-size="'+sz+'" fill="'+col+'">'+enc(text)+'</text>',dot=(x,y,c,r=5)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="white" stroke-width="1.5"/>',bar=(label,n,d,extra='',tone=blue)=>'<div class="scale"><span>'+enc(label)+'</span><i><b style="background:'+tone+';width:'+Math.max(0,Math.min(100,100*n/(d||1)))+'%"></b></i><strong>'+enc(extra||fmt(n))+'</strong></div>';
function spec(c){return [['','','',0],['P03','缺双拉配套承诺','待核',0],['P03','净幅 1,600 mm','上限 1,600',1],['F03','混气组分报告','需外协',0],['F03','高压混气检测','仅常压',0],['X01','需要 ≥1,300℃','目录 ≥1,200',12/13],['F04','NMP 循环','禁入',0]][c.tool||0]}
function focusPlot(c,mode=0){
 const t=c.tool;
 if(!t){const count=new Set(c.facts.filter(f=>f.doc!=null).map(f=>f.dim)).size;return bar('有材料的维度',count,8,count+' / 8')}
 if(t<=2){
 let min=t===1?30:6,max=t===1?34:18,lo=t===1?32:8,hi=t===1?34:15,x=v=>50+(v-min)/(max-min)*232,
 a=t===1?[[31.2],[32.5],[31.8]]:c.engineering.rows.map(r=>mode?[(r[0]+r[1])/2]:r);
 return svg(306,98,rect(x(lo),4,x(hi)-x(lo),73,'#d5f4e9')+[lo,hi].map(v=>rect(x(v)-.7,3,1.4,76,green)+txtAt(x(v),94,v,green,'middle')).join('')+a.map((r,j)=>{
 let y=17+j*23;return txtAt(1,y+4,t===1?'C'+(j+1):'R'+(21+j))+rect(45,y,240,1,'#b9cfe4')+r.map((v,k)=>{let yy=y+(r.length===1?0:k?4:-4),col=v>hi||v<lo?red:k?green:blue;return dot(x(v),yy,col,5)+txtAt(x(v)+(k?7:-7),yy+4,v,col,k?'start':'end',12)}).join('')
 }).join(''))}
 if(t===3)return bar('粉体实测',1,1,'1.72 mmol/g')+bar('复合膜实测',0,1,'文献 28 · 待测',red)
 if(t===4)return bar('总预算',560,560,'560 万')+bar('存款',360,560,'360 万',green)+bar('待决',200,560,'差 200 万',red);
 if(t===5)return bar('目录下界',1200,1300,'1,200℃')+bar('工艺下界',1300,1300,'1,300℃',red);
 return svg(310,93,[42,28,15].map((r,i)=>dot(48,46,['#cadfff','#79adf6',blue][i],r)).join('')+[172,184,178].map((n,i)=>txtAt(110,i*26+23,['中心','中环','外环'][i]+'   '+n+' L/(㎡·h)',blue)).join(''))
}
function heat(c,b){
 return '<div class="heat">'+b.ds.map(d=>{let k=d.rows.filter(f=>!f.closed),s=k.some(x=>x.kind==='bad')?'bad':k.some(x=>x.kind==='ask')?'ask':k.length?'good':'',f=d.lead;
 return '<button class="hcell '+s+'" data-do="dim" data-arg="'+d.i+'"><span class="between"><b>'+dims[d.i]+'</b><small>'+d.rows.length+' 条</small></span><span class="dots">'+(k.map(r=>'<i class="'+r.kind+'"></i>').join('')||'—')+'</span><span>'+enc(f?.title||'等待材料')+'</span>'+(halt(c,b)?'':'<small>独立影响 '+sign(d.delta)+' 点</small>')+'</button>'}).join('')+'</div>'
}
const field=(label,id,v,max=1e10)=>lab(label,inp(id,v,'number','min="0" max="'+max+'" step="any"'));
const valueNum=(id,def=0)=>$(id)&&$(id).validity.valid&&$(id).value!==''?+$(id).value:def;
function revenue(a){return a.reduce((v,x)=>v*x,60)/10000}
function workshop(c){
 let t=c.tool,e=c.engineering,f=c.facts.filter(x=>x.preset),s=(i,label)=>f[i]?sourceBtn(f[i].doc,f[i].loc,label,c.facts.indexOf(f[i])):'';
 if(!t)return autoLab(c);
 const titles=['','同一张母片 · 三个中心样','三卷剥离力 · g/25mm','粉体与膜片的证据边界','四期资金计划　/　万元','外协炉温下界　/　℃','同炉同盘　/　φ340 mm'];
 return '<div class="inset"><div class="duo"><section><div class="between"><h2>'+titles[t]+'</h2>'+s(0,'原档')+'</div><div id="focusPlot">'+focusPlot(c)+'</div>'+
 [null,'<div class="strip"><b>边部 ×</b><b>C1</b><b>C2</b><b>C3</b><b>边部 ×</b></div><p>纵向目标 ≥32 MPa，2 条偏低。三条边部夹口失效。</p>'+s(1,'纵向原表')+s(2,'剔除记录'),
 lab('蓝 · 卷中　绿 · 边部　红 · 超限',sel('avg',['逐点核对','仅看均值 · 风险演示'],0))+'<b id="meanVerdict">R22 右边 16.4，超过 15</b>　'+s(0,'F7 原值'),
 '<p>原料吸附与分离系数分开评价。循环 100 次后保留率 ≥86% 尚须同样件验证。</p>'+s(1,'循环目标'),
 [95,145,125,95].map((n,i)=>bar('第 '+(i+1)+' 期',n,150,n+' 万')).join('')+'<b>合计 460 万，较总投资少列 100 万</b>',
 field('输入书面覆盖温度 ℃','thermal',1200,4000)+'<b id="degrees">目录尚差 100℃ 的覆盖证明</b> '+s(4,'设备规格'),
 lab('定位取样点',sel('ring',['中心','中环','外环'],0))+'<b id="rings">纯水 172 L/(㎡·h)　泡点 12.6 kPa</b>'
 ][t]+'</section><section>'+[null,
 '<h2>同合同归并</h2>'+bar('主债权',800,1600,'800 万')+lab('质押口径',sel('pledge',['按合同去重','按专利重复计算 · 反例'],0))+'<b id="pledgeVal">2 件专利 · 1 个合同 · 800 万</b>'+s(3,'查质押公告'),
 '<h2>粒径边界　/　μm</h2>'+sel('grain',['严格小于 50','小于或等于 50'],0)+'<div id="grainPlot"></div>'+s(2,'核对 C15')+'<p>同视场 F22 计一次面积。扫描总面积 3 ㎡。</p>',
 '<h2>专项重合核对</h2>'+['粉体 1.72','干膜 15–25 μm','百次 ≥86%','样件前缀不同'].map((x,i)=>bar(x,i===3?0:1,1,i===3?'核编号':'重合',i===3?gray:red)).join('')+sel('fund',['看考核任务','看拨款边界'],0)+'<p id="fundVal">3 项重合，暂不认定重复资助。</p>'+s(3,'查任务书')+s(4,'专项台账'),
 '<h2>资金可用性</h2>'+sel('cash',['仅计已证实时点余额','若意向 200 万全部到账'],0)+'<div id="cashGap">资金缺口 200 万元</div>'+sourceBtn(22,'第1页','存款证明 · 360 万')+s(2,'出资意向')+bar('保全上限',68.4,360,'68.4 万',red)+'<p>可涉及其他财产。不得从现金直接扣减。</p>'+s(3,'财产保全'),
 '<h2>许可边界</h2>'+bar('至 2034-06',1,1,'17 日届满')+sel('licence',['境内约定用途','境外或转许可'],0)+'<p id="licVal">共同所有，境内约定用途独占实施。独占范围须按协议复核。</p>'+s(0,'许可原文'),
 '<h2>浆液工况</h2><div class="kgrid">'+['NMP 浸泡','循环压差','浆液截留率','反洗恢复率'].map(x=>'<b>'+x+'<small>未测</small></b>').join('')+'</div>'+s(1,'核对 I6')+s(3,'工位介质限制')
 ][t]+'</section></div>'+
 (t===2?'<div class="calcBox"><div class="between"><h2>可售产能与申报收入　/　万元</h2>'+s(3,'追溯 D20')+'</div><div class="params">'+['线数','净幅 m','m/min','年小时','可售率 0–1','元 / ㎡'].map((x,i)=>field(x,'prod'+i,e.params[i],i===4?1:1e7)).join('')+'</div><div id="revenue"></div></div>':'')+
 '<h2>逐项回查</h2>'+f.map((x,j)=>'<div class="line">'+s(j,x.title)+'　'+tag('预研人工对照基线')+'　'+btn('补件通知与走访','sop',c.facts.indexOf(x),'link')+'</div>').join('')+'</div>'
}
function refreshTool(c){
 let put=(id,v)=>{if($(id))$(id).innerHTML=v}
 if($('grain')){
 let spots=c.engineering.spots,ok=n=>+val('grain')?n<=50:n<50;
 put('grainPlot',svg(310,68,spots.map(([k,v],j)=>dot(38+77*j,23,ok(v)?green:'#a0b6d5',9)+txtAt(38+77*j,52,k+' · '+v,gray,'middle')).join(''))+'<b>'+spots.reduce((a,[k,v,n])=>a+(ok(v)?n:0),0)+' 点符合 · '+new Set(spots.map(x=>x[0])).size+' 个视场</b>')
 put('focusPlot',focusPlot(c,+val('avg')));put('meanVerdict',+val('avg')?'R22 均值 15.0，掩盖边部超限':'R22 右边 16.4，超过 15');
 let params=c.engineering.params.map((_,i)=>valueNum('prod'+i,-1)),r=revenue(params),h=c.engineering.forecast;
 put('revenue',params.some(x=>x<0)||!Number.isInteger(params[0])?'请核对输入范围及整线数':bar('申报',h,Math.max(h,r),fmt(h))+bar('可售上限',r,Math.max(h,r),fmt(r),green)+bar('收入缺口',Math.max(0,h-r),Math.max(h,r),fmt(Math.max(0,h-r)),red)+'<small>线数 × 净幅 × 车速 × 60 × 小时 × 可售率 × 单价 ÷ 10,000。调参只作推演。</small>')}
 if($('pledge'))put('pledgeVal',+val('pledge')?'反例 1,600 万 · 多算 800 万':'2 件专利 · 1 个合同 · 800 万')
 if($('fund'))put('fundVal',+val('fund')?'关联单位获批 60 万，已拨 48 万，不能计入本项目。':'3 项重合，暂不认定重复资助。')
 if($('cash'))put('cashGap',+val('cash')?'情景缺口 0 万 · 意向尚未兑现':'资金缺口 200 万元')
 if($('thermal')){let n=1300-valueNum('thermal');put('degrees',n>0?'差 '+n+'℃ 的覆盖证明':'温度可覆盖，气氛和温场仍需核实');put('licVal',+val('licence')?'需另核书面授权。':'限境内约定用途独占实施。')}
 if($('ring')){let k=+val('ring');put('rings','纯水 '+[172,184,178][k]+' L/(㎡·h)　泡点 '+[12.6,11.9,12.3][k]+' kPa　'+sourceBtn(21,'通量与泡点初测 G'+(6+k),'通量 G'+(6+k))+sourceBtn(21,'通量与泡点初测 H'+(6+k),'泡点 H'+(6+k)))}
}


// A production scenario is not a sales commitment. Blank claims stay blank.
function ceiling(c){
 let presets=[
 [null,400,'未提取同口径目标','模拟年交付 100 万㎡ × 4 元，待核良率',7,'第17页'],
 [4800,0,'第三年目标 4,800','按线速、可售率与单价复算',11,'幻灯片 16'],
 [null,360,'未提取同口径目标','模拟年交付 30 套 × 12 万，框架无保底',15,'第1页'],
 [2200,2800,'第三年 1,500–2,200','稳定期测算 1,800–2,800 万，含运维',17,'第18页'],
 [1700,1700,'第三年 1,300–1,700','达产组合测算约 1,700 万，含服务',17,'第33页'],
 [1600,1800,'第三年 1,100–1,600','稳定年度预计 1,300–1,800 万',17,'第46页']];
 if(!c.tool)return {target:null,capacity:0,desc:'待核',basis:'手工情景'};
 let [target,capacity,desc,basis,id,loc]=presets[c.tool-1];
 return {target,capacity,desc,basis,id,loc}
}
function stampRef(i,loc,label,idx=-1){
 let d=db.docs[i];if(!d)return '<span>未收录原档</span>';
 return '<span class="stampRef">'+sourceBtn(i,loc,(label?label+' · ':'')+d.file+' · '+(loc||'全件'),idx)+' <small>'+enc(d.hash?.slice(0,12))+'</small></span>'
}
function benchmark(c){
 const b=c.bench;if(!b)return note('未选定同口径标准，需补充可比工况。');
 let spec=['GB/T 36363-2018 · ASTM D882','ASTM D3330/D3330M','ASTM D1434','ASTM D1434','SEMI F38 / F43 / F70','ISO 175:2010'][c.tool-1];
 let comp=['湿法基膜 9 μm','NSA22T / NSA32T，25 μm','PUPP-8% · 57℃','聚酰亚胺中空纤维','终端过滤 · 316L 与镍基','深层滤芯与烧结盘'][c.tool-1];
 let rows=[['方法与边界',spec,c.tool===6?1:0],['可比指标',comp+' · '+b.technical,0],['价格与成本',b.cost+([1,3,4,5,6].includes(c.tool)?' 同口径售价区间未披露。':''),1]];
 return '<div class="benchGrid"><b>技术经济对标</b>　'+tag('底档实证 · 可回跳')+rows.map(([name,t,k])=>'<div><b>'+name+'</b><div>'+enc(t)+stampRef(b.ref,'第'+(b.page+k)+'页')+'</div></div>').join('')+'</div>'
}
function bounds(c,v){
 let q=ceiling(c),scale=Math.max(q.target||0,v.som,v.cap,1);
 return '<h3>申报、情景与供给 · 万元 / 年</h3>'+bar('BP 目标上沿',q.target||0,scale,q.target?fmt(q.target):'未披露',gray)+bar('情景 SOM',v.som,scale,fmt(v.som))+bar('供给试算',v.cap,scale,v.cap?fmt(v.cap):'待补',green)+
 '<small>'+enc(q.desc)+'　'+sourceBtn(q.id,q.loc,'申报锚点')+'</small><small>'+enc(q.basis)+(c.tool===5?sourceBtn(17,'第32页','产品组合'):c.tool===2?sourceBtn(9,'Sheet4_车速良率与产能上限底稿 D20','产能底稿'):'')+'</small>'+
 '<p><b>'+(v.cap?'情景可实现上界 '+fmt(v.roof):'供给待核')+'</b>　'+(q.target&&v.cap?'申报缺口 '+fmt(Math.max(0,q.target-v.cap)):'')+'</p><small>情景上界取 SOM 与供给较低值。供给为模拟或规划假设，非已验证产能。毛利率 '+fmt(v.margin)+'% → 售价降 20% 后 '+fmt(v.stress)+'%。</small>'
}

const mouths=['BP 申报','行业基准','下游反推'],levels=['保守','基准','乐观'];
function marketData(c,p=c.marketCase?.params||c.bench?.plan||[0,0,0,0,0,0,0],level=c.marketCase?.level??1){
 let [qty,use,unit,cost,reach,share,max]=p,coeff=[.8,1,1.2][level],tam=qty*use*unit*coeff/10000,sam=tam*reach/100,som=sam*share/100,cap=max||0;
 if(!c.engineering&&!max&&!c.marketCase&&arguments.length<2){cap=ceiling(c).capacity;p=[...p];p[6]=cap}
 if(c.engineering)cap=revenue([...c.engineering.params.slice(0,5),unit]);
 return {c,params:p,level,tam,sam,som,cap,roof:cap?Math.min(som,cap):null,margin:unit?100*(1-cost/unit):null,stress:unit?100*(1-cost/(unit*.8)):null}
}
function marketPlot(v){
 let {tam,sam,som,cap,roof,margin,stress,level}=v;
 if(!tam)return note('请输入出货基数、单耗和价格。没有数据时不推断市场容量。');
 return '<div class="duo"><section><h3>年市场容量 · 万元　'+tag(levels[level])+'</h3>'+svg(345,130,[tam,sam,som].map((n,i)=>{let w=165*n/tam;return rect(54+(165-w)/2,7+41*i,w,31,[blue,'#6396ef',green][i])+txtAt(1,27+i*41,['TAM','SAM','SOM'][i],gray,'start',14)+txtAt(339,27+i*41,fmt(n),'#143885','end',15)}).join(''))+
 '<small>总需求 → 可服务范围 → 拟获份额。条宽按金额等比。</small></section><section>'+bounds(v.c,v)+'</section></div>'
}
function compare(c,v){
 let b=c.bench||{},idx=c.docs.find(i=>/pdf|pptx|docx/i.test(db.docs[i].file))??c.docs[0];
 return '<div class="compare"><div><b>01　申请方自述</b><em>底档原述</em><p>'+enc(b.claim||'未提取到可核容量，按 BP 核实口径。')+'</p>'+sourceBtn(b.bid??idx,b.bpg?'第'+b.bpg+'页':'','申报原件')+'</div><div><b>02　行业基准</b><em>底档实证</em><p>'+enc(b.standard||'待补可比型号')+'　'+enc(b.technical||'')+'</p>'+sourceBtn(b.ref,'第'+b.page+'页','2026 汇编 · p'+b.page)+'</div><div><b>03　单耗与成本</b><em>底档算例</em><p>'+enc(b.cost||'先访谈客户并补全询价记录。')+'</p>'+sourceBtn(b.ref,'第'+(b.page+1)+'页','核算边界 · p'+(b.page+1))+'</div></div>'+
 (c.tool===2?'<div class="duo"><div>'+bar('申报锚点',3,5.8,'3 元/㎡')+bar('预算下界',3.2,5.8,'3.2 元/㎡')+bar('预算上界',5.8,5.8,'5.8 元/㎡')+'</div><div>'+bar('第三年目标',4800,4800,'4,800 万')+bar('原表产能',revenue(c.engineering.params),4800,fmt(revenue(c.engineering.params))+' 万',red)+sourceBtn(c.engineering.sheet,'Sheet4_车速良率与产能上限底稿 D20','原表 D20 · 产能')+'</div></div>':'')
}
function market(c){
 let v=marketData(c),m=c.marketCase||{},unit=c.bench?.unit||'单位';
 return '<div class="inset money"><div class="between"><h2>市场空间与商业尽调　<span class="assumption">显式假设 · 可调</span></h2>'+btn('市场报告','memo',2)+'</div><div id="marketPlot">'+marketPlot(v)+'</div>'+compare(c,v)+benchmark(c)+benchRows(c)+
 '<div class="between"><b>下游反推 · 模拟假设，未核实</b>'+sel('scenario',levels,v.level)+'</div><div class="params">'+['出货基数 / 年','单耗 '+unit,'单价 / 元','成本 / 元','可覆盖 %','拟获取 %','产能 / 万元'].map((l,j)=>c.engineering&&j===6?'<small>按原表线速、可售率及本次单价复算</small>':field(l,'market'+j,v.params[j],j===4||j===5?100:1e10)).join('')+'</div><small>总需求 = 基数 × 单耗 × 单价 × 需求系数（0.8 / 1 / 1.2）。示例预填均为情景参数，询价与交付量分开核实。</small>'+
 '<p>客户导入　'+enc(c.bench?.chain||'送样 → 小批 → 放量 → 验收')+'</p><div class="fields">'+lab('采信口径',sel('mouth',['待复核',...mouths],m.mouth||0))+lab('认证周期与账期',inp('custTerms',m.terms||'待客户确认'))+'</div>'+lab('采信理由、单价依据及市场锚点',area('marketReason',m.why||''))+btn('记录本版测算','marketSave','','primary')+' '+tag(m.time?'已存 '+m.time:'未采信')+'</div>'
}
function takeMarket(c){
 let params=Array.from({length:7},(_,i)=>i===6&&c.engineering?0:valueNum('market'+i,-1));
 return params.includes(-1)?null:marketData(c,params,+val('scenario'))
}
const packs=['初创启航包','加速成长包','精耕企业包','产业领军包'],deals=['现金与科创券','服务费转股','种子直投陪跑','外协转介'];
function deal(c){
 let v=c.deal||{};panel('合作与验证费用','<div class="stack">'+tag('模拟报价 · 万元，待审批')+'<div class="kgrid">'+deals.map((x,i)=>btn(x,'route',i,i===(v.route||0)?'on':'')).join('')+'</div>'+lab('服务包',sel('pack',packs,v.pack||0))+'<div class="fields">'+field('测试费','fee',v.fee??8)+field('中试费','pilot',v.pilot??12)+field('空间与水电','rent',v.rent??4)+field('拟抵券额 · 限测试费','offset',v.offset??0)+'</div>'+lab('折股比例 2–8%　'+tag('模拟'),inp('equity',v.equity??4,'range','min=2 max=8 step=.5'))+field('直投 50–100 万','seed',v.seed??50,100)+'<div id="settle"></div><small>服务与直投分别核算。创业注册、研发加计扣除辅导、Pre-A 融资对接仅作服务建议。</small>'+['技术服务','扶持','投资'].map((s,i)=>lab(s,inp(['service','support','invest'][i],c[['service','support','invest'][i]]||''))).join('')+'</div>',btn('记录合作建议','routeNote','','primary'),'deal');routeMode=v.route||0;quoteDeal(c)
}
let routeMode=0;
function quoteDeal(c){
 if(!$('settle'))return;
 let [fee,pilot,rent,offset,equity,seed]=['fee','pilot','rent','offset','equity','seed'].map(x=>valueNum(x,-1)),net=fee+pilot+rent-offset;
 let ok=Math.min(fee,pilot,rent,offset)>=0&&offset<=fee&&(routeMode!==2||seed>=50);
 let result=routeMode===3?'外协转介 · 暂停入孵':routeMode===1?'拟折股 '+equity+'% · 折算投后 '+fmt(net*100/equity)+' 万元':'应付现金 '+fmt(net)+' 万元'+(routeMode===2?' · 拟另投 '+seed+' 万元':'');
 $('settle').innerHTML=ok?bar('服务合计',net+offset,net+offset,fmt(net+offset))+bar('券后服务',net,net+offset,fmt(net),green)+'<b>'+result+'</b>':note('请核对正数范围、科创券上限及种子金额。')
 return ok?{route:routeMode,pack:+val('pack'),fee,pilot,rent,offset,equity,seed,result}:null
}
function sop(c,j){
 let f=c.facts[j];if(!f)return;
 panel('补件与走访 · '+c.id,'<div class="stack">'+tag('企微预览 · 未发送')+'<div class="bubble"><b>请补充　'+enc(dims[f.dim])+'</b><p>本次只需追加本项的原始凭据，请注明版本、日期和负责人，其他文件无需重传。</p>'+enc(['项目分工表及可用人月','带样号、单位和工况的测试原件','各批次制样记录与取样图','工位参数、介质清单与连续机时','客户签章的收样或测试反馈','分期资金计划与到账凭据','许可文本及有效期','相关事项最新状态证明'][f.dim])+'</div><h2>内部走访提纲</h2><b>'+enc(f.title)+'</b><ol><li>'+enc(f.ask)+'</li><li>请经办人出示'+enc(f.file||'原始台账')+'，核对 '+enc(f.loc)+' 的原始版本。</li><li>谁负责签字，哪个条件变化会影响交付？请锁定下次取证日期。</li></ol>'+sourceBtn(f.doc,f.loc,'看证据',j)+'</div>',btn('收到补件','supp',f.dim,'primary'))
}
function memo(c,n){
 if(!manager())return;if([1,2].includes(Object.keys(c.votes||{}).length))return snack('盲评进行中，报告暂缓生成。');close();let r=ruling(c),v=marketData(c),m=c.marketCase,b=score(c),z=c.dec,top=['候选项目初筛尽调与分级评估单','概念验证技术评估报告','市场与商业尽调报告'],ids=c.docs.filter(i=>db.docs[i]);
 if(view!=='print')oldPos=scrollY;view='print';$('toast').textContent='';
 let tiles=c.facts.map((f,i)=>'<div class="sourceLine"><b>'+enc(f.title)+'</b><p>'+enc(f.detail)+'</p>'+stampRef(f.doc,f.loc,'',i)+' <small>'+(f.preset?'预研人工对照基线':'')+'</small></div>');
 let votes=r.pts&&r.pts.length===3?r.pts.map((p,i)=>bar(roles[i+1],p,1000,(p/10).toFixed(1))).join(''):'未收齐三票，不披露分项';
 let basis='<h2>客观核对与底档</h2><p>'+enc(c.track+' 轨 · TRL '+(c.checked||'待核')+' · '+ids.length+' 份留档')+'</p>'+gates.slice(0,c.track==='I'?5:8).map((x,i)=>'<p>'+tag(c.gates[i]||'待核')+'　'+enc(x)+'</p>').join('')+(c.tool?stampRef(23,'段30','预筛标准'):'');
 let comments='<h2>专家与投资复核</h2>'+votes+'<p>'+enc(r.msg)+'</p><p>'+enc(c.reason||'无补充意见')+'</p>'+(r.pts?.length===3?Object.entries(c.votes||{}).map(([j,x])=>'<p>'+enc(roles[j]+'　'+(x.memo||'未附意见'))+'</p>').join(''):'')+'<h3>三向建议</h3><div class="advice">'+['service','support','invest'].map((k,i)=>'<p>'+['技术服务','扶持','投资'][i]+'　'+enc(c[k]||'待核')+'</p>').join('')+'</div><p>'+enc(halt(c,b)||'假设推演 '+pct(b.out)+' · 未校准')+'</p><p>'+enc(z?.opinion||'待主任审阅')+'</p><p>'+enc(z?.next||priority(c)?.ask||'待核')+'</p>';
 let factRows='<div class="factsPaper">'+tiles.join('')+'</div>',ref=ceiling(c),proof=ref.id!=null?'<div class="capref">'+stampRef(ref.id,ref.loc,'申报口径')+(c.tool===2?stampRef(9,'Sheet4_车速良率与产能上限底稿 D20','产能'):c.tool===5?stampRef(17,'第32页','供给'):'')+'</div>':'';
 printed=pageTop('文档中心','',btn('返回原单','back')+['评估单','技术报告','市场报告'].map((s,i)=>btn(s,'memo',i,n===i?'on':'')).join('')+btn('打印 / 存为 PDF','print','','primary','file')).replace('topline','topline noprint')+
 '<article class="paper memo"><div class="stamp">'+(n===0&&z?'已签认 · '+enc(r.label):'复核草稿')+'</div><div class="caseID">'+document.querySelector('.brand svg').outerHTML+'　膜研　/　模拟　 ·　'+enc(c.id)+'</div><h1>'+top[n]+'</h1><p>'+enc(c.title)+'　'+enc(c.subject||'筹建主体')+'</p><small>依据指纹　'+enc(db.docs[ids[0]]?.hash.slice(0,20)||'未归档')+'　　'+enc(iso())+'</small>'+
 (n===0?'<div class="duo"><section>'+basis+'</section><section>'+comments+'</section></div>'+factRows:n===1?'<div class="duo techCompare"><section><h2>关键测试</h2>'+focusPlot(c)+'</section><section>'+benchmark(c)+'</section></div>'+factRows:
 '<h2>市场容量 · '+enc(m?mouths[m.mouth-1]:'情景试算，尚未采信')+'</h2>'+marketPlot(v)+proof+benchmark(c)+'<h2>显式假设与导入节奏</h2><p>'+enc('出货基数 '+fmt(v.params[0])+' 件 / 年 × 单耗 '+fmt(v.params[1])+' '+(c.bench?.unit||'单位')+' / 件 × 单价 '+fmt(v.params[2])+' 元，覆盖 '+v.params[4]+'%，拟获 '+v.params[5]+'%，单位成本 '+fmt(v.params[3])+' 元。')+'</p><p>'+enc(c.bench?.chain||'客户导入待核')+'　'+enc(m?.terms||'认证周期及账期待核')+'</p><p>'+enc(m?.why||'预设参数仅用于模拟。')+'</p><div class="contract"><b>合作条款　</b>'+enc(c.deal?packs[c.deal.pack]+' · '+c.deal.result:'待配置合作结构')+'</div>'+c.facts.map((f,i)=>[4,5].includes(f.dim)?tiles[i]:'').join(''))+
 '<hr><p>编制 __________　复核 __________　签认 '+enc(!n&&z?'授权主任 '+z.time:'__________')+'</p></article>';render();scrollTo(0,0)
}


function loadBars(){
 let owners=[...new Set(db.board.map(x=>x.owner))];return '<div class="ownerbars">'+owners.map(s=>{let n=capacity(s);return '<div><b>'+enc(s)+'</b><span class="ticks">'+[1,2,3].map(i=>'<i class="'+(n>=3?'no':n>=i?'pass':'')+'"></i>').join('')+'</span>'+n+'/3 '+(n>=3?'满载':'可排')+'</div>'}).join('')+'</div>'
}
const capacity=(s,id)=>db.board.filter(x=>x.owner===s&&x.m!==12&&x.id!==id).length;
function lanes(r){
 return '<span class="ticks dozen">'+Array.from({length:12},(_,i)=>'<i class="'+(i<r.m?'pass':'')+'"></i>').join('')+'</span><span class="between">技术门禁 '+enc(r.gate)+' <span class="ticks">'+[1,2,3,4].map(i=>'<i class="'+(i<=Number(r.gate.slice(1))?'pass':'')+'"></i>').join('')+'</span></span><span class="tiny">'+(r.original&&r.original!==r.due?'基线 '+enc(r.original)+' → '+enc(r.due):'计划 '+enc(r.due))+'</span>'
}
function customer(k){
 close();let c=get(),r=k>=0?db.board[k]:db.board.find(r=>r.id===cur);
 const safe={name:r?.title||c.title,m:r?.m||1,due:r?.due,tech:r?.tech,market:r?.market};
 view='print';oldPos=scrollY;printed='<div class="portal"><div class="between"><b>项目方进度预览　·　模拟</b>'+btn('退出预览','leavePortal',k)+'</div><h1>'+enc(safe.name)+'</h1><div class="bubble"><b>'+enc(stepNames[safe.m-1])+'</b><div class="ticks dozen">'+Array.from({length:12},(_,i)=>'<i class="'+(i<safe.m?'pass':'')+'"></i>').join('')+'</div>当前节点 M'+safe.m+' / 12　下次核对 '+enc(safe.due||'待约定')+'</div><h2>交付进展</h2><p>技术报告 '+enc(safe.tech||'未提交')+'　市场报告 '+enc(safe.market||'未提交')+'</p><h2>请配合</h2><p>'+(!r?'请备齐样品编号、检测条件和原始记录。':[safe.tech,safe.market].includes('退回补充')?'请按通知追加相关证明。':'等待项目经理确认下一节点。')+'</p></div>';render();$('bar').innerHTML='';$('app').querySelector('.foot')?.remove()
}
function resourcesPro(){
 let c=get(),sp=spec(c);
 return pageTop('设备工位','四周窗口 · 占用以记录为准',btn('匹配需求','match','','primary','lens'))+
 '<div class="panel inset"><div class="between"><b>当前需求　'+enc(c.short||c.title)+'</b>'+sourceBtn(db.label==='赛包离线'?28:null,'','设备原台账')+'</div><div class="params">'+field('净幅 mm','wantmm',c.tool===2?1600:0)+field('温度 ℃','wanttemp',c.tool===5?1300:0)+field('连续 h','needhrs',90)+field('可用 h · 试算','havehrs',48)+lab('介质',sel('nmp',['一般工况','含 NMP'],c.tool===6?1:0))+lab('查工位',inp('resquery','','search'))+'</div><div id="overlay"></div><div id="zones"></div></div>'
}
function redrawR(){
 if(!$('zones'))return;let mm=valueNum('wantmm'),temp=valueNum('wanttemp'),nmp=+val('nmp'),hours=valueNum('needhrs'),able=valueNum('havehrs'),sp=spec(get());
 $('overlay').innerHTML=bar('连续机时假设',Math.min(able,hours),hours,able+' / '+hours+' h　'+(able<hours?'缺 '+fmt(hours-able)+' h':'可覆盖'),able<hours?red:green);
 $('zones').innerHTML=['共享中试线','自有表征与测试','特种与外协'].map((s,k)=>{
 let rs=db.resources.map((x,i)=>({x,i})).filter(({x})=>(x[0].startsWith('X')?2:x[0].startsWith('P')?0:1)===k&&x.join(' ').includes(val('resquery')));if(!rs.length)return '';
 return '<div class="between zoneTitle"><h2>'+s+'　'+rs.length+'</h2><small>12/21　 ·　12/28　 ·　01/04　 ·　01/11　　浅色未排明</small></div>'+rs.map(({x,i})=>{
 let [id,name,org,use,lim,status,plan]=x,hot=id===sp[0],why=nmp&&/NMP/.test(lim)&&/禁|拒|未投/.test(lim)?'介质受限':id==='P03'&&mm&&(mm>1600||mm<800)?'幅宽超界':id==='X01'&&temp>1200?'温度待证':'',days=new Set();
 if(db.base)for(let m of plan.matchAll(/(\d{2})\s*(?:至\s*(\d{2})\s*)?日/g)){for(let d=+m[1];d<=+(m[2]||m[1]);d++)days.add(d)}
 return '<div class="machine '+(hot?'current':'')+'"><div>'+btn(id+'　'+name,'res',i,'link long')+(db.base?sourceBtn(28,findSpot(id).replace(/ B(\d+)$/,' H$1'),'排期原表'):'')+'<small>'+enc(use)+'</small></div><div>' +tag(why||status,why?'bad':'')+'<small class="limits">'+enc(lim||'工况待核')+'</small>'+(id==='P03'?bar('幅宽',mm,1600,mm+'/1600'):id==='X01'?bar('温度',1200,temp||1200,'≥1200℃'):'')+'</div><div><div class="week">'+Array.from({length:28},(_,j)=>'<i class="'+(days.has(j+21)?/清|维护|改造/.test(status)?'busy':'busy2':'')+'"></i>').join('')+'</div><small>'+enc(plan)+'</small></div></div>'
 }).join('')
 }).join('')
}
function river(c){
 if(!c.tool)return '';
 let lanes=['工商变更','专利质押','司法履行','环评专项','宣传回执'],a=c.signals||[];
 let cat=x=>x.doc>=29&&x.doc<=66?0:x.doc>=67&&x.doc<=79?1:x.doc>=80&&x.doc<=100?2:x.doc>=101&&x.doc<=106?3:4;
 return '<div class="inset rivers"><div class="between"><b>交叉取证　·　'+a.length+' 条</b><small>按原件日期排序　→　未载日期单列在末端</small></div>'+lanes.map((l,i)=>'<div class="river"><small>'+l+'</small><div>'+(!a.some(s=>cat(s)===i)?'<small>本批未收录 · 待核</small>':'')+a.filter(s=>cat(s)===i).sort((x,y)=>(x.date||'9999').localeCompare(y.date||'9999')).map(s=>'<button class="'+(s.side==='相反'?'risk':'')+'" title="'+enc(s.title)+'" data-do="inspect" data-arg="'+enc(JSON.stringify([s.doc,s.loc,c.facts.findIndex(x=>x.doc===s.doc&&x.loc===s.loc)]))+'">'+enc((s.date?s.date+' · ':'')+riverName(s))+'</button>').join('')+'</div></div>').join('')+
 tension(c)+'</div>'
}
function deltas(c){
 return (c.changes||[]).map(t=>'<div class="inset"><b>版本回放　'+enc(t.time)+'</b><div class="duo"><section>初测　'+sourceBtn(t.old,t.loc,t.title)+'<p>'+enc(t.before)+'</p></section><section>复测　'+sourceBtn(t.doc,t.excerpt||'',db.docs[t.doc]?.file)+'<p>'+enc(t.excerpt||db.docs[t.doc]?.text?.slice(0,360))+'</p><small>经办说明　'+enc(t.reason)+'</small>'+tag(t.result||'仅此项待核')+'<p>登记当时 · 重开 '+(t.gate?1:0)+' 项资格，保留 '+(t.kept??'待核')+' 项通过</p>'+'</section></div></div>').join('')
}
const dirtyGate=(c,j)=>{let keep=c.verified;resetRound(c,'补充核验');c.gates=[...c.gates];if(j>=0&&j<c.gates.length)c.gates[j]='待补';else c.verified=keep}
function refreshSelect(c){
 if(!$('addDim'))return;let i=+val('addDim');
 $('chooseOld').innerHTML=lab('对应原疑点', '<select id="issue"><option value="-1">新增独立材料</option>'+c.facts.map((f,j)=>f.dim===i&&!f.closed?'<option value="'+j+'">'+enc(f.title)+'</option>':'').join('')+'</select>')+lab('仅重开所涉资格项',sel('oneGate',['不涉及资格',...gates.slice(0,c.track==='I'?5:8)],0));
 if($('issue').options.length===2)$('issue').selectedIndex=1
}
function dispatchLens(k,a,c,i){
 if(!manager()&&!['inspect','proof','full','pin','dockWidth'].includes(k))return false;
 switch(k){
 case 'topic':topic(c,i);break;
 case 'dSave':{let q=checklist.flat()[i],h=indexHits(c,Math.floor(i/18),q)[+val('ddWhich')];if(!h||!val('ddReason')||c.dec)return err('请填写复核依据。');(c.dd??={})[q]={doc:h.j,where:h.where,why:val('ddReason'),time:iso()};commit('尽调复核 · '+q);break}
 case 'quant':{let [doc,loc,value,f]=JSON.parse(a);if(/\.xlsx|\.csv/i.test(db.docs[doc].file))inspect(doc,loc,f);else previewPage(doc,Number(loc.match(/^第(\d+)页/)?.[1]||1),f,false,loc,value);break}
 case 'inspect':inspect(...JSON.parse(a)).catch(()=>err('原件定位失败，请核对档案指纹。'));break;
 case 'proof':{let [i,s]=JSON.parse(a);inspect(i,s,-1,true).catch(()=>err('无法读取阅览件'));break}
 case 'bytes':case 'getPDF':fetchBytes(i,k==='getPDF').then(b=>b?download(b,db.docs[i].file+(k==='getPDF'&&!/\.pdf$/i.test(db.docs[i].file)?'.pdf':''),k==='getPDF'?'application/pdf':'application/octet-stream'):err('当前没有原件，请重新选择同一文件。')).catch(e=>err(e.message));break;
 case 'printSource':printText(i);break;
 case 'pin':pinDock=!pinDock;sheet.querySelector('[data-do=pin]').textContent=pinDock?'已固定':'固定';break;
 case 'full':sheet.classList.toggle('wide');break;
 case 'memo':memo(c,i);break;
 case 'route':routeMode=i;($('draftPane')||sheet).querySelectorAll('[data-do=route]').forEach((b,j)=>b.classList.toggle('on',j===i));quoteDeal(c);break;
 case 'sop':sop(c,i);break;
 case 'meeting':meeting=!meeting;boardFilter=0;render();break;
 case 'portal':customer(i);break;
 case 'leavePortal':printed='';view=i<0?'desk':'board';render();break;
 case 'marketSave':{let v=takeMarket(c);if(c.dec||!v||!v.tam||!val('marketReason')||!+val('mouth'))return snack('请在签发前核对参数、采信口径和依据。');(c.marketHistory??=[]).push(c.marketCase||null);delete v.c;c.marketCase={...v,mouth:+val('mouth'),why:val('marketReason'),terms:val('custTerms'),time:iso()};commit('市场假设已记录 · '+mouths[c.marketCase.mouth-1]);break}
 default:return false
 }
 return true
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(sheet.open){e.preventDefault();close()}else if($('draftPane'))render();else if(view==='print'){printed='';view='desk';render()}}})
document.addEventListener('input',e=>{
 let k=e.target.id;
 if(k==='dockWidth')document.body.style.setProperty('--dock',e.target.value+'vw');
 if(k==='addDim')refreshSelect(get());
 if(k==='scenario'||/^market\d/.test(k)){let v=takeMarket(get());$('marketPlot').innerHTML=v?marketPlot(v):note('核对数值范围')}
 if(e.target.closest('#draftPane')||e.target.closest('#sheet')&&drawerKey==='deal')quoteDeal(get())
 if(e.target.closest('#zones')||['resquery','nmp','wantmm','wanttemp','needhrs','havehrs'].includes(k))redrawR();
 if(e.target.closest('#detail')&&tab===6)refreshTool(get())
})


let pendingFiles=[],importing=false,job=0;
function intake(c,dim){
job++;pendingFiles=[];importing=false;
panel(c?'追加补件 · '+c.id:'收件 · 新建候选项目','<div class="stack">'+note('仅使用获准的模拟材料。文件在本浏览器解析。单文件或多个附件属于同一申请。跨项目请分别登记。')+
lab('材料或同项目 ZIP',inp('files','','file','multiple accept=".pdf,.png,.jpg,.jpeg,.bmp,.webp,.docx,.xlsx,.pptx,.csv,.txt,.md,.zip,.json,.eml,.html,.log,.xml"'))+
'<div id="fileResult" class="sub">支持 PDF、现代 Office、文本和数据表。PDF、图片在本机逐页识别。拖放到这里也可导入。</div>'+
(c?lab('补件影响的维度',sel('addDim',dims,dim??1))+'<div id="chooseOld"></div>'+lab('补件说明',area('addWhy','','本次补的是什么？现有疑点仍保留。')):lab('项目名称',inp('newTitle'))+lab('主体',inp('newOrg'))+lab('建档类型',sel('initOrg',['企业或团队','高校筹建 · 暂无公司'],0))+'<div class="fields">'+lab('自报 TRL',inp('newTrl','','number','min="1" max="9"'))+lab('受理编号',inp('newId','SV-'+crypto.randomUUID().slice(0,8).toUpperCase()))+'</div>'+lab('团队分工',area('newTeam')))+
lab('粘贴模拟材料或追加摘录',area('raw','','可直接粘贴带单位、条件与结论的原文。'))+btn('分析材料','analyze')+'<div id="extract"></div></div>',btn(c?'登记补件':'核对后建档','storeFiles',c?'add':'new','primary'),c?'add':'new');if(c)refreshSelect(c)}
async function processFiles(){
let n=++job;pendingFiles=[];importing=true;let box=$('fileResult');let files=Array.from($('files').files),pos=0;showProgress('准备读取 '+files.length+' 份材料',0,files.length);
try{for(let f of files){if(n!==job)return;showProgress(f.name,pos++,files.length);try{let a=await parseFile(f);if(n!==job)return;pendingFiles.push(...a)}catch(e){pendingFiles.push({file:f.name,status:'未解析 · '+problem(e),text:'',reject:true})}}
if(n!==job)return;box.innerHTML='<progress value="1" max="1"></progress>完成 '+pendingFiles.length+' 个文件 · 损坏或加密文件不入档'+pendingFiles.map(d=>'<p>'+enc(d.file)+'　'+tag(d.status,d.text?'good':'ask')+'</p>').join('');if(n===job)analyze()
}finally{if(n===job)importing=false}}
function originals(){return pendingFiles.filter(d=>!d.reject).concat(val('raw')?[{file:'文本摘录',text:val('raw'),status:'已解析'}]:[])}
function analyze(){let docs=originals(),a=factsFor(docs),m=readTitle(docs);
if($('newTitle')){for(let [id,key] of [['newTitle','title'],['newTeam','team'],['newTrl','trl'],['newOrg','org']])if(!val(id)||$(id).dataset.inferred===val(id)){$(id).value=m[key];$(id).dataset.inferred=m[key]}}
$('extract').innerHTML=(docs.some(d=>/配方|组分|助剂|工艺参数|保密/.test(d.text))?tag('本地保密锁 · 配方与参数仅在本机，不进入授权查询'):'')+note('规则匹配 '+a.length+' 条候选。原文需逐条核查。')+a.slice(0,10).map(x=>'<div class="line">'+tag(dims[x.dim])+' '+enc(x.detail)+'</div>').join('')}
async function storeFiles(c,add){
if(importing)return err('请等待解析完成。');let docs=originals(),n=job;
if(!docs.some(x=>x.text?.trim()))return err('请先放入可读材料或粘贴原文。');
let id=add?c.id:val('newId');if(!add&&(!id||!val('newTitle')||db.cases.some(x=>x.id===id)||db.board.some(x=>x.id===id)))return err('请填项目名称，使用未占用的受理编号。');
if(!add&&val('newTrl')&&!/^[1-9]$/.test(val('newTrl')))return err('TRL 请填 1 至 9 的整数，未知时留空。');
if(add&&(!val('addWhy')||c.dec))return err('请写补件说明。已签项目须先另开复核轮次。');
for(let d of docs)if(!d.hash)d.hash=await fileHash(new TextEncoder().encode(d.text));if(n!==job||!sheet.open)return;
let seen=new Set((add?c.docs:[]).map(i=>db.docs[i]?.hash));let fresh=docs.filter(d=>{if(seen.has(d.hash))return false;seen.add(d.hash);return true});
if(!fresh.length)return err('相同材料已登记，未重复计权。');
if(fresh.reduce((n,d)=>n+d.text.length,0)>1100000)return err('本次提取文本超过 110 万字，请按单个项目分开导入。');
try{for(let d of fresh){showProgress('归档与 PDF　'+d.file,fresh.indexOf(d)+1,fresh.length);await makeReadingCopy(d);await archiveBytes(d);await keepPages(d)}}catch{return err('浏览器无法留存原件，请释放空间后再试。')}if(n!==job||!sheet.open)return;let idx=fresh.map(d=>{let i=db.docs.findIndex(z=>z.hash===d.hash&&z.text);if(i>=0)return i;return db.docs.push(d)-1});
if(add){let dim=+val('addDim'),old=c.facts[+val('issue')],key=crypto.randomUUID();c.docs.push(...idx);let item={dim,title:'新补件 · 待核对',detail:val('addWhy'),kind:'ask',file:fresh[0].file,doc:idx[0],loc:'本次追加',quote:fresh[0].text.slice(0,360),ask:'对照初测，逐项复核。',pair:key};if(old){old.key??=crypto.randomUUID();item.replaces=old.key}(c.changes??=[]).unshift({key,title:old?.title||'新增',old:old?.doc,loc:old?.loc,before:old?.detail,doc:idx[0],reason:item.detail,excerpt:item.quote,gate:+val('oneGate'),kept:c.gates.filter((v,k)=>v==='通过'&&k!==+val('oneGate')-1).length,time:iso()});c.facts.unshift(item);if(c.picks)delete c.picks[dim];dirtyGate(c,+val('oneGate')-1);tab=0;commit('补件已留存，核实后仅处理关联疑点。');return}
let t=+val('newTrl'),facts=factsFor(fresh);for(let f of facts)f.doc=idx[f.di];c={id,title:val('newTitle'),subject:val('newOrg'),labTeam:+val('initOrg')===1,trl:t||null,track:t>=4?'II':'I',team:val('newTeam'),gates:[],docs:idx,facts};ingestSignals(c);db.cases.unshift(c);cur=id;flt=tab=0;q='';view='desk';commit('已建候选档 · '+idx.length+' 份材料')}
function askReopen(c){panel('复核 · '+c.id,lab('重开原因',area('why'))+note('将原签认与票数封存，清空本轮资格状态。'),btn('确认重开','doOpen','','primary'))}
function rolePanel(){panel('切换演练岗位',note('单浏览器模拟五岗，数据在本机。切换用于验证界面差异，不代表生产身份认证。')+'<div class="stack margin">'+roles.map((s,i)=>btn(s+(role===i?' · 当前':''),'role',i,i===role?'primary':'','user')).join('')+'</div>')}
function action(k,a){
let c=get(),i=Number(a),r=db.board[i],m=manager();
if(stale&&k!=='reload'&&k!=='close')return err('其他窗口已更新，请重新加载。');
if(!m&&!['role','close','reload','nav','select','filter','tab','dim','fact','src','showPage','inspect','proof','full','pin','vote','sendVote','cancelForm'].includes(k))return snack('当前岗位不可操作。');
if(drawerKey==='deal'&&['showPage','inspect','proof','src','fact','res','match'].includes(k))moveDeal();
if(k==='cancelForm'){close();render();return}
if(['role','select','nav','ref','filter','tab','report','memo','portal'].includes(k)&&sheet.open&&(!pinDock||k!=='tab'))close();if(dispatchLens(k,a,c,i))return;switch(k){
case 'decide':if(c.dec)return snack('已签认，请先重开复核。');deal(c);break;
case 'routeNote':if(c.dec)return;let dealV=quoteDeal(c);if(!dealV)return err('请先核对费用和折股范围');c.deal=dealV;for(let k of ['service','support','invest'])c[k]=val(k);commit('三向建议已更新');break;
case 'showPage':{let [idx,pg,line]=a.split('/').map(Number);previewPage(idx,pg,line);break}
case 'retryPage':previewPage(...a.split('/').map(Number),true);break;
case 'annotate':annotate(c);break;
case 'addSignal':signalPanel(c);break;
case 'storeSignal':storeSignal(c);break;
case 'bridge':if(!window.onsite)window.open('./connect.html','_blank','noopener,noreferrer');break;
case 'reload':location.reload();break;
case 'close':close();break;
case 'role':if(a==='')return rolePanel();if(!roles[i])return;role=i;printed='';q='';flt=0;close();view='desk';tab=role&&role<4?1:0;render();break;
case 'nav':$('toast').textContent='';if(!m&&a!=='desk')return;view=a;render();scrollTo(0,0);break;
case 'select':cur=a;tab=m?0:1;render();break;
case 'ref':close();view='desk';q='';flt=tab=0;cur=a;render();break;
case 'filter':flt=i;tab=m?0:1;if(matches().length&&!matches().includes(c))cur=matches()[0].id;render();break;
case 'tab':$('toast').textContent='';if(!m&&i>=3)return;tab=i;render();break;
case 'sim':sim(c);break;
case 'settings':setting();break;
case 'resetModel':$('prior').value=50;strength.forEach((x,j)=>$('lr'+j).value=x);break;
case 'setModel':if($$('.dcontent input').some(x=>!x.value||!x.validity.valid))return err('请核对参数范围和精度。');db.prior=+val('prior');db.lr=dims.map((_,j)=>+val('lr'+j));commit('模型参数已更新，不影响分档。','全局');break;
case 'fact':evidence(c,c.facts[i].dim,i);break;
case 'dim':evidence(c,i);break;
case 'pick':{let f=c.facts[+($('atomic')?.value??-1)],atom=f?[f.file,(f.quote||f.detail||f.title).replace(/\s/g,'')].join('|'):'';if(atom&&+val('level')!==1&&Object.entries(c.picks||{}).some(([j,v])=>+j!==i&&v.level&&v.atom===atom))return err('相同原文已用于其他维度，请核查共因。');if(!val('why')||c.dec)return err('请填写采信依据。');if(!c.facts.some(x=>x.dim===i&&!x.closed)&&+val('level')!==1)return err('请先补充可核证据。');(c.picks||={})[i]={atom,level:+val('level')-1,rel:[.35,.65,1][+val('cred')],reason:val('why')};commit('采信 '+dims[i]+' · '+val('why'));break;}
case 'resolve':panel('记录处置',note(enc(c.facts[i].title))+lab('理由、核查对象和凭据',area('answer'))+lab('处置结果',sel('how',['保留疑点','已核实支持','确认存在限制','关闭本条'],0)),btn('确认处置','doneF',i,'primary'));break;
case 'doneF':{if(!val('answer'))return err('请注明理由。');let f=c.facts[i],h=+val('how');if(h===3)f.closed=val('answer');if(h===1||h===2){f.initialKind??=f.kind;f.kind=h===1?'good':'bad';f.review=val('answer')}if(c.picks)delete c.picks[f.dim];if(f.pair&&h){let t=c.changes.find(x=>x.key===f.pair);if(t)t.result=val('answer');let old=c.facts.find(x=>f.replaces&&x.key===f.replaces);if(old&&h!==3)old.closed='由复测替代 · '+val('answer')}if(h&&c.verified)dirtyGate(c,-1);commit(f.title+' · '+val('answer'));break}
case 'editTeam':profileEditor(c);break;
case 'saveTeam':if(c.dec)return err('已签发资料请先重开。');c.team=val('team');c.member=val('member');c.subject=val('org');resetRound(c,'团队更新');c.gates=[];commit('已更新团队信息，重新核对资格。');break;
case 'log':panel('新增跟进',lab('沟通事项、责任人及下次交付',area('logtxt')),btn('记录','storeLog','','primary'));break;
case 'storeLog':if(!val('logtxt'))return err('请填写跟进内容。');commit(val('logtxt'));break;
case 'gate':gate(c);break;
case 'saveGate':{
let t=+val('track')?'II':'I',n=t==='II'?8:5,trl=+val('trl'),g=gates.slice(0,n).map((_,j)=>['未核','通过','待补','否决'][+val('g'+j)]);
if(c.dec||!val('reason')||!trl||!$('trl').validity.valid)return err('请核定技术成熟度，并填写依据。');
if(g.every(s=>s==='通过')&&!(t==='I'?[2,3]:[4,5]).includes(trl))return err('成熟度超出当前轨道，先确认转轨。');
if(c.track!==t||c.checked!==trl||c.reason!==val('reason')||String(g)!==String(c.gates))resetRound(c,'资格变更');
Object.assign(c,{verified:true,track:t,reason:val('reason'),checked:trl,gates:g});commit('核验 '+t+' 轨 · '+ruling(c).label);break}
case 'vote':if(role<1||role>3||ruling(c).label!=='待评'||c.votes?.[role])return;ballot(c);break;
case 'sendVote':{
if(role<1||role>3||c.votes?.[role]||ruling(c).label!=='待评')return;let v=criteria[c.track][0].map((_,j)=>$('s'+j).valueAsNumber);
if(grade(c.track,[v,v,v]).label==='待评'||!val('memo')||!$('clear').checked)return err('补齐有效分数、意见及回避确认。');(c.votes||={})[role]={v,memo:val('memo'),time:iso()};commit('本人选票已提交');break}
case 'jsonVotes':jsonVotes(c);break;
case 'blankVote':download(JSON.stringify([1,2,3].map(j=>({票号:c.id+'-'+j,项目编号:c.id,评审角色:roles[j].slice(0,2),评审代号:'J'+j,单项分:Object.fromEntries(criteria[c.track][0].map(x=>[x,null]))})),null,2),'空白选票.json');break;
case 'receiveVotes':receiveVotes(c);break;
case 'trial':trial();break;
case 'reconsider':panel('指定外部复议',note('原三票与分歧记录保留。未收到书面意见前继续冻结。')+lab('外审安排与要求',area('reviewtxt')),btn('登记委托','saveR','','primary'));break;
case 'saveR':if(!val('reviewtxt')||role!==4)return err('请登记外审安排。');c.revisit=val('reviewtxt');commit('已委托复议 · '+c.revisit);break;
case 'sign':if(role===4)signPane(c);break;
case 'seal':{
let rr=ruling(c);if(val('owner')&&rr.label!=='C'&&capacity(val('owner'))>=3)return err('责任人已经满载，请改派。');if(role!==4||rr.label.length!==1||c.dec||!val('opinion')||!val('owner')||!val('nextstep')||!val('due'))return err('请确认签发权限及全部字段。');
c.dec={...rr,route:$('route').selectedOptions[0].textContent,opinion:val('opinion'),next:val('nextstep'),owner:val('owner'),due:val('due'),time:iso(),estimate:halt(c)?null:score(c).out,prior:db.prior};commit('签认 '+rr.label+' · '+c.dec.route);break}
case 'reopen':askReopen(c);break;
case 'doOpen':if(!val('why')||role!==4||c.dec?.board)return err('请确认权限并填理由。');resetRound(c,val('why'));c.gates=[];commit('重开复核 · '+val('why'));break;
case 'transfer':transfer(c);break;
case 'archive':if(c.dec&&capacity(c.dec.owner)>=3)return err('责任人已有 3 个在办项目，请改派。');if(!c.dec||c.dec.label==='C'||db.board.some(b=>b.id===cur))return err('该状态不可建档。');c.dec.board=true;db.board.unshift({id:cur,title:c.title,m:c.dec.label==='A'?2:1,task:c.dec.next,owner:c.dec.owner,due:c.dec.due,gate:'无',tech:'未提交',market:'未提交',logs:[]});view='board';boardFilter=0;commit('已建立服务档案');boardOpen(0);break;
case 'bf':boardFilter=i;render();break;
case 'gallery':gallery=!gallery;render();break;
case 'bo':boardOpen(i);break;
case 'bedit':bedit(i);break;
case 'bsave':bsave(i);break;
case 'notice':panel('催办预览 · 不外发',note('模拟　'+enc(r.id+'　'+r.owner+'　请于 '+r.due+' 复核 '+r.task)+'。<br>风险　'+light(r).why+'。<br>收到后请在项目页核对并更新进度。'));break;
case 'lights':panel('预警口径',note('按实际完成日或预计完成日减计划日取自然日。大于 14 天、关键卡点或拟中止优先红灯，延迟 1–14 天或待协调为黄，其余按期为绿。日期不全可沿用快照偏差并提示，无偏差则待补。'));break;
case 'breport':staged=null;bReport(i);break;
case 'previewB':previewB(i);break;
case 'writeB':if(!staged||!val('brief')||!val('future'))return err('请先读取报告，再核对摘要与下一步。');if(r.saved?.includes(staged.hash))return err('已回写此版本。');(r.saved||=[]).push(staged.hash);(r.logs||=[]).unshift('此前进展　'+(r.progress||'空'));r.progress=val('brief');r.task=val('future');if(!db.docs.some(x=>x.hash===staged.hash))(r.reports||=[]).push(db.docs.push(staged)-1);commit('阶段报告已回写，门禁与原始计划保持不变。',r.id);break;
case 'res':{let a=db.resources[i];panel(a[1],(db.base?sourceBtn(28,findSpot(a[0]),'查看工位原表'):'')+['工位','名称','归属','适用范围','限制','状态','排期','创新券'].map((t,j)=>'<p><b>'+t+'</b>　'+enc(a[j]||'待确认')+'</p>').join(''));break}
case 'match':matcher();break;
case 'runMatch':matchRes();break;
case 'exportBoard':boardExport();break;
case 'report':close();report(c);break;
case 'print':window.print();break;
case 'back':view='desk';render();scrollTo(0,oldPos);break;
case 'src':documentPanel(i);break;
case 'import':intake(null);break;
case 'supp':if(c.dec)return snack('此项目已签发，请经主任另开复核。');intake(c,a===''?1:i);break;
case 'storeFiles':{let b=sheet.querySelector('[data-do=storeFiles]');if(!b||b.disabled)return;b.disabled=true;storeFiles(c,a==='add').catch(()=>err('归档失败，请检查本机空间或重新选择材料。')).finally(()=>b.disabled=false);break}
case 'analyze':analyze();break;
case 'reset':panel('重置当前浏览器的演练记录',note('这将清除当前模拟环境的导入和办理记录，原文件保持不变。请先导出需要保留的台账。'),btn('取消','close')+btn('重置为演练样本','fresh',0)+(window.onsite?btn('重载本机赛包','fresh',1,'primary'):''));break;
case 'fresh':mem.clear();indexedDB.deleteDatabase(storeKey+'-files');close();localStorage.removeItem(storeKey);begin(i&&window.onsite?structuredClone(window.onsite):demo());save();render();break;
}}
document.addEventListener('click',e=>{let b=e.target.closest('button[data-do]');if(b&&!b.disabled)action(b.dataset.do,b.dataset.arg??'')});
document.addEventListener('input',e=>{let k=e.target.id;
if(k==='query'){if(sheet.open)close();q=val(k);let a=matches();if(!a.includes(get())){cur=a[0]?.id;tab=manager()?0:1}rail();$('detail').innerHTML=a.length?detail(get()):empty('没有匹配项目。')}
if(k==='docq')$('doclist').innerHTML=db.docs.map((d,i)=>(d.file+' '+d.text).toLowerCase().includes(val(k).toLowerCase())?srcRow(i):'').join('')||empty('未检索到材料。');
if(k==='loc')fillFrag(+drawerKey);
if(k==='resquery')$$('.resrows tbody tr').forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(val(k).toLowerCase()));
if(drawerKey==='trial'&&k.startsWith('v'))trialCalc()});
document.addEventListener('change',e=>{let k=e.target.id;if(k==='files')processFiles();if(k==='trcase')trialBuild();if(k==='track')for(let j=5;j<8;j++)$('gr'+j).hidden=!+val(k);if(k.startsWith('try'))simcalc(get());if(k==='stagefile')staged=null});
load().then(render);
