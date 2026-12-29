"use strict";
const by=id=>document.getElementById(id),say=s=>by('answer').textContent=s;
const unpack=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0));
let gen=0;
function wipe(){gen++;by('agreed').checked=false;by('pair').value=by('usc').value='';say('未验 · 已清空，配对有效期内可在后台撤销。')}
window.addEventListener('pagehide',wipe);by('clear').onclick=wipe;
by('go').onclick=async()=>{
let m=by('pair').value.trim().match(/^([a-z0-9-]{5,63})\.([A-Za-z0-9_-]{43})$/),code=by('usc').value.trim().toUpperCase(),v=++gen;
if(!m||!/^[0-9A-Z]{18}$/.test(code)||!by('agreed').checked)return say('未验 · 请核对临时配对码、授权与统一代码。');
by('go').disabled=true;by('pair').value='';say('等待本机确认 · 未验');
try{
let key=await crypto.subtle.importKey('raw',unpack(m[2]),'AES-GCM',false,['encrypt','decrypt']),iv=crypto.getRandomValues(new Uint8Array(12)),te=new TextEncoder();
let body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode('req735')},key,te.encode(JSON.stringify({code,ts:Math.floor(Date.now()/1000)})));
let r=await fetch('https://'+m[1]+'.trycloudflare.com/query',{method:'POST',body:btoa(String.fromCharCode(...iv,...new Uint8Array(body))),credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(60000)});
if(!r.ok)throw Error();
let bytes=unpack(await r.text()),out=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:te.encode('res735')},key,bytes.slice(12)),obj=JSON.parse(new TextDecoder().decode(out));
if(v!==gen)return;
if(obj.code!==code||!obj.name||!obj.state)return say('未验 · 未取得匹配回执。请核实授权、额度或服务状态。');
say('独立授权核验 · 登记摘要\n'+obj.name+'\n'+obj.code+'　'+obj.state+'\n查询时间 '+obj.at+'　仅本页显示，不计入项目判断。')
}catch{if(v===gen)say('未验 · 后台不可达、配对失效或未获确认。')}finally{by('go').disabled=false}
}