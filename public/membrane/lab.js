"use strict";
function halt(c,b=score(c)){
if(!manager())return '独立评审期间不显示估算';
if(c.gates?.includes('否决'))return '资格否决，已停止估算';
if(!c.verified||c.gates.length!==(c.track==='I'?5:8)||!c.gates.every(x=>x==='通过'))return '先核对资格条件';
if(![1,2,3].every(i=>c.votes?.[i]))return '三份独立票收齐后开放';
if(b.ds.some(d=>d.conf&&!d.picked))return '存在未裁定的相反证据';
if(b.n<4||!(b.ds[1].level||b.ds[2].level))return '至少采信四维，含技术实测或重复性';
return ''}
function summaryBox(c,p,r){
let n=c.track==='I'?5:8,h=c.gates?.filter(x=>x==='通过').length||0,
g=c.dec?'已签认 · '+c.dec.label:r.label==='待补'?'资格待核':c.gates.includes('否决')?'否决建议 C':r.label==='待评'?'可进盲评':('待签认 · '+r.label),
need=c.facts.find(f=>f.dim===3&&!f.closed),next=c.dec?.owner||'项目经理';
return '<div class="tri"><section><small>'+(c.track==='I'?'概念验证':'中试产业化')+'　'+h+' / '+n+' 通过</small><strong>'+g+'</strong><div class="ticks">'+Array.from({length:n},(_,i)=>'<i class="'+(c.gates?.[i]==='通过'?'pass':c.gates?.[i]==='否决'?'no':'')+'"></i>').join('')+'</div><div class="badges">'+['service','support','invest'].map((k,i)=>'<span>'+['技服','扶持','投资'][i]+'<b>'+enc(c[k]||'待核')+'</b></span>').join('')+'</div><small>'+btn(c.docs.length+' 份原档','tab',8,'link','folder')+'　'+new Set(c.facts.map(x=>x.dim)).size+' / 8 维有记录</small>'+(c.tool?sourceBtn(23,'段30','分级标准'):sourceBtn(c.docs[0],'','申请原档'))+'</section><section><small>优先核验 '+(p?.preset?' · 预研人工对照基线':'')+'</small><strong>'+enc(p?.title||'暂无未决疑点')+'</strong>'+focusPlot(c)+'<p>'+enc(c.tool===2&&!p?.closed&&p?.loc?.endsWith('F7')?'边部 16.4 > 15，卷均值恰好达线。':p?.detail||'按流程独立评审')+'</p>'+(p?sourceBtn(p.doc,p.loc,'核验依据',c.facts.indexOf(p)):'')+'</section><section><small>中心承接　·　'+btn('查设备','match','','link')+'</small><strong>'+enc(need?.title||'能力与窗口待核')+'</strong>'+(c.tool?bar(spec(c)[0],spec(c)[3],1,spec(c)[2],spec(c)[3]===1?blue:red):'')+'<p>'+enc(need?.detail||'按材料、工况及连续时长查可用工位。')+'</p>'+(c.tool?sourceBtn(28,c.facts.find(f=>f.doc===28)?.loc||findSpot(spec(c)[0]),'工位原表'):need?sourceBtn(need.doc,need.loc,'核对需求'):'')+'</section></div>'}
function modelView(c,b){
let stop=halt(c,b);
if(stop)return '<div class="inset stack"><h2>条件推演暂未开放</h2>'+note(stop)+'<p>完成资格核对和三方盲评，再在八维证据中选择材料并保存判断。至少四维有独立依据，且包含实测或重复性。有冲突需记录裁定。</p>'+btn('查看资格与评审','tab',1)+'</div>';
let ds=[...b.ds].sort((x,y)=>Math.abs(y.delta)-Math.abs(x.delta));
return '<div class="inset stack"><div class="between"><h2>下一轮履约 · 优先复核'+ds[0].name+'</h2>'+btn('参数设置','settings')+btn('试算','sim','','','calc')+'</div>'+note('未用历史样本校准。仅用于核查排序，不参与正式分档。先验 30%、50%、70% 对应 '+[30,50,70].map(n=>pct(calc(c,n,db.lr).out)).join(' / '))+'<details><summary>查看八步更新、似然比和移除单维的差异</summary>'+chart(b)+tbl('核验次序|假设似然比|折扣|更新后|移除后的变化',ds.map(d=>tr(d.name,d.lr.toFixed(3),d.level?d.rel:'—',pct(d.after),sign(-d.delta)+' 点')).join(''))+'起始赔率逐维乘以假设似然比的带符号折扣次幂，末项赔率除以 1 加末项赔率。同维不叠加，重复引用只计一次。</details></div>'}
function decide(c){panel('分开记录三类建议','<div class="stack">'+['技术服务','扶持','投资'].map((v,i)=>{let k=['service','support','invest'][i];return lab(v+' · 建议与限制条件',inp(k,c[k]||''))}).join('')+note('仅记录研判，不能替代主任签认。')+'</div>',btn('保存建议','routeNote','','primary'))}

function showProgress(what,k,n){
if($('fileResult'))$('fileResult').innerHTML='<progress value="'+k+'" max="'+n+'"></progress><b>'+enc(what)+'</b>　'+k+' / '+n+'<div id="ocrMsg"></div>'}
document.addEventListener('dragover',e=>{if($('files'))e.preventDefault()})
document.addEventListener('drop',e=>{if(!$('files'))return;e.preventDefault();$('files').files=e.dataTransfer.files;processFiles()})
let workerReady,currentMark,previewSeq=0,lastPdf;
async function ocrPage(canvas){
const base=new URL('.',location.href).href;
workerReady??=Tesseract.createWorker(['chi_sim','eng'],1,{workerPath:base+'worker.min.js',workerBlobURL:false,langPath:base.replace(/\/$/,''),corePath:base+'tesseract-core-lstm.wasm.js',logger:e=>{if(e.status==='recognizing text'&&$('ocrMsg'))$('ocrMsg').textContent='本机文字识别 '+Math.round(100*e.progress)+'%'},errorHandler:()=>{workerReady=null}});
let w=await workerReady,v=await w.recognize(canvas,{},{text:true,blocks:true}),r=v.data;let boxes=(r.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines.map(l=>({s:l.text,x:l.bbox.x0/canvas.width,y:l.bbox.y0/canvas.height,w:(l.bbox.x1-l.bbox.x0)/canvas.width,h:(l.bbox.y1-l.bbox.y0)/canvas.height})))).slice(0,350);
return {boxes,text:r.text.trim().replace(/([\u4e00-\u9fff]) +(?=[\u4e00-\u9fff])/g,'$1'),status:r.confidence<46||r.text.trim().length<3?'识别失败 · 人工核对':'OCR 待核',confidence:r.confidence}}
async function pdfOpen(data){
const lib=await import('./pdf.min.mjs');lib.GlobalWorkerOptions.workerSrc='./pdf.worker.min.mjs';
return lib.getDocument({data:data.slice(),isEvalSupported:false,useSystemFonts:true,stopAtErrors:false}).promise}
async function raster(raw,doc,n){
const can=document.createElement('canvas'),ctx=can.getContext('2d');let lines=[];
if(doc){
let p=await doc.getPage(n),v=p.getViewport({scale:1}),vp=p.getViewport({scale:Math.min(3,2250/Math.max(v.width,v.height))});
can.width=Math.ceil(vp.width);can.height=Math.ceil(vp.height);
await p.render({canvasContext:ctx,viewport:vp}).promise;
for(let t of (await p.getTextContent()).items){if(!t.str)continue;let [x,y]=vp.convertToViewportPoint(t.transform[4],t.transform[5]),h=Math.max(t.height*vp.scale,9);lines.push({s:t.str,x:x/can.width,y:(y-h)/can.height,w:t.width*vp.scale/can.width,h:h*1.22/can.height})}
}else{
let im=await createImageBitmap(new Blob([raw])),scale=Math.min(2,2300/Math.max(im.width,im.height));can.width=im.width*scale;can.height=im.height*scale;ctx.fillStyle='white';ctx.fillRect(0,0,can.width,can.height);ctx.drawImage(im,0,0,can.width,can.height);im.close()}
return {can,lines}}
async function readScans(file,raw,hash,ext){
let pages=[],d=ext==='pdf'?await pdfOpen(raw):null,n=d?.numPages||1,stamp=job;
try{if(n>160)throw Error('请拆分为 160 页内');
mem.set(hash,raw);
for(let i=1;i<=n;i++){
if(stamp!==job)throw Error('已中止本次读取');
showProgress(file+' · 已处理页数',i-1,n);
let pg;
try{if(d){let p=await d.getPage(i),items=(await p.getTextContent()).items,text=items.map(t=>t.str+(t.hasEOL?'\n':' ')).join('').replace(/([一-龥]) +(?=[一-龥])/g,'$1').trim();if(text.replace(/\s/g,'').length>=10&&!text.includes('\uFFFD')){let ops=await p.getOperatorList(),mix=text.length<125&&ops.fnArray.some(v=>[82,85,86,87].includes(v));if(mix){let scan=await ocrPage((await raster(raw,d,i)).can);pg={boxes:scan.boxes,text:text+'\n'+scan.text,status:scan.text?'OCR 混排待核':'图层未读 · 请核原件'}}else pg={text,status:'已提取'}}}
if(!pg)pg=await ocrPage((await raster(raw,d,i)).can)
}catch{pg={text:'',status:'读取失败 · 可重试'}}
pages.push({...pg,text:pg.text.slice(0,24000)});showProgress(file+' · 已处理页数',i,n)}
}finally{await d?.destroy()}
let failures=pages.filter(p=>p.status.includes('失败')).length;
return {file,hash,pages,text:pages.map((p,i)=>p.status.includes('失败')?'':'第'+(i+1)+'页 '+p.text).join('\n'),status:failures?failures+' 页失败 · 请核对':n+' 页已读取'+(pages.some(p=>p.status.includes('OCR'))?' · OCR 待核':'')}}
function pageable(d){return !!(d?.snap||d?.pages||d&&/\.(png|jpeg|jpg|webp|pdf|bmp)$/i.test(d.file)&&db.label==='赛包离线')}
function evidenceAnchor(f){
let d=db.docs[f.doc],n=+(f.loc||'').match(/(?:第|P\.?\s*)?(\d+)\s*(?:页|$)/i)?.[1]||1;
return (f.preset?tag('预研人工对照基线')+' ':'')+(d?.snap&&!/\.pdf$/i.test(d.file)?sourceBtn(f.doc,f.loc,'打开原件 · '+f.loc,f.j):pageable(d)?btn('打开原件 · 第 '+n+' 页','showPage',[f.doc,n,f.j].join('/'),'link','file'):'')}
async function previewPage(i,pg=1,j=-1,retry=false,where='',term='',forceCopy=false){
let d=db.docs[i],c=get(),serial=++previewSeq;
if(lastPdf){lastPdf.destroy().catch(()=>{});lastPdf=null}if(!pageable(d)||(!manager()&&!c.docs.includes(i)))return;
let nativeImage=d.reflow&&/\.(png|jpe?g|webp|bmp)$/i.test(d.file)&&!forceCopy;
let doc,raw=mem.get(d.hash),isPdf=(!nativeImage&&!!d.snap)||/\.pdf$/i.test(d.file);
panel('核验原页','<p>准备原件…</p>','','pg');
try{
raw=await fetchBytes(i,isPdf&&!!d.snap);if(serial!==previewSeq)return;
if(raw&&isPdf)doc=await pdfOpen(raw);
let total=doc?.numPages||d.pages?.length||1;if(!(pg>=1&&pg<=total))pg=1;
let ref=[i,pg,j],im=raw?await raster(raw,doc,pg):null,refkey=d.hash+'-'+pg;
if(serial!==previewSeq||!sheet.open||drawerKey!=='pg')return;
let page=d.pages?.[pg-1];if(d.imgRect&&isPdf&&page?.boxes){let [x,y,w,h]=d.imgRect;page={...page,boxes:page.boxes.map(b=>({...b,x:x+w*b.x,y:y+h*b.y,w:w*b.w,h:h*b.h}))}}let line=page?.text||d.text.split('\n').find(t=>t.startsWith('第'+pg+'页 '))||'',f=c.facts[j],marks=c.notes?.[refkey]||[],canedit=manager()&&c.docs.includes(i)&&!c.dec;
if(retry&&raw&&canedit){
let x=await ocrPage(im.can);if(serial!==previewSeq||!sheet.open||drawerKey!=='pg')return;
addNotation(c,refkey,x.status+'　'+(x.text||'无可读文本'),null);marks=c.notes[refkey];save('第 '+pg+' 页本机 OCR 重试')}
panel('原页核验 · '+pg+' / '+total,'<div class="stack"><b>'+enc(d.file)+'</b>'+(d.reflow&&!nativeImage?tag('本机排印阅览件 · 版式以原件为准'):'')+toolsFor(i,where||f?.loc||'')+'<div class="between">'+(pg>1?btn('上一页','showPage',[i,pg-1,j].join('/')):'')+tag(page?.status||'原件')+(pg<total?btn('下一页','showPage',[i,pg+1,j].join('/')):'')+'</div>'+(raw?'<div class="pager"><div id="thumbs"></div><div id="folio"></div></div>':note('当前浏览器没有原件。重选同一文件并核对指纹后恢复。')+inp('restoreFile','','file'))+(f?'<div>'+tag(f.preset?'预研人工对照基线':'材料定位')+'　'+enc(f.title)+'<p>'+enc(f.quote)+'</p></div>':'')+'<details '+(!raw?'open':'')+'><summary>原始提取文本</summary><p>'+enc(line||'本页未提取到文字')+'</p></details>'+marks.map((m,k)=>'<div class="note"><b>V'+(k+1)+'　'+enc(m.who)+'　'+m.time+'</b><p>'+enc(m.text)+'</p></div>').join('')+(canedit?(f?lab('更正字段 · '+enc(f.title),inp('correct',f.correction?.value||'')):'')+lab('拖动框选，可填写核对意见或更正值',area('markText')):'')+'<div class="tiny">只保留版本，不改原文 · 文件指纹 '+enc(d.hash.slice(0,16))+'</div></div>',(canedit?(raw?btn('本页重识别','retryPage',ref.join('/')):'')+btn('保存批注','annotate','','primary'):'')+btn('完成','close'),'pg');
currentMark={ref,refkey,c};
if(!raw){$('restoreFile').onchange=async e=>{const b=new Uint8Array(await e.target.files[0].arrayBuffer());if(await fileHash(b)!==d.hash)return err('指纹不符，请选择原件。');mem.set(d.hash,b);previewPage(...ref)};return}
let {can,lines}=im,el=$('folio');el.append(can);
const box=(r,cl)=>{const x=document.createElement('i');x.className=cl;Object.assign(x.style,{left:r.x*100+'%',top:r.y*100+'%',width:r.w*100+'%',height:r.h*100+'%'});el.append(x);return x}
if(doc&&total>1)thumbNav($('thumbs'),doc,pg,i,j,serial);
let key=term||f?.quote||where||'';const found=matchBoxes(lines,page,key,box);
if(key&&!found)el.insertAdjacentHTML('afterend','<small class="nohit">已到本页，未精确匹配文字。请对照原件框选。</small>')
marks.forEach(m=>{if(m.box)box(m.box,'old')})
if(canedit){let a,r;const at=e=>{let rect=can.getBoundingClientRect();return [(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height].map(x=>Math.max(0,Math.min(1,x)))};
can.onpointerdown=e=>{a=at(e);can.setPointerCapture(e.pointerId)};
can.onpointermove=e=>{if(!a)return;let b=at(e);r?.remove();currentMark.box={x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),w:Math.abs(a[0]-b[0]),h:Math.abs(a[1]-b[1])};r=box(currentMark.box,'new')};can.onpointerup=can.onpointercancel=()=>a=null}
}catch{err('本页暂时无法渲染，请重开原件或使用提取文本。')}finally{if(serial!==previewSeq||!sheet.open||!doc||doc.numPages<=1)await doc?.destroy();else{lastPdf=doc}}}
function addNotation(c,key,text,box){c.notes??={};(c.notes[key]??=[]).push({who:roles[role],time:iso(),text,box})}
function annotate(c){let m=currentMark;if(m?.c!==c||c.dec||!val('markText'))return err('请先填写核对意见。');let f=c.facts[m.ref[2]],a=val('markText');if(f&&f.doc===m.ref[0]&&$('correct')&&val('correct')){let correction={from:f.correction?.value||f.quote,value:val('correct'),key:m.refkey,box:m.box,time:iso(),reason:a};(f.revisions??=[]).push(correction);f.correction=correction;a=correction.from+' → '+correction.value+'　'+a;if(c.picks)delete c.picks[f.dim];dirtyGate(c,-1)}addNotation(c,m.refkey,a,m.box);save('原件第 '+m.ref[1]+' 页批注');previewPage(...m.ref)}

function fork(o,all,path=[o],ratio=1){
return (o.owners||[]).map(([name,share,key])=>{
let ok=/^(\d+(\.\d+)?)%$/.test(share)&&parseFloat(share)<=100,v=ok?ratio*parseFloat(share)/100:0;
let entity=all.filter(t=>key&&t.key?key===t.key:t.name===name);
let t=entity.length===1?entity[0]:null,loop=path.some(x=>x===t||x.name===name);
let limit=loop?'循环持股，截断':!ok?'缺有效比例，停止':entity.length>1?'主体待消歧':path.length===3?'达到三层上限':!t?'未取得上层资料':'';
return '<div class="fork"><b>'+(o.archive!=null?sourceBtn(o.archive,name,name):enc(name||'未知节点'))+'</b>　'+enc(share||'比例缺失')+(path.length>1&&ok&&!loop?'　路径乘积 '+(v*100).toFixed(3)+'%':'')+(limit?' <span class="sub">'+limit+'</span>':fork(t,all,path.concat(t),v))+'</div>'}).join('')||note('未收录可继续展开的股东。')}
function investigate(c){
let all=c.tool||c.id==='M-031'?db.orgs||[]:[],matched=all.filter(t=>t.name&&t.name===c.subject),o=matched.length===1?matched[0]:null,lines=c.docs.flatMap(i=>db.docs[i].text.split('\n').filter(x=>/股东|股份|统一社会信用代码|曾用名|实控|持股|共有|专利号|合作方|独家|量产|试用方/.test(x)).slice(0,5).map(x=>[i,x])),signals=c.signals||[],group=new Map();
for(let a of signals){let key=a.cluster||a.title;group.set(key,[...(group.get(key)||[]),a])}
return '<div class="inset stack">'+(!c.tool?'<div>'+tag('登记回包 · 未验')+tag('学历 · 未验')+tag('征信 · 未验')+'</div><span>材料内代码　'+enc(c.docs.flatMap(i=>db.docs[i].text.match(/\b[0-9A-Z]{18}\b/g)||[])[0]||'待核')+'</span>':'')+'<div class="between"><h2>主体核对 · '+enc(c.subject||'待补主体')+'</h2>'+''+'</div>'+
(o?'<div>'+tag('模拟回执 · 全称一致')+' '+enc(o.code||'代码未核')+'　'+enc(o.state)+' '+(o.archive!=null?sourceBtn(o.archive,o.code,'核对登记'):'')+fork(o,all)+'</div>'+note('同一路径按持股比例相乘，不据此判断实际控制人。不同路径可能重叠，分开列示。')+(o.changes?.length?'<details><summary>登记变更 · '+o.changes.length+' 条</summary>'+o.changes.map(([date,k,a,b])=>'<div class="line"><b>'+(o.archive!=null?sourceBtn(o.archive,k,date+'　'+k):enc(date+'　'+k))+'</b><p>'+enc(a)+' → '+enc(b)+'</p></div>').join('')+'</details>':''):note('暂无匹配的登记回执。先查材料里的主体全称、曾用名、持股和授权范围。'))+
'<details '+(!c.tool?'open':'')+'><summary>材料中的主体、权属与商业化线索 · '+lines.length+'</summary>'+lines.map(([i,x])=>'<div class="line">'+enc(x.slice(0,185))+' '+sourceBtn(i,x.match(/^(第\d+[页行]|段\d+|幻灯片 \d+)/)?.[1]||'','回到材料')+'</div>').join('')+'</details>'+note('转载和传闻不独立加权。登记、学历和征信以另行授权回执为准。')+'</div>'}
function signalPanel(c){panel('登记材料线索','<div class="stack">'+note('仅限获准的模拟材料。不得填写个人信息。')+lab('关联原档 · 必选',sel('signalDoc',['选择材料',...c.docs.map(i=>db.docs[i].file)],0))+lab('标题',inp('sig'))+lab('同源组 · 转载沿用原稿标识',inp('cluster'))+lab('材料页码或回执编号',inp('refcode'))+lab('原发日期',inp('ori','','date','max="'+iso().slice(0,10)+'"'))+lab('类型',sel('stype',['首发','引用','转载','传闻'],0))+lab('方向',sel('side',['待核实','支持材料','相反材料'],0))+lab('主张、口径及限制',area('sbody'))+'</div>',btn('确认登记','storeSignal','','primary'))}
function storeSignal(c){
if(!['sig','refcode','cluster','sbody','ori'].every(k=>val(k))||!$('ori').validity.valid)return err('请填写标题、同源组、编号、原发日与依据。');
if(!+val('signalDoc'))return err('请选择对应原档。');let s={doc:c.docs[+val('signalDoc')-1],loc:val('refcode'),title:val('sig'),type:$('stype').selectedOptions[0].textContent,side:$('side').selectedOptions[0].textContent,body:val('sbody'),cluster:val('cluster'),ref:val('refcode'),date:val('ori'),time:iso()};
if(c.signals?.some(x=>x.ref===s.ref&&x.body===s.body))return err('相同回执已登记。');
(c.signals??=[]).push(s);c.signals.sort((a,b)=>b.date.localeCompare(a.date));commit('已登记材料线索，未改动评审。')}
function engineering(c){
let e=c.engineering;if(!e)return '';
let [l,w,v,h,y,p]=e.params,area=l*w*v*60*h*y,revenue=area*p/10000;
return '<details class="engine"><summary>复算原表　·　边部剥离力与第三年收入</summary>'+note(enc(e.limits))+
tbl('行号|卷中|边部|边部对照　8–15 g/25mm',e.rows.map(([x,z],j)=>tr('E'+(6+j)+' / F'+(6+j),x,z,'<div class="barData"><i class="'+(z>15||z<8?'over':'')+'" style="width:'+Math.min(100,z*5)+'%"></i></div>'+tag(z>15?'超出 '+(z-15).toFixed(1):z<8?'不足 '+(8-z).toFixed(1):'范围内',z>15||z<8?'bad':'good'))).join(''))+
'<p>可售面积　'+l+' 线 × '+w+' m × '+v+' m/min × 60 × '+h+' h × '+(y*100)+'% ＝ '+area.toLocaleString()+' ㎡</p><p>按每平方米 '+p+' 元，复算 '+revenue.toFixed(2)+' 万元。申报 '+e.forecast+' 万元，差额 '+(revenue-e.forecast).toFixed(2)+' 万元。核净幅及可售率是否重复扣减。</p>'+btn('查看原表行列','src',e.sheet,'link')+'</details>'}
