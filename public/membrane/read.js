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
const nodes=(d,t)=>Array.from(d.getElementsByTagNameNS('*',t)),xml=t=>new DOMParser().parseFromString(t,'application/xml'),txt=(d,t)=>nodes(d,t).map(x=>x.textContent).join('');
function decoder(data){try{return new TextDecoder('utf-8',{fatal:true}).decode(data)}catch{return new TextDecoder('gb18030').decode(data)}}
function guard(z,limit=35000000){
let items=Object.values(z.files);if(items.length>2500||items.reduce((n,e)=>n+(e._data?.uncompressedSize||0),0)>limit)throw Error('压缩包解压量超过演练上限，请分批。')}
async function parseBytes(name,data,depth=0){
let ext=name.split('.').pop().toLowerCase(),out=[],hash=await fileHash(data);
if(ext==='zip'&&depth===0){
let z=await JSZip.loadAsync(data);guard(z,85000000);
for(let x of Object.values(z.files)){if(x.dir)continue;let path=x.name,short=path.split('/').pop();
try{if(x._data?.uncompressedSize>20000000)throw Error('文件过大');let items=await parseBytes(short,await x.async('uint8array'),1);out.push(...items.map(d=>({...d,path})))}catch(e){out.push({file:short,path,text:'',status:e.message})}}
return out}
if(['docx','pptx','xlsx'].includes(ext)){
let z=await JSZip.loadAsync(data);guard(z);const doc=async k=>xml(await z.file(k).async('string'));
if(ext==='docx')nodes(await doc('word/document.xml'),'p').forEach((p,i)=>out.push('段'+(i+1)+' '+txt(p,'t')));
if(ext==='pptx')for(let s of Object.keys(z.files).filter(x=>/^ppt\/slides\/slide\d+.xml$/.test(x)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))){
let p=await doc(s);out.push('幻灯片 '+s.match(/\d+/)[0]+' '+nodes(p,'t').map(t=>t.textContent).join(' '))}
if(ext==='xlsx'){
let strings=z.file('xl/sharedStrings.xml')?nodes(await doc('xl/sharedStrings.xml'),'si').map(i=>txt(i,'t')):[];
let pages=nodes(await doc('xl/workbook.xml'),'sheet'),rels=nodes(await doc('xl/_rels/workbook.xml.rels'),'Relationship');
for(let [i,p] of pages.entries()){
let rel=rels.find(r=>r.getAttribute('Id')===p.getAttribute('r:id')),target=rel?.getAttribute('Target')||'worksheets/sheet'+(i+1)+'.xml';
let sh=await doc(target.startsWith('/')?target.slice(1):'xl/'+target);
for(let row of nodes(sh,'row'))out.push(p.getAttribute('name')+' '+nodes(row,'c').map(c=>{let v=txt(c,'v'),f=txt(c,'f');return c.getAttribute('r')+' '+(c.getAttribute('t')==='s'?strings[+v]||'':v||txt(c,'t'))+(f?' [='+f+']':'')}).join(' | '))}}
}else if(/^(pdf|png|jpe?g|webp|bmp)$/.test(ext)){return [await readScans(name,data,hash,ext)]}else if(['csv','txt','json','html','htm','xml','md','log','eml'].includes(ext)){
let t=decoder(data);if(/^(htm|html|xml)$/.test(ext))t=t.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<[^>]+>/g,' ');
out=t.split(/\r?\n/).map((s,i)=>'第'+(i+1)+'行 '+s)
}else throw Error('格式未支持，待人工核查');
let text=out.join('\n').trim();if(!text)return [{file:name,text:'',hash,status:'无提取文本，需 OCR'}];
return [{file:name,text:text.slice(0,250000),hash,status:text.length>250000?'文本截断':'已解析'}]}
async function parseFile(f){if(f.size>60000000)throw Error('单文件最大 60 MB');return parseBytes(f.name,new Uint8Array(await f.arrayBuffer()))}
function factsFor(docs){return docs.flatMap((d,di)=>hint(d.text).map(x=>({di,dim:x.dim,kind:x.kind,title:(x.kind==='ask'?'待核':'候选')+' · '+dims[x.dim],detail:x.line.slice(0,130),ask:guide[x.dim],file:d.file,quote:x.line.slice(0,350),loc:x.line.match(/^(第\d+[页行]|段\d+|幻灯片 \d+|.{1,28} [A-Z]+\d+ )/)?.[0]||'原文片段',auto:true})))}
function readTitle(docs){
const t=docs.map(x=>x.text).join('\n'),m=t.match(/(?:项目名称|课题名称|项目名)[：:\s]*(?:第\d+行 |段\d+ )?([^\n|，]{3,65})/),org=t.match(/(?:申报单位|主体名称|单位全称)[：:\s]*(?:第\d+行 |段\d+ )?([^\n|，]{3,45})/);
return {title:m?.[1]?.trim()||docs[0]?.file.split('.')[0]||'',org:org?.[1]||'',trl:t.match(/TRL\s*([1-9])\b/i)?.[1]||'',team:t.match(/(?:团队分工|项目团队|核心团队)[：:\s]*(?:第\d+行 |段\d+ )?([^\n]{3,90})/)?.[1]||''}}
async function boardExport(){
let zip=new JSZip(),esc=s=>enc(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,''),ns='http://schemas.openxmlformats.org/',R=ns+'officeDocument/2006/relationships',S=ns+'spreadsheetml/2006/main',rels=rows=>'<Relationships xmlns="'+ns+'package/2006/relationships">'+rows.map(([t,p],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+R+'/'+t+'" Target="'+p+'"/>').join('')+'</Relationships>';
let tables=[['跟进台账',[['模拟编号','名称','责任人','业务节点','技术门禁','技术报告','市场报告','基准','计划','预计','实际','偏差天','预警','下一步'],...db.board.map(r=>[r.id,r.title,r.owner,'M'+r.m,r.gate,r.tech,r.market,r.original||r.due,r.due,r.expect,r.done,light(r).n,light(r).label,r.task])]],['跟进日志',[['模拟编号','日期','经办','动作'],...db.events.map(e=>[e.ref,e.time,e.role,e.action]),...db.board.flatMap(r=>(r.logs||[]).map(s=>[r.id,'','导入',s]))]],['评审记录',[['模拟编号','轨道','均分','极差','建议','签认','办理意见'],...db.cases.map(c=>[c.id,c.track,Number(ruling(c).mean)||ruling(c).mean,ruling(c).range?+ruling(c).range:'',ruling(c).label,c.dec?.time,c.dec?.opinion])]]];
zip.file('[Content_Types].xml','<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+tables.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>');
zip.file('_rels/.rels',rels([['officeDocument','xl/workbook.xml']]));
zip.file('xl/workbook.xml','<workbook xmlns="'+S+'" xmlns:r="'+R+'"><sheets>'+tables.map(([k],i)=>'<sheet name="'+k+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>');
zip.file('xl/_rels/workbook.xml.rels',rels(tables.map((_,i)=>['worksheet','worksheets/sheet'+(i+1)+'.xml'])));
tables.forEach(([k,rows],i)=>zip.file('xl/worksheets/sheet'+(i+1)+'.xml','<worksheet xmlns="'+S+'"><cols>'+rows[0].map((_,n)=>'<col min="'+(n+1)+'" max="'+(n+1)+'" width="'+(n===rows[0].length-1?58:n===1?30:18)+'" customWidth="1"/>').join('')+'</cols><sheetData>'+rows.map((row,j)=>'<row r="'+(j+1)+'">'+row.map(x=>Number.isFinite(x)?'<c><v>'+x+'</v></c>':'<c t="inlineStr"><is><t>'+esc(x)+'</t></is></c>').join('')+'</row>').join('')+'</sheetData></worksheet>'));
download(await zip.generateAsync({type:'uint8array'}),'验证服务台账.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}
