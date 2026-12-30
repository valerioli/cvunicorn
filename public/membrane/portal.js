'use strict';
const $=(sel,el=document)=>el.querySelector(sel), $$=(s,el=document)=>Array.from(el.querySelectorAll(s)), main=$('main'), header=$('header'), dialog=$('dialog');
const stages=['申报与初筛','立项评估','方案与立项','实施与管控','验收转化'];
const roles={applicant:'申报人',staff:'验证中心',expert:'评审专家'};
const status={draft:'草稿',submitted:'待初筛',returned:'待补件',active:'验证中',completed:'已完结',stopped:'已终止'};
const reports={pending:'未开始',working:'编制中',done:'已交付'},grades={service:'只做验证',A:'A 类',B:'B 类',C:'C 类'};
const paths={add:'M12 5v14M5 12h14',arrow:'M4 12h15m-6-6 6 6-6 6',back:'M20 12H5m6-6-6 6 6 6',check:'m4 12 5 5L20 6',file:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h4',ask:'M4 4h16v13H9l-5 4zM8 9h8m-8 4h5',down:'m6 9 6 6 6-6',exit:'M11 3H4v18h7m-1-9h11m-5-5 5 5-5 5',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',close:'M6 6l12 12M6 18 18 6',team:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 20v-2a7 5 0 0 1 14 0v2M17 5a4 4 0 0 1 0 7m2 2q3 1 3 6',upload:'M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6',search:'M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0m-2 5 6 6',download:'M12 3v13m-5-5 5 5 5-5M5 20h14',refresh:'M20 10a8 8 0 1 0-1 6M20 4v6h-6'};
const ico=k=>'<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const field=(label,key,val='',type='text',extra='')=>`<label>${label}${type==='area'?`<textarea name="${key}" rows="3" ${extra}>${h(val)}</textarea>`:`<input type="${type}" name="${key}" value="${h(val)}" ${extra}>`}</label>`;
const button=(key,label,cls='',x='')=>`<button type="button" data-a="${key}" class="${cls}" ${x}>${label}</button>`;
const opts=(dict,val)=>Object.entries(dict).map(([k,v])=>`<option value="${h(k)}" ${k===val?'selected':''}>${h(v)}</option>`).join('');
const choose=(label,key,dict,val)=>`<label>${label}<select name="${key}">${opts(dict,val)}</select></label>`;
const brand='<div class="brand"><img width="35" alt="" src="/mark.svg"><b>膜研</b><span>先进膜材概念验证服务</span></div>';
const stamp=t=>new Date(typeof t==='number'?t*1000:t).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
function today(){return new Date(Date.now()+8*36e5).toISOString().slice(0,10)}
const late=x=>x.due&&x.due<today()&&!['completed','stopped'].includes(x.status);
const formData=f=>Object.fromEntries(new FormData(f));
let u,conf,p,files=[],permits=[],all=[],experts=[],sources=[],loaded='',turns=[],page='',search='',tab='',dirty=false,busy=0,changeKey='',temporaryURL,view=0,packet,topic='all',focused=0,reportKind='tech';
const staff=()=>u.role==='staff',owner=()=>u.role==='applicant',closed=()=>['stopped','completed'].includes(p.status),editable=()=>owner()&&['draft','returned'].includes(p.status);
const setup=location.hash.startsWith('#setup=')?location.hash.slice(7):'';
if(setup)history.replaceState(null,'','/');
let timer;
function say(s){let box=$('#toast');box.textContent=s;box.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>box.classList.remove('show'),4200)}
function error(ex){let el=dialog.open?$('.danger',dialog):$('.danger',main);if(el){el.textContent=ex.message;el.hidden=false}else say(ex.message)}
const identitySync=typeof BroadcastChannel==='function'?new BroadcastChannel('membrane.session'):null;
let invalidated=false;
function identityChanged(){
 if(invalidated)return;
 invalidated=true; dirty=false;view++;clearFiles();dialog.close();
 document.body.style.visibility='hidden';location.replace('/');
}
if(identitySync)identitySync.onmessage=()=>identityChanged();
window.addEventListener('pageshow',e=>{if(e.persisted)identityChanged()});
async function api(path,data={},binary=false,retry=0){
 if(publicTrial&&path==='files/add'&&new Blob([JSON.stringify(data)]).size>4049900)throw Error('远程试用仅限模拟资料，单次提交请控制在 3 MB 内。');
 if(invalidated)throw Error('登录账号已变化，请重新登录');
 if(path!=='auth/me'||u)data={...data,_actor:u?.id||''};
 let r;try{r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store'})}catch{throw Error('连接中断。请保留页面，网络恢复后重试。')}
 if(publicTrial&&[502,503,504].includes(r.status)&&retry===0&&['auth/me','portfolio/list','projects/list','projects/get','files/list','permits/list','portfolio/get'].includes(path)){
  await new Promise(resolve=>setTimeout(resolve,700));return api(path,data,binary,1)
 }
 if(r.ok&&binary)return r.blob();
 let o;try{o=await r.json()}catch{throw Error('服务暂时不可用，请稍后重试。')}
 if(!r.ok){if(r.status===503&&o.offline&&['auth/me','portfolio/list'].includes(path)&&!u)return {items:[],user:null,experience:true,registrationEnabled:true,offline:true};if(r.status===401&&(u||o.error==='登录账号已变化，请重新登录'))identityChanged();throw Error(o.error||'操作未完成')}return o
}
function reset(){identitySync?.postMessage('changed');identityChanged()}
function popup(title,html){if(dialog.open)dialog.close();dialog.innerHTML=`<div class="row"><h2>${h(title)}</h2>${button('close',ico('close'),'bare','aria-label="关闭"')}</div><div class="danger" role="alert" hidden></div>`+html;dialog.showModal();dialog.scrollTop=0}
function clearFiles(){if(temporaryURL)URL.revokeObjectURL(temporaryURL);temporaryURL=null}
dialog.onclose=clearFiles;
function language(){return button('language',I18n.en()?'中文':'EN','locale')}
const noticeVersion='trial-2026-12-v1';
function consentPanel(){
 return `<div class="consent-group">
 <div class="consent-line"><input id="useData" type="checkbox" aria-describedby="consentProblem"><div><label for="useData">我已阅读并同意</label>${button('privacy','《隐私说明》','inline')}<label for="useData">，用于手机号验证与项目服务。</label></div></div>
 ${publicTrial?'<div class="consent-line"><input id="sendAbroad" type="checkbox" aria-describedby="consentProblem"><div><label for="sendAbroad">我单独同意使用境外服务转接。</label>'+button('transfer','查看详情','inline')+'</div></div>':''}
 <div id="consentProblem" role="alert" hidden></div></div>`
}
function agreed(){
 const group=$('.consent-group');if(!group)return false;
 const unchecked=$$('input',group).filter(el=>!el.checked);
 const msg=$('#consentProblem');msg.hidden=!unchecked.length;
 if(!unchecked.length)return true;
 msg.textContent=unchecked[0].id==='useData'?'请先勾选隐私说明，再获取或验证短信。':'使用官网前，请单独同意境外转接。';
 unchecked[0].focus({preventScroll:true});group.scrollIntoView({block:'nearest'});
 for(const el of unchecked){
  el.setAttribute('aria-invalid','true');const row=el.closest('.consent-line');
  row.classList.add('missing');clearTimeout(row._flash);
  row._flash=setTimeout(()=>row.classList.remove('missing'),1100);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)row.animate([0,-5,4,-3,2,0].map(n=>({transform:'translateX('+n+'px)'})),{duration:310,easing:'ease-out'})
 }
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)navigator.vibrate?.(32);
 return false
}
function approval(){
 return {consent:$('#useData')?.checked?noticeVersion:'',transfer:!!$('#sendAbroad')?.checked}
}
function showPrivacy(abroad){
 const t=(cn,en)=>I18n.en()?en:cn;
 const pairs=abroad?[
 [t('谁负责转接','Who provides the relay'),t('官网通过 Vercel Inc. 在境外转接请求，可能经过中国香港、美国等地。可向 privacy@vercel.com 咨询，并说明使用的域名和时间。','Vercel Inc. processes site requests outside mainland China, potentially in Hong Kong and the US. To exercise your rights, contact privacy@vercel.com with the domain and time.')],
 [t('转接哪些信息','Data in transit'),t('提供页面时会处理 IP 地址与浏览器信息。登录及办理项目时还会转接手机号、验证码、会话标识、填写内容、上传的文件及对话。网站通过 HTTPS 接收请求，转接缓存中的业务内容经加密，设置约 35 秒的有效期。服务商可能另行保留访问与安全日志。','Page delivery uses your IP and browser details. The service also handles your phone number, verification code, session identifier, form content, uploads and messages over HTTPS. Encrypted relay messages expire after about 35 seconds. Provider access and security logs may persist separately.')],
 [t('其他选择','Alternatives'),t('不勾选仍可浏览项目集。可在中心电脑直接打开本机版，使用本机短信入口办理。','You can still browse the public portfolio, or use the local portal on the center computer.')]]
 :[
 [t('膜研项目 · 比赛体验','Membrane project · Trial'),t('仅供本人使用手机号验证身份。请用模拟项目体验，不上传真实商业秘密、证件、征信材料或他人信息。','Verify with your own mobile number. Use sample materials. Do not upload real trade secrets, identity documents, credit reports or other people’s information.')],
 [t('登录与项目服务','Access and project services'),t('手机号交由阿里云号码认证服务发送和校验一次性验证码，有效期 5 分钟。中心用手机号的不可直接还原标识识别账号。为防滥用，限流记录采用摘要。首次验证通过自动创建项目方账号。','Alibaba Cloud verifies your mobile number with a one-time code valid for five minutes. The center stores a keyed identifier for account lookup and digests for rate limiting. First verification creates your applicant account.')],
 [t('使用范围','Visibility'),t('称呼、团队和职务均可选，用于预填申报。项目提交后中心人员和获派专家按权限处理相关资料。对外展示需另行确认。登录使用必要的会话 Cookie，语言偏好保存在浏览器。','Your optional profile prefills applications. Center staff and assigned reviewers can see submitted materials within their remit. Publication requires separate approval. A session cookie maintains sign-in. Language is stored in your browser.')],
 [t('保留和删除','Retention and erasure'),t('体验数据保存在中心电脑。手机账号连续 30 天未登录后，服务下次运行时清理账号及对应体验项目。可在「我的资料」查看、更正、撤回并删除。下载副本、独立备份和服务商留存记录需另行处理。','Trial records are stored on the center computer. After 30 days without phone sign-in the service deletes that account and its projects on its next run. Use My profile to review, correct or erase them. Downloaded copies, separate backups and provider records require separate handling.')],
 [t('联系膜研项目','Contact'),t('登录后在「我的资料」中点「联系项目组」，也可通过项目内「联系中心」提出查阅、更正或删除申请。不接受授权仍可查看公开项目。','Use Contact the team in My profile or Contact the center within a project to request access, correction or deletion. Public projects are available without consent.')]];
 popup(t(abroad?'境外转接说明':'隐私说明',abroad?'Overseas transfer':'Privacy notice'),'<div class="notice-body" data-no-i18n>'+pairs.map(([title,body])=>'<h3>'+title+'</h3><p>'+body+'</p>').join('')+'<small>2026.12 · v1</small></div>'+button('close',t('返回','Back'),'primary full'))
}

async function contactPrivacy(){
 let r=await api('auth/support');
 if(staff()){
 const list=r.items.map(x=>'<form class="support-form" data-id="'+h(x.uid)+'"><h3>'+h(x.name)+' · '+stamp(x.sent)+'</h3>'+field('回复','reply',x.response||'','area','required maxlength="500"')+'<button class="primary">回复申请</button></form>').join('');
 popup('隐私申请',list||'<p>暂无申请</p>');return
 }
 popup('联系项目组','<p>申请查阅、更正或删除体验资料。中心收到后会在此回复。</p>'+
 (r.item?'<div class="notice">'+h(r.item.response||'已提交，请在此查看回复。')+'</div>':'')+
 (!r.item||r.item.response?button('privacyApply','提交隐私申请','primary'):''))
}
function login(mode='phone'){
 if(!['internal','staff','setup','experience'].includes(mode))mode='phone';
 const first=mode==='setup',phone=mode==='phone',invited=mode==='internal',demo=mode==='experience'&&conf.experience;
 const title=phone?'项目方手机登录':first?'设置中心管理员':invited?'接受内部邀请':demo?'体验账号登录':'内部登录',sms=conf.smsEnabled;
 page='login';
 document.body.className='login';header.innerHTML=brand+'<div class="account">'+(!first?button('showcase','项目集','link'):'')+language()+'</div>';
 main.innerHTML=`<section class="welcome"><div><div class="eyebrow">概念验证中心</div><h1>从第一份材料<br>到中试与转化</h1><p>申报项目，跟进验证节点，查阅技术与市场报告。</p></div>
 <svg aria-hidden="true" viewBox="0 0 640 350" class="film"><defs><linearGradient id="sheet" x1="0" y1="0" x2="0.65" y2="0.93"><stop stop-color="#f9fdff"/><stop offset=".31" stop-color="#70c9f7"/><stop offset=".59" stop-color="#2467c5"/><stop offset=".91" stop-color="#a3e6ff"/><stop offset="1" stop-color="#f9fcff"/></linearGradient></defs>
 ${Array.from({length:24},(_,i)=>`<path transform="translate(0 ${i*3.7})" d="M-70 220C230 -68 349 410 696 6L710 93C313 476 204 10 -70 302Z" stroke="#f6feff" stroke-width="1.4" fill="url(#sheet)" opacity="${i===23?.89:.45}"/>`).join('')}</svg></section>
 <section class="auth"><form id="auth" data-mode="${mode}" data-phone="${phone}">
 <h1>${title}</h1>
 ${conf.offline?'<small class="trial">中心当前离线，暂时不能登录或提交。</small>'+button('reconnect','恢复连接','link'):''}
 ${phone?`<p>首次验证后自动注册。再次登录即可查看项目进度。</p>
 <div class="phone-no">${field('手机号','phone','','tel','autocomplete="tel-national" inputmode="tel" maxlength="15" required pattern="([+]86 ?)?1[3-9][0-9]{9}" placeholder="中国大陆手机号"')}<span>+86</span></div>
 <div class="code">${field('验证码','code','','text','maxlength="6" inputmode="numeric" pattern="[0-9]{6}" required autocomplete="one-time-code"')}${button('send','获取验证码','',sms?'':'disabled')}</div>
 ${sms?'<small>阿里云发送验证码，5 分钟有效，请勿转发。</small>':!conf.offline?'<p class="notice">短信验证暂不可用，请稍后重试。</p>':''}`:
 `<p>${first?'仅在这台电脑首次设置。':invited?'请填写中心发给你的内部邀请码。':demo?'仅可使用模拟资料，请勿提交真实信息。':'仅限中心工作人员与受邀专家。'}</p>
 ${invited?field("内部邀请码","invite","","text","required"):first?field('姓名','name','','text','required maxlength="40" autocomplete="name"'):''}
 ${field('账号','account','','text','required autocomplete="username" maxlength="32" placeholder="'+(invited||first?'字母开头，4 至 32 位':'输入登录账号')+'"')}
 ${field('密码','password','','password','required minlength="10" maxlength="128" autocomplete="'+(invited||first?'new-password':'current-password')+'" placeholder="至少 10 位"')}`}
 ${demo&&!publicTrial?'<label class="tick"><input type="checkbox" name="rememberDemo">在本机保持登录 7 天</label>':''}
 ${phone?consentPanel():''}<p class="danger" role="alert" hidden></p><button class="primary full"  ${conf.offline||phone&&!sms?'disabled':''}>${phone?'进入我的项目':first||invited?title:'登录'}${ico('arrow')}</button>
 ${phone&&conf.experience?'<small class="trial">请用本人手机号收码。项目和材料仅限模拟。</small>':''}
 ${first?'':phone?button('staff','已有账户登录 · 中心人员与专家','minor full'):invited?button('staff','返回内部登录','link full'):(demo?'':button('internal','接受内部邀请','link full'))+button('login','项目方手机登录','minor full')}</form></section>`
}
function basicForm(){
 const f=u.profile||{};
 return `<form id="personal" class="profile-editor"><h2>基本信息</h2><p>选填。下次申报会自动带入，你可以随时修改。</p>
 <div class="person-grid">${field('如何称呼你','name',f.name||'','text','autocomplete="name" maxlength="40"')}
 ${field('团队或机构','org',f.org||'','text','autocomplete="organization" maxlength="200"')}
 ${field('职务或项目分工','job',f.job||'','text','autocomplete="organization-title" maxlength="100"')}</div>
 <div class="danger" role="alert" hidden></div><div class="row tools"><button class="primary">保存资料</button>${button('skip','稍后再填','link')}</div><div class="privacy-tools">${button('privacy','隐私说明','link')}${button('support','联系项目组','link')}${button('revoke','撤回同意并删除','link')}</div></form>`
}
function basics(){
 if(!owner()||!u.profile)return;
 const slot=$('#basics');
 if(slot){slot.innerHTML=basicForm();return}
 popup('我的资料',basicForm())
}
function hideBasics(){
 if(dialog.open)dialog.close();
 if($('#basics'))$('#basics').replaceChildren();
 try{sessionStorage.setItem('skipped-'+u.id,'1')}catch{}
}
function requestProfile(){
 if(!owner()||!u.profile||Object.values(u.profile).some(Boolean))return false;
 try{return !sessionStorage.getItem('skipped-'+u.id)}catch{return true}
}
function shell(){
 document.body.className='';if(!$('#assistant'))document.body.insertAdjacentHTML('beforeend',button('helper',ico('ask')+' 项目助手','floating','id="assistant" aria-label="项目助手" title="项目助手"'));header.innerHTML='<button type="button" class="brand public-link" data-a="publicHome" title="项目集">'+brand.slice(19,-6)+'</button>'+`<nav>${button('home',owner()?'我的项目':staff()?'五阶段看板':'待我复核',page==='brief'?'':'selected')}${owner()&&u.profile?button('basics','我的资料'):''}${staff()&&!conf.experience?button('brief','内部知识库',page==='brief'?'selected':''):''}${staff()&&conf.local?button('packet','比赛资料',page==='packet'?'selected':''):''}</nav><div class="account">${conf.experience?'<small class="sim">模拟数据</small>':''}${language()}<span>${h(u.name)} <small>${roles[u.role]}</small></span>${button('logout',ico('exit'),'bare','aria-label="退出登录" title="退出登录"')}</div>`
}
function next(x){return ({draft:'补齐申报信息并提交',returned:x.request||'按退补意见补充材料',submitted:x.next||(owner()?'等待中心初筛':'安排初筛复核'),completed:'验证服务已办结',stopped:'验证服务已终止',active:x.next||x.node||(owner()?'等待中心安排下一节点':'安排下一节点')})[x.status]}
function progress(x){
 return `<ol class="steps" aria-label="五阶段验证进度">${stages.map((s,i)=>{
 let passed=x.status==='completed'||i+1<x.stage,active=i+1===x.stage&&!passed;
 return `<li class="${passed?'passed':active?'now':''}" ${active?'aria-current="step"':''}><span>${passed?ico('check'):i+1}</span><b>${s}</b></li>`}).join('')}</ol>`
}
function badge(x){return `<small class="badge ${x.status}">${status[x.status]}</small>`}
function due(x){return x.due?`<span class="${late(x)?'warn':''}">${late(x)?'已逾期 · ':''}${h(x.due)} 截止</span>`:''}
const hint=x=>`<div class="indicators">${['tech','market'].map(k=>`<span class="${x[k]}">${k==='tech'?'技术':'市场'} · ${reports[x[k]]}</span>`).join('')}</div>`;
function summary(x){return `<div class="row"><div class="mini">${badge(x)} <span>${h(x.field||'领域待补充')}</span></div>${due(x)}</div><h2>${h(x.title||'未命名项目')}</h2>${progress(x)}<div class="next"><div><small>下一步</small><strong>${h(next(x))}</strong></div><div><small>中心负责人</small><strong>${h(x.manager||'待分配')}</strong></div></div>`}
function marker(list){return JSON.stringify(list.map(a=>[a.id,a.version]))}
function reviewer(){
 const type=u.name.split(' · ').at(-1);
 return ({技术专家:['技术评审','优先核对技术指标、验证方法和放大风险。'],投资复核:['投资评审','优先核对客户需求、单位成本和商业化条件。'],产业专家:['产业评审','优先核对应用场景、产线适配和供需条件。']})[type]||['专家评审','核对项目资料，向中心提交评审意见。']
}
function task(x){
 if(owner())return ['draft','returned'].includes(x.status);
 if(!['active','submitted'].includes(x.status))return false;
 return staff()?(!x.expertId&&!x.grade||!!x.grade||late(x)||!x.next):!x.grade
}
const byTask=(a,b)=>Number(task(b))-Number(task(a))||Number(b.status==='returned')-Number(a.status==='returned')||(a.due||'9999').localeCompare(b.due||'9999');
async function home(){
 let r=await api('projects/list'); all=r.projects;experts=r.experts||[];changeKey=marker(all);
 page='home';p=null;view++;dirty=false;sources=[];files=[];turns=[];permits=[];loaded='';shell();
 main.innerHTML=`<section class="${owner()?'wrap':'wide'}"><div class="title row"><h1>${owner()?'我的项目':staff()?'验证服务看板':reviewer()[0]}</h1><div class="tools">${staff()?button('support','隐私申请','link')+button('invite','邀请专家'):''}${owner()?button('create',ico('add')+'申报项目','primary'):button('home',ico('refresh'),'','aria-label="刷新" title="刷新"')}</div></div>
 ${u.role==='expert'?'<p class="review-intro">'+reviewer()[1]+'</p>':''}
 <div id="basics">${requestProfile()?basicForm():''}</div><div class="row filters"><label class="search">${ico('search')}<input id="find" type="search" aria-label="搜索项目" placeholder="项目、机构或成员" value="${h(search)}"></label><select aria-label="筛选项目" id="topic">${opts({all:'全部项目',todo:'待处理',late:'已逾期',returned:'待补件',finished:'已结束'},topic)}</select><span id="total"></span></div>
 <div id="queue"></div><div id="list"></div></section>`;renderList()
}
function renderList(){
 let subset=all.filter(x=>[x.title,x.org,x.manager,x.field,x.owner,...x.team.map(t=>t.name)].join(' ').toLowerCase().includes(search.toLowerCase())&&({all:true,todo:task(x),late:late(x),returned:x.status==='returned',finished:['stopped','completed'].includes(x.status)})[topic]);
 $('#total').textContent=subset.length+' 个项目';
 if(!staff()){
   subset.sort(byTask);
   const groups=owner()?[['all','全部项目',all.length],['todo','待我处理',all.filter(task).length],['returned','待补件',all.filter(x=>x.status==='returned').length]]:[['all','已分配项目',all.length],['todo','待我处理',all.filter(task).length],['late','已逾期',all.filter(late).length]];
   $('#queue').innerHTML=groups.map(([k,title,num])=>button('filter','<span>'+title+'</span><b>'+num+'</b>',topic===k?'picked':'','aria-pressed="'+(topic===k)+'" data-id="'+k+'"')).join('')
 }
 if(u.role==='expert'){
   $('#list').innerHTML='<div class="board inbox">'+(subset.map(x=>`<button class="card" data-a="open" data-id="${x.id}">
    <div class="queue-main"><small>${h(x.org||x.owner)}</small><strong>${h(x.title)}</strong><span>${h(x.field)}</span></div>
    <div><span class="muted">${h(x.stageName||stages[x.stage-1])}</span><div class="work-label">${x.status==='returned'?'等待项目方补件':x.grade?'已提交复核':task(x)?'待提交复核':status[x.status]}</div>${due(x)}</div>
    <div class="work-next"><span class="muted">下一步</span><p>${h(next(x))}</p></div>
    <div class="action-link"><span>进入项目</span>${ico('arrow')}</div></button>`).join('')||'<p class="empty">没有匹配项目</p>')+'</div>';return
 }
 if(owner()){
 $('#list').innerHTML=subset.map(x=>`<article class="paper project">${summary(x)}<div class="row">${hint(x)}${button('open',(x.status==='draft'?'继续填写':x.status==='returned'?'查看补件':'查看项目')+ico('arrow'),'link','data-id="'+x.id+'"')}</div></article>`).join('')||`<div class="paper zero">${all.length?'没有匹配项目':'<h2>第一个项目，从介绍团队开始</h2><p>填好项目简介和团队分工就能提交。公司和商业计划书可以稍后补充。</p>'+button('create','开始填写'+ico('arrow'),'primary')}</div>`;return}
 $('#list').innerHTML=`<div class="board">${stages.map((s,i)=>{
 let arr=subset.filter(a=>a.stage===i+1).sort((a,b)=>Number(late(b))-Number(late(a))||(a.due||'9999').localeCompare(b.due||'9999'));
 return `<section><div class="row coltitle"><h3><small>0${i+1}</small> ${s}</h3><b>${arr.length}</b></div>${arr.map(x=>`<button class="card" data-a="open" data-id="${x.id}"><span class="row">${badge(x)}<small>${h(x.manager||'待分配')}</small></span><strong>${h(x.title)}</strong><small>${h(x.org||x.owner+'团队')}</small><p>${h(next(x))}</p>${hint(x)}${due(x)}</button>`).join('')||'<p class="empty">暂无项目</p>'}</section>`}).join('')}</div>`
}

const stagesNext=['核对申报材料','评估技术与市场可行性','确认试验方案与验收指标','安排小试与中试','核对双报告与成果移交'];
const kindName={bp:'申报材料',tech:'技术报告',market:'市场报告'};
function member(t={}){return `<section class="member"><div class="row"><b>成员</b>${button('removeMember','移除','link')}</div><div class="grid">${field('姓名','name',t.name)}${field('项目分工','role',t.role)}</div><details ${t.bio||t.education||t.awards?'open':''}><summary>经历、教育与获奖</summary>${field('相关经历','bio',t.bio,'area')}${field('教育背景','education',t.education)}${field('奖项与成果','awards',t.awards)}</details></section>`}
function teamBlock(){
 return `<section class="team"><h3>项目团队 <small>${p.team.length} 人 · 申报自述</small></h3>${p.team.map(t=>`<div class="person"><span class="avatar">${h(t.name?.slice(-2))}</span><div><strong>${h(t.name)}</strong>　${h(t.role)}${t.bio||t.education||t.awards?`<details><summary>背景与成果</summary>${[t.bio,t.education,t.awards].filter(Boolean).map(a=>'<p>'+h(a)+'</p>').join('')}</details>`:''}</div></div>`).join('')}</section>`
}
function edit(){
 return `<section class="paper"><div class="row"><h2>${p.revision?'补充材料':'提交验证申请'}</h2>${badge(p)}</div>${p.request?'<p class="notice">中心反馈　'+h(p.request)+'</p>':''}
 <form id="edit"><div class="drop"><strong>已有商业计划书？</strong><p>上传后自动起草，已有内容保留。提交前只有你可见。</p>${uploadBox()}<div id="fileList">${fileList()}</div><div id="prefill"></div></div>
 ${field('项目名称','title',p.title,'text','maxlength="160" required placeholder="例如，高通量中空纤维膜验证"')}
 <div class="grid">${field('技术领域','field',p.field)}${field('公司或机构（选填）','org',p.org,'text','placeholder="尚未成立可以留空"')}</div>
 ${field('技术简介','summary',p.summary,'area','required maxlength="12000" placeholder="准备验证什么，已有何种样品或数据？"')}
 <h3>团队与分工</h3><div id="members">${(p.team.length?p.team:[{name:u.profile?.name??u.name,role:u.profile?.job||'申报联系人'}]).map(member).join('')}</div>${button('addMember',ico('add')+'添加成员','link')}
 <details class="fold" ${p.need||p.marketPlan||p.maturity?'open':''}><summary>技术阶段、验证需求与市场</summary>${field('当前阶段','maturity',p.maturity)}${field('希望中心支持的工作','need',p.need,'area')}${field('应用场景与市场依据','marketPlan',p.marketPlan,'area')}</details>
 <div class="row foot"><span id="saved">仅本人可见</span><div>${button('save','保存草稿')}<button class="primary">核对并提交 ${ico('arrow')}</button></div></div></form></section>`
}
const publicTrial=location.hostname==='membrane.cvunicorn.com';
function uploadBox(){return `<div class="tools">${staff()?'<select id="kind" aria-label="交付物类型">'+opts({tech:'技术报告',market:'市场报告'},reportKind)+'</select>':''}
 ${button('upload',ico('upload')+(staff()?'选取报告':'上传 BP 或附件'))}<input hidden id="upload" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.xlsx,.pptx,.csv,.txt,.zip,.html" multiple></div>
 <div id="progress" hidden><progress max="100"></progress><small role="status"></small></div><small>${publicTrial?'远程试用仅限模拟资料，单次提交请控制在 3 MB 内。':'PDF、图片、Office、文本或 ZIP，每件最多 25 MB。请勿上传核心配方、身份证或个人征信报告。'}</small>`}
function fileList(){
 return files.map(f=>`<div class="file"><div>${ico('file')}<div><b>${h(f.name)}</b><small>${kindName[f.kind]} · ${f.rev>p.revision?'未提交':'第 '+f.rev+' 版'} · ${Math.ceil(f.size/1024)} KB</small></div></div><div>${button('source','阅读','link','data-id="'+f.id+'"')}${button('download',ico('download'),'bare','data-id="'+f.id+'" aria-label="下载原件"')}${f.rev>p.revision?button('removeFile','移除','link','data-id="'+f.id+'"'):''}</div></div>`).join('')
}
let publication=null;
async function openProject(id,section='',same=false){
 let n=++view, [a,b]=await Promise.all([api('projects/get',{id}),api('files/list',{id})]);if(view!==n)return;
 p=a.project;files=b.files;page='detail';loaded='';sources=[];dirty=false;
 if(!same){turns=[];window.scrollTo(0,0)}
 permits=[];publication=null;
 if(p.revision&&u.role!=='expert'){
 const [v,g]=await Promise.all([api('permits/list',{id}),api('portfolio/get',{id})]);if(n!==view)return;permits=v.items;publication=g.item
 }
 shell();tab=section||(editable()?'edit':'overview');draw()
}
function draw(){
 let openPermit=permits.some(a=>a.state===(owner()?'requested':'granted'));
 let tabs={...(editable()?{edit:'填报材料'}:{overview:'项目进度'}),archive:'智能资料库',...(p.revision?{timeline:'沟通与记录'}:{}),...(!owner()?{review:'内部审核'}:{}),...(p.revision&&u.role!=='expert'?{permit:'本人核验'+(openPermit?' · 待处理':''),public:'对外展示'}:{})};
 if(!tabs[tab])tab=Object.keys(tabs)[0];
 main.innerHTML=`<div class="wrap"><div class="row crumb">${button('home',ico('back')+(owner()?'我的项目':'返回看板'),'link')}<small>${p.revision?'第 '+p.revision+' 版 · ':''}${stamp(p.updatedAt)} 更新</small></div>
 ${tab!=='overview'&&tab!=='edit'?'<h2 class="subject">'+h(p.title||'申报草稿')+'</h2>':''}
 <nav class="tabs">${Object.entries(tabs).map(([k,v])=>button('tab',v,k===tab?'selected':'','data-key="'+k+'"')).join('')}</nav><div id="section"></div></div>`;
 $('#section').innerHTML=({edit,overview,archive,timeline,review,permit,public:publish})[tab]();
 if(tab==='archive')prepare().then(showProfile).catch(error)
 if(tab==='edit'&&files.length)prepare().then(()=>fillDraft(false)).catch(error)
}
function overview(){
 let latest=[...p.events].reverse().find(e=>!e.internal&&(e.kind==='message'||(e.kind==='request'&&p.status==='returned')));
 let actions=closed()?'':owner()?button('msg','联系中心','primary'):staff()?button('assign','安排工作','primary')+button('reviewTab','查看审核'):button('reviewTab','去复核','primary');
 return `<article class="paper project">${summary(p)}<div class="row action">${hint(p)}<div>${actions}</div></div>
 ${latest?'<p class="notice">'+h(latest.actor)+'　'+h(latest.text)+'</p>':''}</article>
 <section class="paper">${teamBlock()}<details class="fold"><summary>项目简介与验证需求</summary>${['org','summary','maturity','need','marketPlan'].map((k,i)=>p[k]?'<small>'+['申报机构','技术简介','技术阶段','验证需求','市场应用'][i]+'</small><p>'+h(p[k])+'</p>':'').join('')}</details>
 <details class="fold"><summary>报告与原件 · ${files.length}</summary>${fileList()||'暂未提交附件'}</details></section>`
}
function timeline(){
 return `<section class="paper"><div class="row"><h2>项目记录</h2><div>${button('history','历次申报')}${!closed()&&u.role!=='expert'?button('msg','发送消息','primary'):''}</div></div><ol class="history">${p.events.slice().reverse().map(e=>`<li><small>${stamp(e.at)}　${h(e.actor)} · ${roles[e.role]||'中心'}${e.internal?' · 内部':''}</small><p>${h(e.text)}</p></li>`).join('')}</ol></section>`
}
function review(){
 let active=!closed()&&p.status!=='returned',who=staff()?experts.find(x=>x.id===p.expertId)?.name:u.name;
 return `<section class="paper"><div class="row"><h2>内部审核</h2><small>申请人不可见</small></div>
 <div class="lane">${['中心受理',who?who+' 复核':'中心复核','中心跟进'].map((x,i)=>'<span class="'+(i===(p.grade?2:1)?'on':'')+'">'+h(x)+'</span>').join(ico('arrow'))}</div>
 <h3>${h(grades[p.grade]||'等待人工复核')}</h3><p>${p.grade?h(p.reviewer+' · '+p.review):p.status==='returned'?'等待补件后再复核':'请结合团队、技术和市场依据判断。服务跟进与投资决定分开。'}</p>
 <div class="tools">${staff()&&!closed()?button('assign','设置经办与专家'):''}${active&&(!staff()||!p.expertId)?button('decide','提交复核',p.grade?'':'primary'):''}${active&&staff()&&p.grade?button('advance',p.stage===5?'办结服务':'进入'+stages[p.stage],'primary'):''}${active&&staff()?button('request','退回补件'):''}${!closed()?button('note','内部意见'):''}${staff()&&!closed()?button('stop','终止服务','link warn'):''}</div>
 <details class="fold" open><summary>内部流转记录</summary>${p.events.filter(e=>e.internal).reverse().map(e=>`<p><small>${stamp(e.at)} · ${h(e.actor)}</small><br>${h(e.text)}</p>`).join('')||'<p>尚无内部意见</p>'}</details></section>`
}
const urls={education:'https://my.chsi.com.cn/archive/index.jsp',check:'https://www.chsi.com.cn/xlcx/bgcx.jsp',credit:'https://ipcrs.pbccrc.org.cn/index1.do'};
function permit(){
 let states={requested:'待本人确认',granted:'待当面核验',declined:'未同意',withdrawn:'已撤回',expired:'已到期',closed:'本轮已结束',seen:'已人工核对',mismatch:'人工核对有出入'};
 return `<section class="paper"><div class="row"><h2>本人核验</h2>${staff()&&!closed()&&p.status!=='returned'?button('askPermit','发起核验','primary'):''}</div>
 <p>仅限申报人本人，不能代替其他成员授权。按需逐项确认，7 天内有效。中心只留核验记录，不收取网站密码、验证码或征信原件。</p>
 ${permits.map(a=>{let ed=a.category==='education',arg='data-id="'+a.ticket+'"';return `<section class="ticket"><div class="row"><strong>${ed?'学信网在线验证报告':'个人信用报告'} · ${h(a.person)}</strong><span>${states[a.state]}</span></div>
 <p>${h(a.why)}</p><small>接收方为本项目中心经办人 · 第 ${a.rev} 版 · 截至 ${stamp(a.until)}</small>
 <div class="tools">${owner()&&a.state==='requested'?button('grant','本人授权','primary',arg)+button('decline','不同意','',arg):''}
 ${a.state==='granted'?(owner()?`<a rel="noopener noreferrer" target="_blank" href="${urls[a.category]}">${ed?'前往学信档案申请报告':'前往征信中心本人查询'} ↗</a>`:(ed?`<a rel="noopener noreferrer" target="_blank" href="${urls.check}">去学信网核验 ↗</a>`:'')+button('confirm','记录当面核对','',arg)):''}
 ${owner()&&['granted','seen','mismatch'].includes(a.state)?button('withdraw','撤回授权','',arg):''}</div></section>`}).join('')||'<p>当前没有核验申请。无需提前准备个人报告。</p>'}</section>`
}
function publish(){
 let v=publication||{},copy=v.state==='pending'||v.state==='live',items=copy?v.team:p.team;
 return `<section class="paper"><h2>对外展示</h2><p>${({live:'项目已在项目集中展示。',pending:'等待中心审核公开稿。',withdrawn:'项目已撤下。'})[v.state]||'本项目尚未公开。'}</p>
 ${owner()&&!copy?`<form id="publish">${field('展示名称','title',p.title,'text','required')}${field('领域','field',p.field,'text','required')}${field('公开简介','summary',p.summary.slice(0,200),'area','required')}<details class="fold"><summary>English · 英文版（选填）</summary>${field('Project','titleEn')}${field('Field','fieldEn')}${field('Summary','summaryEn','','area')}</details><strong>选择已获同意的团队成员</strong>${items.map((t,i)=>`<label class="tick"><input type="checkbox" name="person" value="${i}">${h(t.name)} · ${h(t.role)}</label>`).join('')}<label class="tick"><input type="checkbox" required>已核对公开稿并获所列成员同意，申请在项目集展示以上文字和勾选的姓名、分工。</label><button class="primary">提交公开稿</button></form>`:copy?`<h3>${h(v.title)}</h3><small>${h(v.field)}</small><p>${h(v.summary)}</p><p>${h([v.titleEn,v.fieldEn,v.summaryEn].filter(Boolean).join(" · "))}</p>${items.map(t=>'<p>'+h(t.name)+' · '+h(t.role)+'</p>').join('')}${staff()&&v.state==='pending'?button('release','审核并发布','primary'):''}${button('unpublish',v.state==='pending'?'撤回公开稿':'撤下展示')}`:''}</section>`
}

function archive(){
 return `<section class="paper"><div class="row"><h2>项目资料库</h2>${button('helper',ico('ask')+'问资料','primary')}</div>
 ${(editable()||(staff()&&!closed()))?uploadBox():''}<div id="fileList">${fileList()||'<p>还没有附件，可先就申报内容提问。</p>'}</div>
 <div id="profile"></div></section>`
}
async function indexFile(f){
 let cached=sources.find(x=>x.id===f.id);if(cached)return cached;
 const pid=p.id;let pages=(await api('files/pages',{id:pid,fid:f.id})).pages;
 if(p?.id!==pid)throw Error('项目已切换');let item={id:f.id,name:f.name,pages};
 if(!sources.some(a=>a.id===f.id))sources.push(item);return item
}
const labels={title:'项目名称',org:'申报机构',field:'领域',summary:'技术简介',need:'验证需求',marketPlan:'市场应用',maturity:'成熟度',team:'团队',trl:'成熟度',risks:'待核实项',equipment:'设备',metrics:'技术指标'};
async function prepare(){
 if(page==='brief'||!p)return;
 if(loaded===p.id)return;
 let pid=p.id;
 for(let f of files)await indexFile(f);
 let lines=Object.keys(labels).filter(k=>k!=='team'&&p[k]).map(k=>labels[k]+'：'+p[k]);
 lines.push(...p.team.map(t=>'团队成员：'+t.name+'，分工：'+t.role+'，'+[t.bio,t.education,t.awards].filter(Boolean).join('，')));
 lines.push('当前阶段：'+p.stageName+'，'+status[p.status]+'。下一步：'+next(p)+'。负责人：'+(p.manager||'待分配')+'。'+(p.due?'截止日：'+p.due:''));
 sources=sources.filter(a=>a.id!=='project');sources.push({id:'project',name:'申报与进度',pages:lines.map((text,i)=>({page:i+1,text}))});
 loaded=pid
}
function cite(c,i){
 const file=sources.find(s=>s.id===c.id);
 return `<button type="button" class="citation" data-a="source" data-id="${h(c.id)}" data-num="${Number(c.page)||1}"><b>${i===undefined?'':'['+(i+1)+'] '}${h(file?.name)} · ${/\.pdf$/i.test(file?.name)?'第 '+c.page+' 页':'片段 '+c.page}</b><span>${h(c.quote)}</span></button>`
}
function docSources(){return sources.filter(a=>a.id!=='project')}
function showProfile(){
 if(!$('#profile'))return;let facts=Library.profile(docSources());
 $('#profile').innerHTML=Object.entries(facts).filter(([k,v])=>v.length).map(([k,v])=>`<details class="fold"><summary>${labels[k]||h(k)} · ${v.length} 处线索</summary>${v.map(x=>cite(x)).join('')}</details>`).join('')
}
async function fillDraft(auto){
 if(!$('#edit')||!files.length||!Library.prefill)return;
 let r=Library.prefill(docSources()),f=$('#edit'),filled=[];
 if(auto){
  for(let [k,v] of Object.entries(r.values)){
    if(!v||k==='team')continue;
    let inp=f.elements.namedItem(k);if(inp&&!inp.value.trim()){inp.value=v;filled.push(labels[k])}
  }
  let members=readDraft().team;
  if(r.values.team?.length&&(!members.length||(members.length===1&&members[0].name===(u.profile?.name??u.name)&&members[0].role===(u.profile?.job||'申报联系人')&&!members[0].education&&!members[0].bio&&!members[0].awards))){
   $('#members').innerHTML=r.values.team.map(member).join('');filled.push('团队')
  }
  if(filled.length)dirty=true
 }
 $('#prefill').innerHTML=(filled.length?'<p class="notice">已根据原件起草 '+filled.join('、')+'。请核对后提交。</p>':'')+(r.evidence.length?`<details class="fold"><summary>填表依据 · ${r.evidence.length} 处</summary>${r.evidence.map(a=>'<small>'+h(labels[a.field])+'</small>'+cite(a)).join('')}</details>`:'')+button('fill','根据原件补全空白项','link');
 if(auto&&!filled.length)say('已保留已有内容，没有可直接补全的新字段')
}
function readDraft(){
 const f=$('#edit'),d={};for(let k of ['title','org','summary','field','maturity','marketPlan','need'])d[k]=f.elements.namedItem(k).value.trim();
 d.team=$$('.member',f).map(m=>Object.fromEntries($$('input,textarea',m).map(v=>[v.name,v.value.trim()])));return d
}
async function save(){
 let r=await api('projects/save',{...readDraft(),id:p.id,version:p.version});p=r.project;dirty=false;loaded='';
 $('#saved').textContent='草稿已保存 · '+stamp(p.updatedAt)
}
async function upload(input){
 const list=Array.from(input.files), prog=$('#progress');input.value='';if(!list.length)return;
 let kind=$('#kind')?.value||'bp';
 if(staff()&&!I18n.confirm('这份'+kindName[kind]+'将直接提供给申报人。确认上传已审核的版本？'))return;
 let bad=[];prog.hidden=false;reportKind=kind;busy++;
 try{
 for(let [i,file] of list.entries())try{
 if(publicTrial&&file.size>3000000)throw Error('远程试用仅限模拟资料，单次提交请控制在 3 MB 内。');
 if(file.size===24215763&&file.name.toLowerCase().endsWith('.zip')){
 const key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('');
 if(key==='3d8f89a323da44202a28d723ffa65511d03479328e62c2349b089a527a358b5f')throw Error('已识别为比赛整包。114 份资料涉及多个项目，请用本机中心账号打开「比赛资料」。')
 }
 const tell=(v,t)=>{$('progress',prog).value=v;$('small',prog).textContent=(i+1)+' / '+list.length+'　'+file.name+' · '+t};
 tell(1,'读取中');let r=await Library.extract(file,({done,total,label})=>tell(Math.min(86,Math.max(3,done/(total||1)*86||3)),label||'识别中'));
 tell(88,'保存到中心');let b=new Uint8Array(await file.arrayBuffer()),chunks=[];for(let i=0;i<b.length;i+=24576)chunks.push(btoa(String.fromCharCode(...b.subarray(i,i+24576))));
 const res=await api('files/add',{id:p.id,version:p.version,kind,name:file.name,bytes:chunks.join(''),pages:r.pages});
 tell(100,res.duplicate?'已存在':'已保存');if(res.duplicate)bad.push(file.name+' 已存在，未重复保存');
 let check=r.pages.filter(x=>!x.text.trim()||/低|未识别|空白/.test(x.status));
 if(check.length)bad.push(file.name+' 第 '+check.map(x=>x.page).join('、')+' 页需要核对原件');
 }catch(e){bad.push(file.name+' · '+e.message)}
 files=(await api('files/list',{id:p.id})).files;$('#fileList').innerHTML=fileList();loaded='';await prepare();
 if(tab==='edit'){await fillDraft(true);if(dirty)await save()}else showProfile();
 if(bad.length)popup('请核对以下附件',bad.map(x=>'<p>'+h(x)+'</p>').join('')+button('close','返回项目','primary'));
 else say('已保存 '+list.length+' 件材料')
 }finally{busy--;prog.hidden=true}
}
async function rawFile(f){
 let b=await api('files/open',{id:p.id,fid:f.id},true);
 let sum=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer()))].map(v=>v.toString(16).padStart(2,'0')).join('');
 if(sum!==f.digest)throw Error('原件校验不符');return b
}
async function readSource(id,num){
 let f=files.find(a=>a.id===id),src=f?await indexFile(f):sources.find(a=>a.id===id);
 if(!src)return;if(dialog.open)dialog.close();
 let pg=src.pages.find(a=>a.page===num)||src.pages[0];if(!pg)return;
 popup(src.name,`<div class="row"><select id="pages" aria-label="选择页面" data-id="${h(id)}">${src.pages.map(a=>'<option value="'+a.page+'" '+(pg===a?'selected':'')+'>'+(/\.pdf$/i.test(src.name)?'第 '+a.page+' 页':'片段 '+a.page)+'</option>').join('')}</select>${f?button('download','原件'+ico('download'),'','data-id="'+id+'"'):''}</div><small>${h(pg.status||'检索文本')}</small><div id="original"></div><p class="pre">${h(pg.text||'本页未识别到文字，请查看原件。')}</p>${turns.length?button('helper','回到对话','link'):''}`);
 let dest=$('#original');
 if(f&&/\.pdf$/i.test(src.name)){
  let pdfjs=await import('/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';
  let pdf=await pdfjs.getDocument({data:await (await rawFile(f)).arrayBuffer(),isEvalSupported:false,maxImageSize:32000000}).promise;
  try{let doc=await pdf.getPage(pg.page),v=doc.getViewport({scale:1}),vp=doc.getViewport({scale:Math.min(1240/v.width,1900/v.height)}),can=document.createElement('canvas');can.width=vp.width;can.height=vp.height;await doc.render({canvasContext:can.getContext('2d'),viewport:vp}).promise;dest.appendChild(can)}finally{await pdf.destroy()}
 }else if(f&&/\.(png|jpeg|jpg|webp)$/i.test(f.name)){
  let blob=await rawFile(f);if(dest.isConnected){let img=new Image();img.src=temporaryURL=URL.createObjectURL(blob);img.alt=f.name;dest.appendChild(img)}
 }
}
const intro=[{id:'guide',name:'中心申报指引',pages:[{page:1,text:'申报项目先注册账号。上传商业计划书 BP 后核对项目名、技术简介、团队姓名和分工，再提交。未成立公司同样可申请。'},{page:2,text:'五个阶段依次是申报与初筛、立项评估、方案与立项、实施与管控、验收转化。登录后在我的项目查看进度和补件。'},{page:3,text:'外部访客只能查看公开的项目简介和获准展示的成员。项目申报不等于同意对外公开。'}]}];
async function helper(){
 if(dialog.open)dialog.close();
 if(p)await prepare();else if(page!=='brief'&&page!=='packet')sources=intro;
 if((p||page==='brief'||page==='packet')&&!turns.length)turns=(await api('recall',{id:p?.id||(page==='packet'?'packet':'internal')})).turns;
 popup(p?'项目助手':page==='packet'?'比赛资料助手':page==='brief'?'内部资料助手':'申报助手',`<small>${p?h(p.title||'申报草稿'):page==='packet'?'仅本机赛事模拟':page==='brief'?'仅中心内部可见':'申报指引'} · ${conf.ai&&(p||page==='brief'||page==='packet')?'本机 AI，回答请对照原件':'原文检索'}</small>
 <div id="chat"></div>${turns.length?button("clearChat","清空我的对话","link"):""}<div class="tools prompts">${(p?['团队有哪些成员？','需要什么设备？','下一步是什么？']:page==='brief'?['如何判断团队？','五阶段是什么？']:['怎么申报项目？','怎么查进度？']).map(s=>button('prompt',s,'link')).join('')}${tab==='edit'&&p?button('fill','帮我填表',''):''}</div><form id="ask" class="chatbar"><input name="question" aria-label="提问" required maxlength="360" autocomplete="off" placeholder="向当前资料提问…"><button class="primary">发送</button></form>`);renderChat();$('#ask input').focus()
}
function renderChat(){let chat=$('#chat');if(!chat)return;chat.innerHTML=turns.map(t=>`<p class="asked">${h(t.q)}</p><p class="pre">${h(t.a)}</p>${t.c.length?'<details '+(t===turns.at(-1)?'open':'')+'><summary>依据 · '+t.c.length+' 处</summary>'+t.c.map(cite).join('')+'</details>':''}`).join('');chat.scrollTop=chat.scrollHeight}
async function ask(q){
 q=q.trim();if(!q)return;
 let match=Library.ask(q,sources),last=turns.at(-1);
 if(last&&(!match.citations.length||/^(那|他|她|还有|再|其|它)/.test(q))){
 let ref=Library.ask(last.q+' '+q,sources);
 if(ref.citations.length&&/^(那|他|她|还有|再|其|它|具体)/.test(q))match=ref
 }
 let c=match.citations, context=turns.slice(-2).flatMap(t=>[{role:'user',content:t.q},{role:'assistant',content:t.a.slice(0,400)}]);
 let t={q,a:c.length?'正在核对原文…':match.answer,c};turns.push(t);renderChat();
 if(c.length&&conf.ai&&(p||page==='brief'||page==='packet'))try{
 let answer=(await api('ask',{id:p?.id||(page==='packet'?'packet':'internal'),question:q,snippets:c.map(a=>a.quote.slice(0,560)),history:context})).answer;
 t.a=answer||match.answer
 }catch{t.a='本机模型暂时不可用，以下是原文。\n'+match.answer}
 else t.a=match.answer;
 if(p||page==='brief'||page==='packet')await api('remember',{id:p?.id||(page==='packet'?'packet':'internal'),turns:turns.slice(-12)});
 renderChat()
}
async function brief(){
 let res=await api('brief');page='brief';p=null;tab='';files=[];turns=[];sources=res.sources;shell();
 main.innerHTML=`<div class="wrap"><div class="row title"><h1>内部知识库</h1>${button('helper',ico('ask')+'提问','primary')}</div><p>中心内部工作依据。以下为对话与会议摘编，保留时间定位。</p>${sources.map(s=>`<section class="paper"><h2>${h(s.name)}</h2>${s.pages.map(pg=>'<p>'+h(pg.text)+'</p>').join('')}</section>`).join('')}</div>`
}

function formPopup(title,action,fields,label='确认',extra=''){
 popup(title,`<form data-op="${action}" id="action" ${extra}>${fields}<div class="end">${button('close','取消')}<button class="primary">${label}</button></div></form>`)
}
function arrange(advance){
 const stage=p.stage+(advance?1:0),inSeven=new Date(Date.now()+7*864e5+8*36e5).toISOString().slice(0,10);
 let fields=stage>5?'':`<small>以下安排会同步给申请人，内容和建议日期均可修改。</small><div class="grid">${field('中心负责人','manager',p.manager||u.name)}${field('计划完成日','due',advance?inSeven:p.due||inSeven,'date')}</div>${field('当前节点','node',(!advance&&p.node)||stages[stage-1])}${field('下一步','next',(!advance&&p.next)||stagesNext[stage-1],'area')}`;
 if(advance)fields+=field('给团队的说明（选填）','text','','area');
 else fields+='<div class="grid">'+choose('技术报告','tech',reports,p.tech)+choose('市场报告','market',reports,p.market)+'</div><hr>'+choose('内部评审人（仅本版获派账号可复核）','expertId',{'':'中心自行复核',...Object.fromEntries(experts.map(a=>[a.id,a.name]))},p.expertId)+'<small>改派将收回旧专家的访问权限，并要求重新复核。交付前请在资料库上传报告。</small>';
 formPopup(!advance?'安排工作':stage===6?'确认服务办结':'进入'+stages[stage-1],advance?'advance':'update',fields,advance?'确认推进':'保存并通知')
}
function safeLeave(){return !dirty||I18n.confirm('有尚未保存的内容。确认放弃这些修改？')}
async function run(a,b){
 const id=b.dataset.id;
 if(a==='privacy'||a==='transfer')return showPrivacy(a==='transfer');
 if(a==='support')return contactPrivacy();
 if(a==='privacyApply'){await api('auth/support',{request:true});return contactPrivacy()}
 if(a==='revoke'){
  if(!I18n.confirm('撤回后将删除本人的手机账号、体验项目和附件，并立即退出。确认删除？'))return;
  await api('auth/withdraw',{confirm:true});reset();return
 }
 if(a==='basics')return basics();
 if(a==='skip')return hideBasics();
 if(a==='publicHome'&&safeLeave())return showcase();
 if(a==='filter'){topic=id;$('#topic').value=id;return renderList()}
 if(a==='reconnect'){location.hash=$('#auth').dataset.mode;location.reload();return}
 if(a==='language')return I18n.toggle();
 if(a==='close'){dialog.close();return}
 if(a==='helper')return helper();if(a==='clearChat'){turns=[];if(p||page==='brief'||page==='packet')await api('remember',{id:p?.id||(page==='packet'?'packet':'internal'),turns:[]});return renderChat()}
 if(a==='prompt')return ask(I18n.original(b));
 if(a==='source')return readSource(id,Number(b.dataset.num));
 if(a==='download'){let f=files.find(x=>x.id===id),link=document.createElement('a');link.href=URL.createObjectURL(await rawFile(f));link.download=f.name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);return}
 if(page==='login'){
  let mode=$('#auth').dataset.mode;
  if(a==='send'){
  if(!agreed())return;
  let input=$('#auth input[name=phone]');input.value=input.value.trim().replace(/^[+]86 ?/,'');
  if(!input.reportValidity())return;
  let phone=input.value;let r=await api('auth/send',{phone,purpose:'login',...approval()});let n=r.retryAfter||60;b.dataset.hold='1';b.disabled=true;say('请查看手机验证码');let countdown=setInterval(()=>{b.textContent=--n+' 秒后重发';if(n<=0){clearInterval(countdown);delete b.dataset.hold;b.disabled=false;b.textContent='获取验证码'}},1000);return}
  if(a==='showcase')return showcase();
  return login(a)
 }
 if(['home','logout','tab','brief','refreshDetail','reviewTab'].includes(a)&&!safeLeave())return;
 if(a==='packet'&&safeLeave()){filterDocs=null;return contest()}
 if(a==='caseDocs'){$('#qDocs').value='';packetRows(packet.cases.find(c=>c.id===id)||null);$('#packetList').scrollIntoView();return}
 if(a==='home')return home();
 if(a==='brief')return brief();
 if(a==='create'){let d=await api('projects/create',u.profile?.org?{org:u.profile.org}:{});return openProject(d.project.id)}
 if(a==='logout'){await api('auth/logout');reset();return}
 if(a==='open')return openProject(id);
 if(a==='refreshDetail')return openProject(p.id,tab,true);
 if(a==='tab'||a==='reviewTab'){
  if(dirty)await openProject(p.id,a==='tab'?b.dataset.key:'review',true);
  else{tab=a==='tab'?b.dataset.key:'review';draw()}return
 }
 if(a==='addMember'){$('#members').insertAdjacentHTML('beforeend',member());$$('.member input').at(-5)?.focus();dirty=true;return}
 if(a==='removeMember'){b.closest('.member').remove();dirty=true;return}
 if(a==='save'){await save();say('已保存，只对你可见');return}
 if(a==='fill'){if(dialog.open)dialog.close();if(!files.length){$('#upload').click();return}await prepare();return fillDraft(true)}
 if(a==='upload'){$('#upload').click();return}
 if(a==='removeFile'){if(!I18n.confirm('从本次草稿移除此附件？已填写的内容将保留。'))return;await api('files/remove',{id:p.id,fid:id});files=files.filter(x=>x.id!==id);loaded='';sources=[];turns=[];$('#fileList').innerHTML=fileList();if($('#prefill'))$('#prefill').innerHTML='';return}
 if(a==='assign'||a==='advance')return arrange(a==='advance');
 if(a==='decide')return formPopup('人工复核 · 第 '+p.revision+' 版','review',choose('复核建议','grade',{'':'请选择结论',...grades},p.grade)+field('请说明依据与待确认项','text',p.review||'','area','required')+'<small>仅中心和获派复核人可见，投资和扶持须另行决策。</small>','提交中心');
 if(['msg','request','note','stop'].includes(a)){
  let label={msg:owner()?'发给验证中心':'发给 '+p.owner,request:'请团队补充什么？',note:'记录内部意见',stop:'终止原因'}[a];
  return formPopup(label,a==='msg'?'message':a,field(a==='note'?'申请人不可见':'申请人和中心均可见','text','','area','required maxlength="4000"'),a==='stop'?'终止服务':a==='request'?'确认退回':'提交')
 }
 if(a==='history'){
  let d=await api('projects/revisions',{id:p.id});popup('历次申报',d.revisions.map(r=>`<details class="fold"><summary>第 ${r.revision} 版 · ${stamp(r.at)}</summary><h3>${h(r.title)}</h3><p>${h(r.team.map(x=>x.name+' · '+x.role).join('、'))}</p>${['org','field','summary','need','maturity','marketPlan'].map(k=>r[k]?'<p>'+h(r[k])+'</p>':'').join('')}</details>`).join(''));return
 }
 if(a==='askPermit')return formPopup('发起本人核验','permit-request',choose('核验范围','category',{education:'学信网在线验证报告',credit:'个人信用报告'},'education')+field('具体用途','why','核对申报人本人教育经历与所述资质是否一致。','area','required maxlength="200"')+'<label class="tick" id="invest" hidden><input name="investment" type="checkbox">已启动投前尽调，需要申请人本人现场出示报告。</label><small>只向申报账号本人提出申请。本人拒绝不会被自动扣分。</small>','发送申请');
 if(a==='grant'||a==='confirm'){
 let v=permits.find(x=>x.ticket===id);let t=a==='grant';
 formPopup(t?'本人单项授权':'记录人工核验','permit-'+a,`<p>${h(v.person)} · ${v.category==='education'?'学信网在线验证报告':'个人信用报告'}</p><p>${h(v.why)}</p><p>限中心经办人当面核对，有效期至 ${stamp(v.until)}。可随时撤回，保留操作记录。此授权不允许平台直接代查。</p>`+(t?field('输入本人姓名','person','','text','required')+'<label class="tick"><input required name="own" type="checkbox">我为申请人本人，同意按上述用途当面出示并核对。</label>':choose('人工记录','result',{seen:'已核对原件',mismatch:'材料存在出入'})+'<label class="tick"><input required name="manual" type="checkbox">已经当面确认身份，并根据官方原件进行核对。</label>'),t?'本人同意':'保存记录','data-ticket="'+id+'"');return
 }
 if(a==='decline'||a==='withdraw'){
 if(I18n.confirm('确认'+I18n.original(b)+'？')){await api('permits/'+a,{id:p.id,ticket:id});await openProject(p.id,tab,true)}return
 }
 if(a==='unpublish'||a==='release'){
 if(I18n.confirm(a==='release'?'已确认内容适宜公开，并核对授权范围？':'确定撤下这份公开稿？')){await api('portfolio/'+(a==='release'?'publish':'withdraw'),{id:p.id,version:publication.version});await openProject(p.id,tab,true)}return
 }
 if(a==='invite')formPopup('邀请内部人员','invite',choose('岗位','specialty',{技术专家:'技术专家',产业专家:'产业专家',投资复核:'投资复核'})+field('姓名','name','','text','required maxlength="30"')+'<small>仅限指定账号。邀请码单次有效，24 小时内交给本人自行设置密码。</small>','创建邀请')
}
async function submit(f){
 let data=formData(f);
 if(f.matches('.support-form')){await api('auth/support',{uid:f.dataset.id,reply:data.reply});dialog.close();say('已保存');return}
 if(f.id==='personal'){
  const r=await api('auth/profile',data);u=r.user;hideBasics();shell();say('已保存');return
 }
 if(f.id==='auth'){
 let mode=f.dataset.mode,op=mode==='setup'?'setup':mode==='phone'?'auth/phone':'auth/login';
 if(mode==='experience'){data.experienceAccess=true;data.rememberDemo=data.rememberDemo==='on'}
 if(mode==='phone'){if(!agreed())return; Object.assign(data,approval())}
 if(mode==='setup')data.key=setup;
 if(data.invite){op='accept'}
 let r=await api(op,data);u=r.user;identitySync?.postMessage('changed');turns=[];sources=[];shell();return home()
 }
 if(f.id==='ask'){f.reset();return ask(data.question)}
 if(f.id==='edit'){
 await save();
 formPopup('核对并提交','submit',`<p><b>${h(p.title)}</b></p><p>${h(p.team.map(m=>m.name+' · '+m.role).join('、'))}</p><p>${files.filter(x=>x.kind==='bp').length} 件申报附件。提交后中心和获派专家可查看申报内容，访客不可见。</p>`+(p.revision?field('本次补充内容','text','','area'):'')+'<label class="tick"><input type="checkbox" required>已核对自动填写的内容，有权提交上述团队信息和材料。</label>','确认提交');return
 }
 if(f.id==='publish'){
 data.team=$$('input[name=person]:checked',f).map(x=>({name:p.team[+x.value].name,role:p.team[+x.value].role}));delete data.person;
 await api('portfolio/propose',{...data,consent:true,id:p.id});return openProject(p.id,tab,true)
 }
 if(f.id==='action'){
 let op=f.dataset.op;
 if(op==='invite'){let r=await api('invite',data);popup('请私下交给受邀人','<p>使用中心访问地址进入注册，选择内部邀请。不要将邀请码公布在公示页。</p><code>'+h(r.code)+'</code>');return}
 if(op.startsWith('permit-')){
 for(let k of ['manual','investment','own'])data[k]=!!data[k];
 await api('permits/'+op.slice(7),{id:p.id,ticket:f.dataset.ticket,...data})
 }else await api('projects/'+op,{id:p.id,version:p.version,...data});
 dialog.close();await openProject(p.id,op==='submit'?'overview':op==='request'?'timeline':op==='message'?'timeline':op==='update'?'overview':tab,true);
 say(({submit:'已提交至验证中心',review:'复核意见已送达中心',request:'补件要求已送达项目方',message:'消息已发送'})[op]||'已保存')
 }
}
async function withBusy(b,fn){
 if(busy){
  if(b?.dataset?.a==='helper'){
   const old=view;for(let i=0;busy&&i<50;i++)await new Promise(r=>setTimeout(r,60));
   if(busy||dialog.open||!b.isConnected||old!==view)return
  }else return
 }
 busy++;let btn=b?.matches('button')?b:$('button:not([type=button])',b||document);
 if(btn)btn.disabled=true;
 try{await fn()}catch(ex){error(ex)}finally{busy--;if(btn&&!btn.dataset.hold)btn.disabled=false}
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-a]');if(b){e.preventDefault();withBusy(b,()=>run(b.dataset.a,b))}});
document.addEventListener('click',e=>{
 if(e.target.closest('#auth[data-mode=phone] .primary')&&!agreed())e.preventDefault()
},true);
document.addEventListener('submit',e=>{e.preventDefault();withBusy(e.target,()=>submit(e.target))});
document.addEventListener('input',e=>{
 if(e.target.id==='qDocs')packetRows();
 if(e.target.id==='find'){search=e.target.value;renderList()}
 if(e.target.closest('#edit')){dirty=true;$('#saved').textContent='尚未保存'}
});
document.addEventListener('change',e=>{
 let el=e.target;
 if(el.closest('.consent-group')){
   el.removeAttribute('aria-invalid');el.closest('.consent-line').classList.remove('missing');$('#consentProblem').hidden=true
 }
 if(el.id==='pages')readSource(el.dataset.id,Number(el.value)).catch(error);
 if(el.id==='topic'){topic=el.value;renderList()}
 if(el.id==='upload'&&!busy)upload(el).catch(error);
 if(el.name==='category'){let c=el.value==='credit';$('#invest').hidden=!c;$('#invest input').required=c;$('#action [name=why]').value=c?'投前尽调时当面核对申报人本人的信用报告。':'核对申报人本人教育经历与所述资质是否一致。'}
});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
async function showcase(){
 page='public';p=null;tab='';turns=[];sources=[];dirty=false;view++;$('#assistant')?.remove();
 const r=await api('portfolio/list');window.showPortfolio({items:r.items,signed:!!u,login:()=>u?home().catch(error):login(),register:()=>login(),staffAccess:()=>login('staff'),help:()=>helper().catch(error)})
}
async function contest(){
 if(!staff()||!conf.local)return;
 if(!packet){say('正在核验本机比赛原包…');packet=await api('packet')}
 page='packet';tab='';p=null;files=[];turns=[];shell();view++;
 sources=packet.docs.map((d,i)=>({id:'c'+i,name:d.file,pages:d.text.split(/\n(?=第[0-9]+页)/).map((text,j)=>({page:j+1,text}))}));
 main.innerHTML=`<div class="wrap"><div class="row title"><h1>比赛资料</h1><a href="/contest/" target="_blank" rel="noopener">进入双轨盲评与五阶段跟进 ↗</a></div><p>赛事模拟 · 已按原包校验，和实际申报分开保存。</p><section class="paper"><h2>${packet.cases.length} 个新申报项目</h2><p>联合报送的三家主体已分开建档。另有 ${packet.board.length} 个在库项目、${packet.resources} 个工位、${packet.trials} 组评分测试。</p>
 ${packet.cases.map(c=>`<details class="fold"><summary>${h(c.id)}　${h(c.title)}</summary><p>${h(c.subject)} · ${h(c.track)} 轨建议 · ${c.trl?'自报 TRL '+h(c.trl):'成熟度待核'}</p><p>团队　${h(c.team)}</p><h3>交叉核对</h3>${c.facts.map(f=>`<p>${h(f.title)} · ${h(f.detail)} ${button('source',h(f.loc||'查依据'),'link','data-id="c'+f.doc+'"')}</p>`).join('')}${button('caseDocs','只看相关材料 · '+c.docs.length+' 份','', 'data-id="'+c.id+'"')}</details>`).join('')}</section>
 <section class="paper" id="packetList"><div class="row"><h2>原始资料 <span id="number"></span></h2>${button('caseDocs','全部文件','link')}</div><label>搜索名称或原文<input id="qDocs" type="search" placeholder="例如，评分规则、工位、专利"></label><div id="docs"></div></section></div>`;packetRows()
}
let filterDocs=null;
function packetRows(c){
 if(c!==undefined)filterDocs=c;
 let query=$('#qDocs').value.toLowerCase().trim(),rows=[];
 packet.docs.forEach((d,i)=>{if(filterDocs&&!filterDocs.docs.includes(i)||query&&!(d.path+' '+d.text).toLowerCase().includes(query))return;
 rows.push(`<div class="file"><div><b>${h(d.file)}</b></div><div>${button('source','检索文本','link','data-id="c'+i+'"')}<a target="_blank" rel="noopener" href="/contest/proof/${i}">PDF · ${d.count} 页</a><a href="/contest/asset/${i}" download>原件</a></div></div>`)});
 $('#number').textContent=(filterDocs?filterDocs.id+' · ':'')+rows.length+' 份';$('#docs').innerHTML=rows.join('')||'<p>未找到匹配文件。</p>'
}
window.addEventListener('focus',()=>{if(u&&!busy&&!invalidated&&!publicTrial)api('auth/me').catch(()=>{})});
async function begin(){
 conf=await api('auth/me');u=conf.user;
 if(u)return location.hash==='#portfolio'?showcase():home();
 if(setup)return login('setup');
 if(location.hash==='#login-en'||location.hash==='#register-en'){
  if(!I18n.en())I18n.toggle();history.replaceState(null,'','/'+location.hash.replace('-en',''))
 }
 if(['#login','#register','#staff','#experience','#phone'].includes(location.hash)){let mode=location.hash.slice(1);history.replaceState(null,'','/');return login(mode==='experience'&&!conf.experience?'phone':mode)}
 return showcase()
}
setInterval(async()=>{
 if(!u||document.hidden||busy||invalidated||dialog.open||page==='public')return;
 let n=view;
 try{
 let r=await api('projects/list');if(view!==n||busy)return;
 let list=r.projects;
 if(page==='detail'&&p&&!list.find(a=>a.id===p.id)){
 dialog.close();dirty=false;await home();say('已无此项目的访问权限');return}
 if(page==='home'&&!dialog.open&&changeKey!==marker(list)){all=list;experts=r.experts||[];changeKey=marker(list);renderList();say('收到项目更新')}
 if(page==='detail'&&p&&list.some(x=>x.id===p.id&&x.version!==p.version)&&!$('#new')){
 $('.crumb')?.insertAdjacentHTML('beforeend','<button id="new" data-a="refreshDetail">有新记录 · 查看</button>')
 }
 }catch{}
},publicTrial?20000:5000);
begin().catch(ex=>{main.innerHTML='<p class="notice">'+h(ex.message)+'</p>'+button('retry','重新连接');$('[data-a=retry]').onclick=()=>location.reload()})
