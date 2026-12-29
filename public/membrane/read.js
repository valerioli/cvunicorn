"use strict";
const domain=[
/团队|人员|人月|分工|关键岗位|交付经历|兼职|全职|研究员|负责人|操作岗/,
 /实测|剥离|厚度|纯度|通量|温度|脱盐|原理|实证|性能|强度|透光|压差|达标/,
 /批次|多批|复现|重复|平行|取样|同卷|样条|同一批|稳定性/,
 /中试|放大|设备|工艺|工位|机时|连续|台架|净幅|车速/,
 /收样|签收|送样|客户|订单|合同|回执|认证|采购/,
 /万元|收入|余额|融资|出资|预算|资金|营收|授信|成本|意向/,
 /专利|转让|权属|许可|发明人|质押|共有|知识产权/,
 /专项|立项公示|执行人|原告|被告|行政|登记|立案|司法|补贴|资助|合规|受理/
];
function hint(text){
let lines=text.split(/[\n。；]/).map(x=>x.trim()).filter(x=>x.length>4);
let r=lines.flatMap(line=>domain.map((re,i)=>{if(!re.test(line))return null;
let k='ask',level=1;
if(/超限|中断|不合格|未达标|已过期|无法交付|低于下限|超过上限|短缺/.test(line)&&!/未超限|未中断|未发现|已解除|无不合格/.test(line)){k='bad';level=4}
else if(/待[补查核]|拟|尚未|计划|目标|文献|预计|理论|意向|未测|承诺/.test(line))level=2;
else if(/已通过|实测达标|已验收|已经签收|已获批|已确认|已落实|实测合格|已签署/.test(line)){k='good';level=3}
return {dim:i,kind:k,line,level}}).filter(Boolean)).sort((a,b)=>b.level-a.level);
let used=new Set(),rows=[];
for(let x of r){if(used.has(x.line)||rows.some(y=>y.dim===x.dim))continue;used.add(x.line);rows.push(x)}
return rows}
async function fileHash(data){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(x=>x.toString(16).padStart(2,'0')).join('')}
const nodes=(d,t)=>Array.from(d.getElementsByTagNameNS('*',t)),xml=t=>{let doc=new DOMParser().parseFromString(t.replace(/^\uFEFF/,'').trimStart(),'application/xml');if(doc.querySelector('parsererror'))throw Error('文档内部结构损坏');return doc},txt=(d,t)=>nodes(d,t).map(x=>x.textContent).join('');
function decoder(data){try{return new TextDecoder('utf-8',{fatal:true}).decode(data)}catch{return new TextDecoder('gb18030').decode(data)}}
function guard(z,limit=35000000){
let items=Object.values(z.files);if(items.length>2500||items.reduce((n,e)=>n+(e._data?.uncompressedSize||0),0)>limit)throw Error('压缩包解压量超过演练上限，请分批。')}
async function dateReader(zip,book){
 const xf=zip.file('xl/styles.xml');if(!xf)return (_,v)=>v;
 const doc=xml(await xf.async('string')),custom=new Map(nodes(doc,'numFmt').map(t=>[+t.getAttribute('numFmtId'),t.getAttribute('formatCode')||'']));
 const types=Array.from(nodes(doc,'cellXfs')[0]?.children||[]).map(t=>{
 let id=+t.getAttribute('numFmtId'),pattern=(custom.get(id)||'').replace(/"[^"]*"|\\.|\[[^\]]*\]/g,'');
 return [14,15,16,17,22,27,28,29,30,31,34,35,36,50,51,52,53,54,55,56,57,58].includes(id)||(/[yd]/i.test(pattern)&&/[md]/i.test(pattern))});
 const offset=/^(1|true)$/i.test(nodes(book,'workbookPr')[0]?.getAttribute('date1904')||'');
 return (node,v)=>{
  let n=Number(v);
  if(!types[+node.getAttribute('s')]||!v||!['','n'].includes(node.getAttribute('t')||'')||!Number.isFinite(n)||n<0||n>2958465)return v;
  if(!offset&&Math.floor(n)===60)return v;
  let ms=Date.UTC(offset?1904:1899,offset?0:11,offset?1:31)+Math.round((n-(!offset&&n>60?1:0))*86400)*1000;
  let stamp=new Date(ms).toISOString();return stamp.slice(0,10)+(stamp.slice(11,19)==='00:00:00'?'':' '+stamp.slice(11,19))
 }}
async function parseBytes(name,data,depth=0){
let ext=name.split('.').pop().toLowerCase(),out=[],hash=await fileHash(data);
if(ext!=='zip')mem.set(hash,data);if(ext==='zip'&&depth===0){
let z=await JSZip.loadAsync(data);guard(z,85000000);let pos=0;
for(let x of Object.values(z.files)){if(x.dir)continue;let path=x.name,short=path.split('/').pop();
showProgress(short,++pos,Object.values(z.files).filter(x=>!x.dir).length);try{if(x._data?.uncompressedSize>20000000)throw Error('文件过大');let items=await parseBytes(short,await x.async('uint8array'),1);out.push(...items.map(d=>({...d,path})))}catch(e){out.push({file:short,path,text:'',status:'未解析 · '+problem(e),reject:true})}}
return out}
mem.set(hash,data);if(['docx','pptx','xlsx'].includes(ext)){
let z=await JSZip.loadAsync(data);guard(z);const doc=async k=>xml(await z.file(k).async('string'));
if(ext==='docx')nodes(await doc('word/document.xml'),'p').forEach((p,i)=>out.push('段'+(i+1)+' '+txt(p,'t')));
if(ext==='pptx')for(let s of Object.keys(z.files).filter(x=>/^ppt\/slides\/slide\d+.xml$/.test(x)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))){
let p=await doc(s);out.push('幻灯片 '+s.match(/\d+/)[0]+' '+nodes(p,'t').map(t=>t.textContent).join(' '))}
if(ext==='xlsx'){
let strings=z.file('xl/sharedStrings.xml')?nodes(await doc('xl/sharedStrings.xml'),'si').map(i=>txt(i,'t')):[];
let book=await doc('xl/workbook.xml'),fmtExcel=await dateReader(z,book),pages=nodes(book,'sheet'),rels=nodes(await doc('xl/_rels/workbook.xml.rels'),'Relationship');
for(let [i,p] of pages.entries()){
let rel=rels.find(r=>r.getAttribute('Id')===p.getAttribute('r:id')),target=rel?.getAttribute('Target')||'worksheets/sheet'+(i+1)+'.xml';
let sh=await doc(target.startsWith('/')?target.slice(1):'xl/'+target);
for(let row of nodes(sh,'row'))out.push(p.getAttribute('name')+' '+nodes(row,'c').map(c=>{let v=fmtExcel(c,txt(c,'v')),f=txt(c,'f');return c.getAttribute('r')+' '+(c.getAttribute('t')==='s'?strings[+v]||'':v||txt(c,'t'))+(f?' [='+f+']':'')}).join(' | '))}}
}else if(/^(pdf|png|jpe?g|webp|bmp)$/.test(ext)){return [await readScans(name,data,hash,ext)]}else if(['csv','txt','json','html','htm','xml','md','log','eml'].includes(ext)){
let t=decoder(data);if(/^(htm|html|xml)$/.test(ext))t=t.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<[^>]+>/g,' ');
out=t.split(/\r?\n/).map((s,i)=>'第'+(i+1)+'行 '+s)
}else throw Error('格式未支持，待人工核查');
let text=out.join('\n').trim();if(!text)return [{file:name,text:'',hash,status:'无提取文本，需 OCR'}];
return [{file:name,text:text.slice(0,250000),hash,status:text.length>250000?'文本截断':'已解析'}]}
function problem(e){return /password|encrypted/i.test(e.message)?'受密码保护，请使用获授权的可读副本':/invalid pdf|pdf structure|formaterror|unexpected|header/i.test(e.message)?'文件结构损坏，请核对原件':e.message.slice(0,120)}
async function parseFile(f){if(f.size>60000000)throw Error('单文件最大 60 MB');return parseBytes(f.name,new Uint8Array(await f.arrayBuffer()))}

// Keep location with each line and carry it across paragraphs. Never reuse packet presets.
function cleanField(s){
 return (s||'').replace(/^(第\d+[行页]|段\d+|幻灯片 \d+)\s*/,'').split(/\s*(?:项目名称|技术成熟度|项目名称|申报单位|主体名称|统一社会信用代码|团队分工|项目团队|核心团队|TRL\s*\d|第\d+[行页]|段\d+)\s*[:：]?/i)[0].trim()
}
function readTitle(docs){
 let x=docs.map(d=>d.text).join('\n').replace(/[\t ]*([：:])[\t ]*/g,'：').replace(/([一-龥]) +(?=[一-龥])/g,'$1').replace(/\r/g,'\n');
 const get=(k,n=80)=>cleanField((x.match(new RegExp('(?:'+k+')[：\\s]*(?:第\\d+[行页] |段\\d+ )?([^\\n|。；]{2,'+n+'})','i'))||[])[1]);
 return {title:get('项目名称|课题名称|项目名|项目题目|项目全称|project name')||docs.find(d=>d.text)?.file.replace(/\.[^.]+$/,'')||'',org:get('申报单位|申报主体|主体名称|单位全称|公司名称|申报机构|申请单位').replace(/([一-龥])\s+(?=\d)/g,'$1'),team:get('团队分工|项目团队|核心团队|团队成员|团队简介'),trl:x.match(/(?:TRL|技术成熟度等级|技术成熟度)\s*(?:[：:=-]|为)?\s*([1-9])(?!\d)/i)?.[1]||''}
}
function factsFor(docs){
 return docs.flatMap((d,di)=>{
 let loc='',all=[],dups=new Set();
 for(let line of d.text.split('\n')){
 let a=line.match(/^(第\d+[页行]|段\d+|幻灯片 \d+|.{1,40}?\s[A-Z]{1,3}\d+\b)/);
 if(a)loc=a[1];
 for(let h of hint(line)){
 let at=loc||'原文片段',key=[at,h.dim,h.line].join('|');
 if(dups.has(key))continue;dups.add(key);
 if(/\.xlsx$/i.test(d.file)&&a){let sheet=a[1].replace(/\s[A-Z]+\d+$/,'');let hit=h.line.split(' | ').find(z=>domain[h.dim].test(z));let ref=hit?.match(/\b[A-Z]{1,3}\d+\b/)?.[0];if(ref)at=sheet+' '+ref}
 let pg=+(at.match(/^第(\d+)页/)?.[1]||0),needs=/OCR|失败/.test(d.pages?.[pg-1]?.status||'');
 let excerpt=h.line.replace(/^(第\d+[页行]|段\d+|幻灯片 \d+)\s*/,'').trim();
 all.push({di,dim:h.dim,kind:needs?'ask':h.kind,title:(needs?'OCR 待核':h.kind==='ask'?'待核':h.kind==='bad'?'限制':'候选')+' · '+dims[h.dim],detail:excerpt.slice(0,180),ask:guide[h.dim],file:d.file,quote:excerpt.slice(0,450),loc:at,auto:true,priority:h.level})
 }}
 return all.sort((a,b)=>b.priority-a.priority).slice(0,160)
 })
}
function ingestSignals(c){
 c.signals=c.facts.map(f=>({doc:f.doc,loc:f.loc,title:f.title,body:f.detail,date:'',time:iso(),ref:f.file,cluster:f.doc+'/'+f.loc,type:'申报原文',side:f.kind==='bad'?'相反':f.kind==='good'?'申请方自述':'待核'}));
 for(let i of c.docs){
 let d=db.docs[i];d.domain??=c.facts.find(f=>f.doc===i)?[1,2,2,2,3,5,4,5][c.facts.find(f=>f.doc===i).dim]:1;
 d.collected??=iso();
 if(!c.signals.some(s=>s.doc===i))c.signals.push({doc:i,loc:'',title:d.file,body:d.status,date:'',time:iso(),ref:d.file,cluster:d.hash,type:'申报附件',side:'待核'})
 }
}

async function boardExport(){
let zip=new JSZip(),esc=s=>enc(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,''),ns='http://schemas.openxmlformats.org/',R=ns+'officeDocument/2006/relationships',S=ns+'spreadsheetml/2006/main',rels=rows=>'<Relationships xmlns="'+ns+'package/2006/relationships">'+rows.map(([t,p],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+R+'/'+t+'" Target="'+p+'"/>').join('')+'</Relationships>';
let tables=[['跟进台账',[['模拟编号','名称','责任人','业务节点','技术门禁','技术报告','市场报告','基准','计划','预计','实际','偏差天','预警','下一步'],...db.board.map(r=>[r.id,r.title,r.owner,'M'+r.m,r.gate,r.tech,r.market,r.original||r.due,r.due,r.expect,r.done,light(r).n,light(r).label,r.task])]],['跟进日志',[['模拟编号','日期','经办','动作'],...db.events.map(e=>[e.ref,e.time,e.role,e.action]),...db.board.flatMap(r=>(r.logs||[]).map(s=>[r.id,'','导入',s]))]],['评审记录',[['模拟编号','轨道','均分','极差','建议','签认','办理意见'],...db.cases.map(c=>[c.id,c.track,Number(ruling(c).mean)||ruling(c).mean,ruling(c).range?+ruling(c).range:'',ruling(c).label,c.dec?.time,c.dec?.opinion])]]];
zip.file('[Content_Types].xml','<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+tables.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>');
zip.file('_rels/.rels',rels([['officeDocument','xl/workbook.xml']]));
zip.file('xl/workbook.xml','<workbook xmlns="'+S+'" xmlns:r="'+R+'"><sheets>'+tables.map(([k],i)=>'<sheet name="'+k+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>');
zip.file('xl/_rels/workbook.xml.rels',rels(tables.map((_,i)=>['worksheet','worksheets/sheet'+(i+1)+'.xml'])));
tables.forEach(([k,rows],i)=>zip.file('xl/worksheets/sheet'+(i+1)+'.xml','<worksheet xmlns="'+S+'"><cols>'+rows[0].map((_,n)=>'<col min="'+(n+1)+'" max="'+(n+1)+'" width="'+(n===rows[0].length-1?58:n===1?30:18)+'" customWidth="1"/>').join('')+'</cols><sheetData>'+rows.map((row,j)=>'<row r="'+(j+1)+'">'+row.map(x=>Number.isFinite(x)?'<c><v>'+x+'</v></c>':'<c t="inlineStr"><is><t>'+esc(x)+'</t></is></c>').join('')+'</row>').join('')+'</sheetData></worksheet>'));
download(await zip.generateAsync({type:'uint8array'}),'验证服务台账.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}
