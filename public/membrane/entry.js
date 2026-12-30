/* Public, read-only origin. Private credentials are only entered at the center. */
(()=>{
'use strict';
const dialog=document.querySelector('dialog');
function lang(){return document.documentElement.lang==='en'||localStorage.getItem('membrane.portfolio.language')==='en'}
function show(title,body){
 dialog.innerHTML='<form method="dialog"><button aria-label="Close">×</button></form><h2>'+title+'</h2>'+body;
 if(!dialog.open)dialog.showModal();
}
function access(intent){
 const en=lang();
 const title=en?'Project access':'进入项目空间';
 const text=en?'Project materials stay on the center’s own server. Remote submissions are not yet open. On the center computer, start the service and continue below.':'项目资料保存在中心电脑，远程申报尚未开放。如果你就在中心电脑上，请先运行「启动中心」，再进入项目空间。';
 show(title,'<p>'+text+'</p><a rel="noreferrer" href="http://127.0.0.1:18579/#'+intent+'">'+(en?'Open on the center computer':'仅在中心电脑打开')+' ↗</a>');
}
function help(){
 const en=lang();
 show(en?'Project guide':'申报助手',
 (en?[['What can I submit?','Early-stage projects can apply before incorporation. Start with a project summary and the names and roles of team members.'],['Which documents can I use?','The center can process PDF files, images and Office files. Confirm the extracted information before submitting.'],['Who can read a project?','Only approved public profiles appear here. The applicant can track five review stages in the private portal.']]:[['公司还没成立，可以申请吗？','可以。先准备项目简介、团队成员和分工，公司信息可后补。'],['需要手动填写吗？','在项目空间上传 PDF、图片或 Office 文件后，助手会从原件起草。请先核对人名和技术指标。'],['项目资料会在这里公开吗？','只有另行申请、经中心批准的简介和获准展示的成员可以公开。进度、补件和原件保留在项目空间。']]).map(([q,a])=>'<details><summary>'+q+'</summary><p>'+a+'</p></details>').join(''));
}
showPortfolio({items:[],login:()=>access('login'),register:()=>access('register'),help});
})();