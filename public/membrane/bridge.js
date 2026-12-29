"use strict";
const by=id=>document.getElementById(id),say=s=>by('answer').textContent=s;
const unpack=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0));
let gen=0;
function wipe(){resetReceipt();by('load').value='';gen++;by('agreed').checked=false;by('pair').value=by('usc').value='';say('未验 · 已清空，配对有效期内可在后台撤销。')}
window.addEventListener('pagehide',wipe);by('clear').onclick=wipe;
by('go').onclick=async()=>{
let m=by('pair').value.trim().match(/^([a-z0-9-]{5,63})\.([A-Za-z0-9_-]{43})$/),code=by('usc').value.trim().toUpperCase(),v=++gen;
if(!m||!/^[0-9A-Z]{18}$/.test(code)||!by('agreed').checked)return say('未验 · 请核对临时配对码、授权与统一代码。');
resetReceipt();by('go').disabled=true;by('pair').value='';say('等待本机确认 · 未验');
try{
let key=await crypto.subtle.importKey('raw',unpack(m[2]),'AES-GCM',false,['encrypt','decrypt']),iv=crypto.getRandomValues(new Uint8Array(12)),te=new TextEncoder();
let body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode('req735')},key,te.encode(JSON.stringify({code,ts:Math.floor(Date.now()/1000)})));
let r=await fetch('https://'+m[1]+'.trycloudflare.com/query',{method:'POST',body:btoa(String.fromCharCode(...iv,...new Uint8Array(body))),credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(60000)});
if(!r.ok)throw Error();
let bytes=unpack(await r.text()),out=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:te.encode('res735')},key,bytes.slice(12)),obj=JSON.parse(new TextDecoder().decode(out));
if(v!==gen)return;
await showReceipt(obj,code,v)
}catch{if(v===gen)say('未验 · 后台不可达、配对失效或未获确认。')}finally{by('go').disabled=false}
}
let receipt;
function resetReceipt(){receipt=null;by('export').disabled=true}
async function showReceipt(x,expected,id){
 if(x?.format!=='receipt.735.v1'||!x.payload||!x.signature||!x.spki)throw Error();
 let data=unpack(x.payload),k=await crypto.subtle.importKey('spki',unpack(x.spki),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
 if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},k,unpack(x.signature),data))throw Error();
 const sum=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).map(v=>v.toString(16).padStart(2,'0')).join('');
 if(sum!==x.sha256)throw Error();
 let o=JSON.parse(new TextDecoder().decode(data)),h=o.registration;
 if(!o.name||!o.state||!o.at||String(o.status)!=='200'||!/^[0-9A-Z]{18}$/.test(o.code)||expected&&expected!==o.code)throw Error();
 let t=[expected?'实时授权回包':'历史授权回执复盘 · 非本次查询','查询 '+o.at+'　状态码 '+o.status,o.name+'　'+o.state,o.code,'法定代表人　'+(h.OperName||'未返回'),'注册资本　'+(h.RegistCapi||h.RegisteredCapital||'未返回')+'　实缴　'+(h.RecCap||h.PaidUpCapital||'未返回'),'曾用名　'+(h.OriginalName||JSON.stringify(h.HistoryNames||h.OriginalNames)||'未返回'),'股东记录　'+o.owners.length,...o.owners.map(a=>[a.StockName||'名称未载',a.StockPercent||'比例未载','认缴 '+(a.ShouldCapi??'未载'),'实缴 '+(a.RealCapi??'未载')].join(' · ')),'变更记录　'+o.changes.length,...o.changes.map(a=>[a.ChangeDate,a.ProjectName,a.BeforeContent,'→',a.AfterContent].join(' ')),'本机签名及摘要一致。回放时需另对后台留核摘要，不等同平台签章。',sum];
 if(id!==gen)return;receipt=x;by('export').disabled=false;say(t.join('\n'))
}
by('load').onchange=async e=>{let f=e.target.files[0];if(!f)return;wipe();let id=gen;try{if(f.size>5000000)throw Error();await showReceipt(JSON.parse(await f.text()),null,id)}catch{if(id===gen)say('未验 · 复盘文件异常或签名不一致。')}};
by('export').onclick=()=>{if(!receipt)return;let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(receipt)],{type:'application/json'}));a.download='735-'+receipt.sha256.slice(0,12)+'.receipt.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
