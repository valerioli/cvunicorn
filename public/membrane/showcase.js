/* Public editorial index. Input is an approved snapshot, never an application. */
(() => {
  'use strict';
  const examples = [
    [
      '海岛低压净水复合膜', 'Low-pressure water filtration for islands',
      '水处理', 'Water treatment',
      '小型净水装置能否在低压下持续供水？团队把两批复合膜装入试验机组，观察加压后的水通量。',
      'Can a compact filtration unit keep water flowing at low pressure? The team tested two membrane batches under repeated pressure cycles.',
      '在 0.4 MPa 的目标压力下，团队记录了两批试样的水通量。第三次加压后，通量跌破下限。下次试验将先拆检密封件，再用现场盐水复测，区分装配和材料的影响。',
      'The team is working toward an operating pressure of 0.4 MPa. Flux fell below the required minimum after the third cycle. Inspecting the seals before repeating the test with local salt water will help separate assembly effects from material behavior.',
      ['沈遥','Shen Yao','复合膜制备','Membrane fabrication'],['林岸','Lin An','盐水工况测试','Saline water testing']
    ],[
      '低温柔性封装薄膜', 'Flexible encapsulation in the cold',
      '电子封装', 'Electronics',
      '一层 48 微米的封装膜，在低温弯折后还能挡住水汽吗？团队用高低温循环试验追踪薄膜的阻隔性能。',
      'Can a 48-micron film still block moisture after bending in the cold? The team is measuring barrier performance through temperature cycles.',
      '第一轮的三个取样点来自同一卷膜，只能描述卷内差异。团队计划在不同批次重复 72 小时循环试验，并把弯折前后的透湿表现放在一起比较。',
      'The first three samples came from a single roll, so they describe variation within that roll. The next test will repeat the 72-hour cycle on independent batches and compare moisture transmission before and after bending.',
      ['方宁','Fang Ning','封装结构设计','Encapsulation design'],['苏澄','Su Cheng','环境可靠性','Environmental testing']
    ],[
      '水性阻燃绝缘涂层', 'Waterborne insulation for power modules',
      '新能源', 'Energy',
      '面向动力模组，团队正在寻找兼顾阻燃和绝缘的涂层工艺，并检查连续涂布时膜厚能否保持稳定。',
      'The team is developing a coating for power modules that must provide both flame resistance and electrical insulation during continuous production.',
      '首批涂层实测厚度为 0.18 毫米，性能尚未达到目标。第二批复测将单独记录每个取样点的厚度和测试结果，再决定是否进入 24 小时连续中试。',
      'The first coating measured 0.18 millimetres thick and fell short of its performance target. The second batch will pair each thickness reading with a test result before the team decides whether to run a 24-hour pilot.',
      ['叶可','Ye Ke','涂层配方','Coating formulation'],['陈启','Chen Qi','电气性能测试','Electrical testing']
    ],[
      '微孔透声防水膜', 'A waterproof acoustic membrane',
      '声学器件', 'Acoustics',
      '耳机的透声窗口既要传递声音，也要阻隔水分。团队正在比较不同批次微孔膜的厚度和耐水压表现。',
      'An earphone vent must transmit sound while keeping water out. The team is comparing membrane thickness and water resistance across batches.',
      '一次水压测试读数为 12 kPa。由于两批试样的厚度差异超出范围，团队将按同一厚度区间重新分组，再比较透声和防水性能。',
      'One water-resistance test returned 12 kPa. The thickness gap between batches exceeded the target range, so samples will be regrouped by thickness before comparing sound transmission and water resistance.',
      ['何汀','He Ting','微孔成膜','Porous film processing'],['张祺','Zhang Qi','声学验证','Acoustic validation']
    ],[
      '低压生物基包装阻隔膜', 'A bio-based barrier for chilled food',
      '生鲜包装', 'Food packaging',
      '一张生物基包装膜经过低温运输后，封口是否仍然牢固？团队沿卷材的不同位置取样，寻找热封强度波动的原因。',
      'Will a bio-based seal hold through cold transport? Samples taken along each roll help the team trace variation in heat-seal strength.',
      '首轮热封强度未达到目标。团队将按三批样品的取样位置逐一核对温度和压力记录，让下一轮中试能区分材料差异和设备偏差。',
      'Initial heat-seal strength fell below target. The team will compare temperature and pressure records at each sampling point across three batches to distinguish material variation from equipment drift.',
      ['吴禾','Wu He','材料制备','Material preparation'],['施方','Shi Fang','包装应用','Packaging trials']
    ],[
      '回收溶剂气体渗透膜', 'Recovering solvents from coating lines',
      '气体分离', 'Gas separation',
      '涂布尾气里的溶剂浓度很低。团队通过连续运行试验，观察分离膜在低压下回收溶剂的效率如何变化。',
      'Coating lines release dilute solvent vapours. The team is tracking how membrane recovery efficiency changes with time at low pressure.',
      '首个批次连续运行了 110 小时。下一轮将核对运行前后的分离效率和能耗。提高压力之前，团队还需完成独立安全评审。',
      'The first batch ran for 110 hours. The next trial will compare separation efficiency and energy use at the start and end of each run. Higher-pressure work requires an independent safety review.',
      ['陆舟','Lu Zhou','分离膜设计','Separation design'],['徐沅','Xu Yuan','工艺与安全','Process safety']
    ]
  ].map(([title,titleEn,field,fieldEn,summary,summaryEn,body,bodyEn,...people])=>({
    title,titleEn,field,fieldEn,summary,summaryEn,body,bodyEn,
    team:people.map(([name,nameEn,role,roleEn])=>({name,nameEn,role,roleEn}))
  }));

  const html = value => String(value ?? '').replace(/[&<>"']/g,c=>({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[c]);
  const icons = {
    grid:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
    list:'<path d="M3 5h2m3 0h13M3 12h2m3 0h13M3 19h2m3 0h13"/>',
    arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
    back:'<path d="M21 12H4m7-7-7 7 7 7"/>',
    search:'<circle cx="10" cy="10" r="6.6"/><path d="m15 15 6 6"/>',
    book:'<path d="M3 4.8C6 4.3 9 4.5 12 6c3-1.5 6-1.7 9-1.2V19c-3-.5-6-.3-9 1.2C9 18.7 6 18.5 3 19zM12 6v14"/>',
    help:'<path d="M20.5 11.4c0 4.4-3.8 8-8.6 8-1.2 0-2.4-.2-3.4-.6l-5 1.6 1.6-4.5a7.3 7.3 0 0 1-1.8-4.6c0-4.3 3.9-7.8 8.6-7.8s8.6 3.5 8.6 7.9Z"/><path d="M8.1 10H16m-8 4h4.4"/>',
    user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
  };
  const svg = icon => '<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[icon]+'</svg>';
  // Small line studies of layered films. They do not encode measurement data.
  function print(index) {
    const k=index%6;
    const lines=Array.from({length:35},(_,i)=>{
      const f=i/34, y=5+f*68, bend=(1-f)*20;
      const d=[
        'M-6 '+(y+11)+'C38 '+(y+28)+' 63 '+(y-55+f*70)+' 128 '+(y-15),
        'M-4 '+(y-17)+'Q43 '+(100-y*.65)+' 68 '+(48-y*.22)+'T130 '+(y+9),
        'M-5 '+(y-12)+'L30 '+(y-2)+' Q50 '+(y+11)+' 65 '+(y+7)+'L128 '+(y-25),
        'M-2 '+y+'C20 '+(y-27)+' 32 '+(y+3)+' 54 '+(39-bend)+' S87 '+(y+32)+' 132 '+(y-8),
        'M'+(i*4-12)+' 84Q'+(136-i*3)+' 40 '+(i*4-3)+' -6',
        'M-3 '+y+'Q45 '+(y-40)+' 60 '+(y+3)+'T125 '+(80-y)
      ][k];
      return '<path d="'+d+'"/>';
    });
    return '<svg class="pf-print pf-tone-'+k+'" viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="120" height="80" opacity=".075" fill="currentColor"/><g stroke="currentColor" stroke-width=".72" fill="none">'+lines.join('')+'</g></svg>';
  }

  let cleanup;
  window.showPortfolio = function({items=[], login, register, help,staffAccess,signed=false}={}) {
    cleanup?.abort();
    const controller = cleanup = new AbortController();
    const main = document.querySelector('main');
    const header = document.querySelector('header');
    const samples = !Array.isArray(items) || !items.length;
    const all = samples ? examples : items;
    let en = false, selected = null, query = '', scroll = 0;
    try { en = localStorage.getItem('membrane.portfolio.language') === 'en'; } catch {}
    const t = (zh,english) => en ? english : zh;
    const field = (obj,key) => String((en && obj?.[key+'En']) || obj?.[key] || '');
    const get = (obj,key) => html(field(obj,key));
    const team = obj => Array.isArray(obj?.team) ? obj.team : [];
    let tag='',compact=false;
    const tKey=item=>item.field||item.fieldEn||'膜材料';
    function art(i){
      return samples?'<span aria-hidden="true" class="plate shot'+i+'"></span>':print(i);
    }
    function filters(){
      const keys=[...new Set(all.map(tKey))];
      return [''].concat(keys).map((key,i)=>{
        const label=key?get(all.find(x=>tKey(x)===key),'field'):t('全部','All');
        return '<button type="button" aria-pressed="'+(key===tag)+'" data-pf="filter" data-tag="'+html(key)+'">'+label+'</button>'
      }).join('');
    }
    const matches=()=>{
      const needle=query.trim().normalize('NFKC').toLowerCase();
      return all.map((item,i)=>({item,i})).filter(({item})=>(!tag||tKey(item)===tag)&&(!needle||
        [item.title,item.titleEn,item.field,item.fieldEn,item.summary,item.summaryEn,
         ...team(item).flatMap(p=>[p.name,p.nameEn,p.role,p.roleEn])].join(' ').normalize('NFKC').toLowerCase().includes(needle)));
    };
    const switcher=()=>'<div class="pf-view">'+['grid','list'].map((kind,i)=>'<button data-pf="'+kind+'" aria-label="'+(i?t('列表','List'):t('画廊','Gallery'))+'" aria-pressed="'+(compact===!!i)+'">'+svg(kind)+'</button>').join('')+'</div>';
    function rows(){
      const found=matches(),box=main.querySelector('.pf-rows');
      box.classList.toggle('compact',compact);
      box.innerHTML=found.length?found.map(({item,i})=>{
        const members=team(item);
        const byline=members.slice(0,3).map(q=>get(q,'name')).join(t('、',', '));
        return '<li><button data-pf="open" data-i="'+i+'" class="pf-row"><span class="pf-visual">'+art(i)+'</span>'+
         '<span class="pf-text"><span class="pf-type">'+get(item,'field')+'</span><span class="pf-cardTitle"><strong>'+get(item,'title')+'</strong>'+svg('arrow')+'</span>'+
         '<span class="pf-deck">'+get(item,'summary')+'</span>'+
         (byline?'<span class="pf-byline">'+svg('user')+byline+(members.length>3?t(' 等',' et al.'):'')+'</span>':'')+'</span></button></li>'
      }).join(''):'<li class="pf-empty">'+t('没有找到相关项目。','No matching projects.')+'<button data-pf="clear">'+t('查看全部','Show all')+'</button></li>';
      main.querySelector('.pf-count').textContent=String(found.length).padStart(2,'0')
      main.querySelectorAll('[data-pf=filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tag===tag)));
      main.querySelector('[data-pf=grid]').setAttribute('aria-pressed',String(!compact))
      main.querySelector('[data-pf=list]').setAttribute('aria-pressed',String(compact))
    }
    function index(){
      return '<section class="pf-intro"><div><h1 id="pf-title" tabindex="-1">'+t('验证项目','Projects')+'<sup class="pf-count" role="status"></sup></h1>'+
      '<p>'+t('从实验室样品到中试，了解每个团队正在验证的问题。','Explore what teams are testing, from lab samples to pilot trials.')+'</p></div>'+
      (samples?'<span class="pf-sample">'+t('模拟项目 · AI 示意图','Sample projects · AI imagery')+'</span>':'')+'</section>'+
      '<section class="pf-index" aria-labelledby="pf-title"><div class="pf-tools"><div class="pf-tabs">'+filters()+'</div>'+
      '<div class="pf-utilities"><label class="pf-find">'+svg('search')+'<input type="search" maxlength="120" placeholder="'+t('搜索项目或团队','Find projects or teams')+
      '" aria-label="'+t('搜索项目或团队','Find projects or teams')+'" value="'+html(query)+'"></label>'+switcher()+'</div></div>'+
      '<ul class="pf-rows"></ul></section>'
    }
    function article(i){
      const obj=all[i],members=team(obj),found=matches(),pos=found.findIndex(x=>x.i===i),next=found[(pos+1)%found.length];
      return '<article><button class="pf-back" data-pf="index">'+svg('back')+t('项目集','Projects')+'</button>'+
      '<div class="pf-article"><div class="pf-aside"><div class="pf-visual">'+art(i)+'</div>'+
      (samples?'<small>'+t('模拟项目 · AI 材料示意图','Sample project · AI material study')+'</small>':'')+'</div>'+
      '<div class="pf-reading"><span class="pf-type">'+get(obj,'field')+'</span><h1 tabindex="-1">'+get(obj,'title')+'</h1>'+
      '<p>'+get(obj,'summary')+'</p><section class="pf-team"><h2>'+t('项目团队','Project team')+'</h2>'+
      (members.length?'<dl>'+members.map(p=>'<div><dt>'+get(p,'name')+'</dt><dd>'+get(p,'role')+'</dd></div>').join('')+'</dl>':'<p>'+t('团队未公开成员信息。','The team has not published its member list.')+'</p>')+'</section>'+
      (samples?'<h2>'+t('验证记录','Trial notes')+'</h2><p>'+get(obj,'body')+'</p>':'')+'</div></div>'+
      '<div class="pf-related"><button data-pf="index">'+svg('back')+t('返回选集','Back to projects')+'</button>'+
      (next&&next.i!==i?'<button data-pf="open" data-i="'+next.i+'"><span>'+t('下一篇','Next project')+'</span>'+get(next.item,'title')+svg('arrow')+'</button>':'')+'</div></article>'
    }
    function render(){
      document.body.className='showcase';
      document.documentElement.lang=en?'en':'zh-CN';
      document.title=(selected===null?t('先进膜材概念验证','Advanced membrane validation'):field(all[selected],'title'))+' · '+t('膜研','MEMBRANE');
      header.innerHTML='<nav class="pf-nav"><button class="pf-brand" data-pf="home" aria-label="'+t('膜研首页','Membrane home')+'">'+
        '<img width="33" height="33" alt="" src="/mark.svg"><span>'+t('膜研','Membrane')+'</span><em>'+t('先进膜材概念验证','Advanced materials validation')+'</em></button>'+
        '<div><button data-pf="help" aria-label="'+t('申报助手','Ask us')+'">'+svg('help')+'<span>'+t('申报助手','Ask us')+'</span></button><button data-pf="language" aria-label="'+t('Switch to English','切换至中文')+'">'+t('EN','中文')+'</button>'+
        '<button data-pf="login" class="pf-signup">'+(signed?t('返回工作台','My workspace'):t('项目方手机登录','Mobile sign-in'))+svg('arrow')+'</button></div></nav>';
      main.innerHTML='<div class="pf-sheet">'+(selected===null?index():article(selected))+
        '<footer><span>'+t('膜研项目 · 先进膜材概念验证','Membrane · Advanced materials validation')+'</span>'+
        (signed?'':'<button data-pf="staff">'+t('中心人员与专家 · 已有账户登录','Staff & reviewers · Sign in')+'</button>')+'</footer></div>';
      if(selected===null)rows()
    }
    function focus(selector, preventScroll=true) {
      document.querySelector(selector)?.focus({preventScroll});
    }
    function home() {
      selected=null;
      query='';tag='';
      render();
      window.scrollTo(0,0);
      focus('.pf-sheet h1');
    }
    function back() {
      if(selected===null){
        main.querySelector('.pf-tools')?.scrollIntoView({block:'start'});
        focus('#pf-title'); return;
      }
      const last=selected;
      selected=null;
      render();
      window.scrollTo(0,scroll);
      const target=main.querySelector('[data-i="'+last+'"]');
      if(target) target.focus({preventScroll:true});
      else focus('#pf-title');
    }
    function click(event){
      const button=event.target.closest('button[data-pf]');
      if(!button || !document.body.classList.contains('showcase'))return;
      switch(button.dataset.pf){
        case 'index': return back();
        case 'home': return home();
        case 'filter':tag=button.dataset.tag;rows();return;
        case 'list':case 'grid':compact=button.dataset.pf==='list';rows();return;
        case 'staff':return staffAccess?.();
        case 'login': return login?.();
        case 'register': return register?.();
        case 'help': return help?.();
        case 'language':
          en=!en;
          try {localStorage.setItem('membrane.portfolio.language',en?'en':'zh')}catch{}
          render();
          return focus('header [data-pf="language"]');
        case 'clear':
          query='';tag='';
          main.querySelector('.pf-find input').value='';
          rows();
          return focus('.pf-find input');
        case 'open':{
          const i=Number(button.dataset.i);
          if(!Number.isInteger(i)||!all[i])return;
          if(selected===null)scroll=window.scrollY;
          selected=i;
          render();
          window.scrollTo(0,0);
          return focus('.pf-sheet h1');
        }
      }
    }
    for(const node of [main,header])node.addEventListener('click',click,{signal:controller.signal});
    main.addEventListener('input',e=>{
      if(e.target.matches('.pf-find input')){query=e.target.value;rows();}
    },{signal:controller.signal});
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape' && selected!==null && document.body.classList.contains('showcase')
         && !document.querySelector('dialog[open], [aria-modal=true]'))back();
    },{signal:controller.signal});
    render();
  };
})();
