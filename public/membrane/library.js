/* Local extraction and citation search. No remote APIs or global document store. */
(() => {
  'use strict';
  const root = new URL('.', document.currentScript?.src || location.href).href;
  const limits = {bytes:25 * 1024 ** 2, pages:160, pageChars:24000, chars:240000};
  const format = name => (name.match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase();
  function check(condition, message) { if (!condition) throw new Error(message); }
  const clean = text => text.replace(/\u0000/g, '').replace(/([一-龥]) +(?=[一-龥])/g, '$1').trim();
  const decode = data => {
    if (data[0] === 255 && data[1] === 254) return new TextDecoder('utf-16le').decode(data);
    if (data[0] === 254 && data[1] === 255) return new TextDecoder('utf-16be').decode(data);
    try {return new TextDecoder('utf-8', {fatal:true}).decode(data);}
    catch {return new TextDecoder('gb18030').decode(data);}
  };

  // Bound work before uncompressing. Each readable entry has its own enforced streaming cap.
  async function archive(data, maxItems, maxBytes) {
    const zip = await JSZip.loadAsync(data);
    const items = Object.values(zip.files).filter(x=>!x.dir);
    const bytes = items.reduce((sum,x)=>sum + Number(x._data?.uncompressedSize || 0),0);
    check(items.length<=maxItems && bytes<=maxBytes, '压缩内容过多，请拆分文件。');
    return zip;
  }
  async function bytes(entry, budget) {
    check(entry, '文档部件缺失。');
    return new Promise((resolve,reject)=>{
      const chunks=[];
      let n=0;
      const stream = entry.internalStream('uint8array');
      stream.on('data',part=>{
        budget.left -= part.length;
        if (budget.left<0) {
          stream.pause();
          reject(Error('文档展开后超过读取上限，请拆分。'));
          return;
        }
        chunks.push(part);
        n += part.length;
      }).on('error',reject).on('end',()=>{
        const result = new Uint8Array(n);
        let offset=0;
        for(const part of chunks){result.set(part,offset);offset+=part.length;}
        resolve(result);
      }).resume();
    });
  }
  const nodes=(el,tag)=>Array.from(el.getElementsByTagNameNS('*',tag));
  const value=(el,tag)=>nodes(el,tag).map(x=>x.textContent).join('');
  const relId = x => x.getAttribute('r:id') || x.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
  function dateReader(book,styles) {
    if(!styles) return (_,v)=>v;
    const formats = new Map(nodes(styles,'numFmt').map(t=>[+t.getAttribute('numFmtId'),t.getAttribute('formatCode')||'']));
    const dateStyles=Array.from(nodes(styles,'cellXfs')[0]?.children||[]).map(t=>{
      const id=+t.getAttribute('numFmtId'), pattern=(formats.get(id)||'').replace(/"[^"]*"|\\.|\[[^\]]*\]/g,'');
      return [14,15,16,17,22,27,28,29,30,31,34,35,36,50,51,52,53,54,55,56,57,58].includes(id)||(/[yd]/i.test(pattern)&&/[md]/i.test(pattern));
    });
    const modern=/^(1|true)$/i.test(nodes(book,'workbookPr')[0]?.getAttribute('date1904')||'');
    return (cell,v)=>{
      const n=Number(v);
      if(!dateStyles[+cell.getAttribute('s')] || !v || !['','n'].includes(cell.getAttribute('t')||'') ||
         !Number.isFinite(n) || n<0 || n>2958465 || (!modern && Math.floor(n)===60))return v;
      const stamp=new Date((modern?Date.UTC(1904,0,1):Date.UTC(1899,11,31))+Math.round((n-(!modern&&n>60?1:0))*86400)*1000).toISOString();
      return stamp.slice(0,10)+(stamp.slice(11,19)==='00:00:00'?'':' '+stamp.slice(11,19));
    };
  }
  async function office(ext, data, ctx) {
    const zip=await archive(data,2500,48*1024**2);
    async function xml(path) {
      const source=decode(await bytes(zip.file(path),ctx.budget));
      check(!/<!DOCTYPE|<!ENTITY/i.test(source),'不读取含外部实体的文档。');
      const doc=new DOMParser().parseFromString(source.trim(),'application/xml');
      check(!doc.querySelector('parsererror'),'文档内部结构损坏。');
      return doc;
    }
    async function paths(base,file,items,fallback) {
      const rels=await xml(base+'/_rels/'+file+'.rels');
      const map=new Map(nodes(rels,'Relationship').filter(x=>x.getAttribute('TargetMode')!=='External')
        .map(x=>[x.getAttribute('Id'),x.getAttribute('Target')]));
      return items.map((item,i)=>{
        const dest=map.get(relId(item))||fallback(i+1);
        return dest.startsWith('/') ? dest.slice(1) : base+'/'+dest;
      });
    }
    if (ext==='docx') {
      const doc=await xml('word/document.xml');
      const paragraphs=nodes(doc,'p').map(p=>value(p,'t').trim());
      ctx.flow(paragraphs,'段');
    } else if (ext==='pptx') {
      let slides;
      if(zip.file('ppt/presentation.xml')) {
        const list=nodes(await xml('ppt/presentation.xml'),'sldId');
        slides=await paths('ppt','presentation.xml',list,n=>'slides/slide'+n+'.xml');
      } else {
        slides=Object.keys(zip.files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/i.test(n))
          .sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
      }
      check(slides.length<=limits.pages,'幻灯片过多，请拆分。');
      for(const path of slides) {
        const slide=await xml(path);
        const paragraphs=nodes(slide,'p').map(p=>value(p,'t')).filter(Boolean);
        ctx.push(paragraphs.join('\n')||value(slide,'t'),'幻灯片');
      }
    } else {
      const strings=zip.file('xl/sharedStrings.xml')?nodes(await xml('xl/sharedStrings.xml'),'si').map(x=>value(x,'t')):[];
      const book=await xml('xl/workbook.xml');
      const fmt=dateReader(book,zip.file('xl/styles.xml')?await xml('xl/styles.xml'):null);
      const sheets=nodes(book,'sheet');
      const files=await paths('xl','workbook.xml',sheets,n=>'worksheets/sheet'+n+'.xml');
      for (const [i,path] of files.entries()) {
        const sheet=await xml(path), name=sheets[i].getAttribute('name');
        const rows=[];
        let count=0;
        for(const row of nodes(sheet,'row')){
          const line=nodes(row,'c').map(c=>{
            const v=fmt(c,value(c,'v')), f=value(c,'f');
            const content=c.getAttribute('t')==='s'?(strings[+v]||''):v||value(c,'t');
            if(!content&&!f)return '';
            return c.getAttribute('r')+' '+content+(f?' [='+f+']':'');
          }).filter(Boolean).join(' | ');
          if(!line)continue;
          count+=line.length;
          check(count<=limits.chars,'工作表过长，请拆分。');
          rows.push(line);
        }
        ctx.flow(rows,'行',name);
      }
    }
    if(Object.keys(zip.files).some(x=>/^(word|ppt|xl)\/media\//i.test(x)))
      ctx.warn('Office 内嵌图片未做识别，图表及印章请对照原件。');
  }

  async function timed(promise, ms) {
    let timer;
    try {
      return await Promise.race([promise,new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(Error('文字识别超时，请拆页重试。')),ms);
      })]);
    } finally {clearTimeout(timer);}
  }
  async function scan(ctx,page,raw) {
    if(!ctx.worker){
      check(window.Tesseract,'本机识别组件尚未加载。');
      const promise=Tesseract.createWorker(['chi_sim','eng'],1,{
        workerPath:root+'worker.min.js',workerBlobURL:false,langPath:root.slice(0,-1),
        corePath:root+'tesseract-core-lstm.wasm.js',errorHandler:()=>{},
        logger:e=>{if(e.status==='recognizing text')ctx.progress('本机文字识别 '+Math.round(e.progress*100)+'%');}
      });
      try {ctx.worker=await timed(promise,45000);}
      catch (e){promise.then(w=>w.terminate()).catch(()=>{});throw e;}
    }
    const canvas=document.createElement('canvas'),gc=canvas.getContext('2d');
    try {
      if(page) {
        const v=page.getViewport({scale:1});
        const vp=page.getViewport({scale:Math.min(3,2250/Math.max(v.width,v.height))});
        canvas.width=Math.ceil(vp.width); canvas.height=Math.ceil(vp.height);
        await page.render({canvasContext:gc,viewport:vp}).promise;
      } else {
        const im=await createImageBitmap(new Blob([raw]));
        try {
          check(im.width*im.height<=60000000,'图片分辨率过大，请缩小后再提交。');
          const scale=Math.min(2,2300/Math.max(im.width,im.height));
          canvas.width=im.width*scale; canvas.height=im.height*scale;
          gc.fillStyle='white'; gc.fillRect(0,0,canvas.width,canvas.height); gc.drawImage(im,0,0,canvas.width,canvas.height);
        } finally {im.close();}
      }
      const {data}=await timed(ctx.worker.recognize(canvas),60000);
      const text=clean(data.text);
      return {text,status:!text?'未识别到内容':(data.confidence<46?'OCR 置信度低，待核对':'OCR 待核对')};
    } finally {canvas.width=canvas.height=1;}
  }
  async function pdf(data,ctx) {
    const lib=await import(root+'pdf.min.mjs');
    lib.GlobalWorkerOptions.workerSrc=root+'pdf.worker.min.mjs';
    const loader=lib.getDocument({data,isEvalSupported:false,useSystemFonts:true,maxImageSize:32000000,enableXfa:false});
    try {
      const doc=await loader.promise;
      check(doc.numPages<=limits.pages,'PDF 超过 160 页，请拆分。');
      for(let i=1;i<=doc.numPages;i++){
        ctx.progress('正在读取第 '+i+' 页',i-1,doc.numPages);
        let text='',status='文字层',page;
        try {
          page=await doc.getPage(i);
          const items=(await page.getTextContent()).items;
          text=clean(items.map(t=>(t.str||'')+(t.hasEOL?'\n':' ')).join(''));
          if(text.length<1600 || text.includes('\uFFFD')) {
            const ops=await page.getOperatorList();
            const photos=ops.fnArray.some((v,index)=>{
              if(![lib.OPS.paintImageXObject,lib.OPS.paintInlineImageXObject,lib.OPS.paintImageXObjectRepeat].includes(v))return false;
              const args=ops.argsArray[index];
              // Avoid re-running OCR on every text slide with a small corner logo.
              const pixels=v===lib.OPS.paintInlineImageXObject ? args[0]?.width*args[0]?.height : args[1]*args[2];
              return text.length<125||!Number.isFinite(pixels)||pixels>=160000;
            });
            if(photos||text.includes('\uFFFD')||(!text&&ops.fnArray.length>2)) {
              const result=await scan(ctx,page,null);
              if(!text||text.includes('\uFFFD')) {text=result.text||text; status=result.status;}
              else {
                const lines=result.text.split('\n').filter(s=>s.trim()&&!text.includes(s.trim()));
                text+='\n'+lines.join('\n');
                status=lines.length?'混排 OCR 待核对':'请核对图片';
              }
            }
          }
        } catch(e) {status='读取不完整，请核对原件';}
        finally {page?.cleanup();}
        ctx.push(text,status);
        ctx.progress('已处理第 '+i+' 页',i,doc.numPages);
      }
    } catch(e) {
      if(e.name==='PasswordException') throw Error('文件受密码保护，请改用有权提交的可读副本。');
      if(e.name==='InvalidPDFException') throw Error('PDF 结构损坏，请检查文件。');
      throw e;
    } finally {await loader.destroy();}
  }
  async function parseFile(name,data,ctx) {
    check(data.length>0 && data.length<=limits.bytes,'单个文件应在 25 MiB 以内且不能为空。');
    const ext=format(name);
    if(ext==='pdf')return pdf(data,ctx);
    if(/^(docx|pptx|xlsx)$/.test(ext))return office(ext,data,ctx);
    if(/^(png|jpe?g|webp|bmp)$/.test(ext)) {
      const result=await scan(ctx,null,data);
      ctx.push(result.text,result.status);
      return;
    }
    if(/^(txt|csv|md|tsv|json|html?|xml)$/.test(ext)) {
      check(data.length<=limits.chars*4,'文本文件过大，请分批提交。');
      let text=decode(data);
      if(/^(html?|xml)$/.test(ext)){
        // Treat markup as untrusted plain text. Never attach it to a document.
        text=text.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'')
          .replace(/<[^>]{0,2000}>/g,' ').replace(/&nbsp;/gi,' ');
      }
      check(!text.includes('\0'),'文本编码或内容无法识别。');
      ctx.flow(text.split(/\r\n?|\n/),'行');
      return;
    }
    throw Error('不支持该文件格式，请先导出 PDF。');
  }
  async function extract(file,onProgress=()=>{}) {
    check(file?.size>0 && file.size<=limits.bytes, '单个文件应在 25 MiB 以内且不能为空。');
    const data=new Uint8Array(await file.arrayBuffer()), pages=[], warnings=new Set();
    let totalChars=0, source='', subpage=0, done=0, total=1;
    const ctx={
      worker:null,
      budget:{left:70*1024**2},
      progress(label,current=done,size=total) {
        done=current;total=size;
        onProgress({done,total,label:source?source+' · '+label:label});
      },
      warn(msg) {warnings.add((source?source+' · ':'')+msg);},
      push(raw,status) {
        let text=raw.trim();
        check(pages.length<limits.pages,'最多处理 160 页，请拆分。');
        const page=pages.length+1;
        if(!text)status='空白或未识别到文字，需人工核对';
        if(/核对|未识别|失败/.test(status))ctx.warn('第 '+page+' 页'+status);
        if(source){
          subpage++;
          if(text) text='〔'+source+' · 第 '+subpage+' 页〕\n'+text;
        }
        check(text.length<=limits.pageChars,'单页超过 24,000 字，请拆分。');
        totalChars+=text.length;
        check(totalChars<=limits.chars,'提取文本超过 240,000 字，请拆分。');
        pages.push({page,text,status});
      },
      flow(rows,unit,sheet='') {
        let block=[],count=0,first=1;
        function flush(last) {
          if(block.length)ctx.push((sheet?'【'+sheet+'】\n':'')+block.join('\n'),(sheet?sheet+' · ':'')+'第 '+first+'–'+last+' '+unit+'（分段）');
          block=[];count=0;
        }
        for (let i=0;i<rows.length;i++){
          const row=rows[i].trim();
          if(!row)continue;
          if(count+row.length>=12500 || block.length>=80)flush(i);
          if(!block.length)first=i+1;
          block.push(row); count+=row.length+1;
        }
        flush(rows.length);
      }
    };
    try{
      ctx.progress('正在准备文档',0,1);
      if(format(file.name)==='zip'){
        const zip=await archive(data,40,42*1024**2);
        const items=Object.values(zip.files).filter(x=>!x.dir);
        const seen=new Set();
        for(const [i,entry] of items.entries()) {
          source=entry.name.slice(0,180); subpage=0;
          ctx.progress('正在读取附件',i,items.length);
          if(format(source)==='zip'){ctx.warn('不读取嵌套压缩包。');continue;}
          const raw=await bytes(entry,ctx.budget);
          const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw))).join('-');
          if(seen.has(fingerprint)){ctx.warn('同一内容已读取。');continue;}
          const before=pages.length, charStart=totalChars;
          try{
            await parseFile(source,raw,ctx);
            if(pages.length===before)ctx.warn('未识别到文字。');
            else seen.add(fingerprint);
          } catch(e) {
            if(ctx.budget.left<0)throw e;
            pages.splice(before);
            totalChars=charStart;
            ctx.warn(e.message.slice(0,150));
          }
        }
        source='';
        ctx.progress('附件处理完成',items.length,items.length);
      } else {
        await parseFile(file.name,data,ctx);
      }
      check(pages.some(p=>p.text),'没有可检索的文字，请检查原件或补交可读副本。');
      ctx.progress('已读取 '+pages.length+' 页',total,total);
      return {pages,warnings:[...warnings]};
    } finally {
      await ctx.worker?.terminate();
    }
  }
  // Each answer is made of verbatim excerpts. Never pool documents across calls or
  // infer that a statement made by the submitting team has been independently verified.
  const titleLabel='项目名称|课题名称|项目名|项目题目|项目全称|项目标题|project name|project title';
  const orgLabel='申报单位名称|申报单位|申报主体|主体名称|单位全称|公司名称|申报机构|申请单位|申请机构|申请企业|承担单位|牵头单位|申请主体|申报企业|企业名称|所属单位|applicant organi[sz]ation|company name';
  const teamLabel='团队分工|项目团队|核心团队|团队成员|团队简介|成员分工|团队构成|课题组成员';
  const field = label=>new RegExp('(?:'+label+')\\s*(?:[：:=]|为)?\\s*(?:\\|\\s*[A-Z]{1,3}\\d+\\s*)?([^\\n|。；]{2,140})','i');
  const boundary=new RegExp('(?:'+[titleLabel,orgLabel,teamLabel,'统一社会信用代码','技术成熟度','TRL\\s*\\d','项目负责人','联系电话','项目简介','项目摘要'].join('|')+')\\s*[：:]?','i');
  const titleRE=field(titleLabel),orgRE=field(orgLabel);
  const teamRE=/团队|负责人|创始人|课题组|总工程师|技术总监|技术骨干|联[系络]人|合伙人|核心成员|主要成员|成员分工|研究员|博士|教授|工程师|技术带头人|项目经理|全职|兼职|担任|负责(?!人)|主研人|牵头人|\b(?:CEO|CTO|COO|CFO|founder|team lead)\b/i;
  const equipRE=/设备|仪器|机时|工位|生产线|产线|中试线|中试条件|台架|反应釜|涂布机|辊压机|流延机|压延机|拉伸机|测试机|吹膜机|实验线|试验线|卷对卷|挤出机|挤压机|造粒机|双螺杆|三层共挤|精密涂布|试验箱|拉膜机|检测仪|烘箱|恒温箱|试验机|显微镜|equipment/i;
  const metricRE=/实测|测得|测试值|检测值|指标|厚度|通量|流量|强度|透光|透过|压差|透湿|压降|孔径|孔隙|脱盐|剥离|雾度|净幅|截留率|纯度|折射|阻隔|阻燃性|耐温|拉伸率|良率|温度|湿度|压力|稳定性|收率|幅宽|车速|机速|寿命|效率|电阻|热导|接触角|污染物|pH值|WVTR|OTR/i;
  const unitRE=/\d\s*(?:%|％|小时|分钟|微米|纳米|毫米|厘米|米|千克|公斤|MPa|kPa|Pa|[μµunm]?m\b|m[²2]|㎡|[°℃]|[kmg]?g\b|[gm]\/|L\/|[mk]W\b|bar\b|rpm\b|ppm\b)/i;
  const riskRE=/风险|隐患|缺口|瑕疵|障碍|疏漏|中断|受阻|未(?:达|完|签|通|测|给|核|提供|满足|落实|承诺|确认|形成|锁定|取得|见|明确|披露|解决|量产)|待(?:核|查|补|复|确|签|测|验|落实|审|完善)|仍需|需(?:要)?(?:核|补|复|拆检|确认)|尚无|缺[乏失]|不足|低于下限|超过上限|不(?:合格|达标|满足|包含|覆盖|足|稳定|能作为|一致|支持|符合)|无法|纠纷|被告|仲裁|诉讼|失信|处罚|逾期|冻结|质押|争议|侵权|负债|违约|失败|超出|超标|超限|超期|异常|限制|约束|禁止|不确定|待定|难点|等待补充|risk\b/i;
  const trlRE=/(?:\bTRL|技术成熟度(?:等级)?(?:\s*TRL)?)[\s:：=-]*(?:为|第|约为|达到|处于)?\s*([1-9](?!\d)(?:\s*[-~—–至]\s*[1-9](?!\d))?)/i;
  const unitNorm=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'').replaceAll('微米','μm').replaceAll('毫米','mm').replaceAll('纳米','nm').replaceAll('千帕','kpa').replaceAll('兆帕','mpa');

  function* excerpts(sources) {
    for(const src of sources||[]) {
      for(const p of src.pages||[]) {
        if(!p?.text)continue;
        const lines=String(p.text).split(/(?<=[。！？；;])|\r?\n/);
        let header='';
        for(let i=0;i<lines.length;i++){
          const raw=lines[i].trim();
          if(!raw || /^〔[^〕]+ · 第 \d+ 页〕$/.test(raw))continue;
          // Keep table headers as search context only. The actual source row is always
          // returned byte-for-byte, with its original cell coordinates where available.
          const cellRow=/^[A-Z]{1,3}\d+\s/.test(raw)&&/\|\s*[A-Z]{1,3}\d+\s/.test(raw);
          const commaRow=!cellRow&&/(?:,.*?,|\t.*?\t)/.test(raw);
          let row=raw, context='', heading=false;
          if(cellRow||commaRow) {
            if(cellRow)row=raw.replace(/(^|\|\s*)[A-Z]{1,3}\d+\s/g,'$1');
            if(!header&&/[一-龥]/.test(row)&&!/\d/.test(row)){
              header=row.slice(0,220);
              heading=true;
            } else context=header;
          } else header='';
          // Word forms and PDFs often put a short label and its value in separate paragraphs.
          const pair=raw.length<24 && /(?:[:：]|项目名称|申报单位|申报主体|团队分工|负责人|技术成熟度|TRL)$/i.test(raw)
            && lines[i+1]?.trim() && !/[:：]/.test(lines[i+1]);
          let line=raw;
          if(pair && p.text.includes(raw+'\n'+lines[i+1].trim()))line+='\n'+lines[i+1].trim();
          for(let j=0;j<line.length;j+=286){
            const quote=line.slice(j,j+330).trim();
            if(quote)yield {
              id:src.id,page:p.page,quote,heading,header:context,header:context,
              searchText:context+' '+(cellRow?row.slice(j,j+330):quote)
            };
            if(j+330>=line.length)break;
          }
        }
      }
    }
  }
  function labeled(text,re) {
    return text.match(re)?.[1].split(boundary)[0].trim().replace(/([一-龥])\s+(?=\d)/g,'$1') || '';
  }
  function fields(ref) {
    const text=clean((ref.searchText || ref.quote).normalize('NFKC')).replace(/[;；。]$/,'');
    const original=clean(ref.quote).replace(/[;；。]$/,'');
    return {
      title:labeled(text,titleRE),
      org:labeled(text,orgRE),
      trl:text.match(trlRE)?.[1]||'',
      team:teamRE.test(text)?original:'',
      metrics:(metricRE.test(text)&&(/\d/.test(text)||riskRE.test(text))) || unitRE.test(text)?original:'',
      equipment:equipRE.test(text)?original:'',
      risks:riskRE.test(text)?original:''
    };
  }
  function profile(sources) {
    const found={title:[],org:[],trl:[],team:[],metrics:[],equipment:[],risks:[]};
    const seen=new Set();
    for(const ref of excerpts(sources)){
      if(ref.heading)continue;
      for(const [key,value] of Object.entries(fields(ref))) {
        if(!value || found[key].length>=30)continue;
        const finger=key+'|'+unitNorm(value);
        if(seen.has(finger))continue;
        seen.add(finger);
        found[key].push({id:ref.id,page:ref.page,quote:ref.quote,value});
      }
    }
    return found;
  }

  // Match narrow intents before broad ones. A missing named field (for instance,
  // a founder's education) cannot be answered by an unrelated team-size statement.
  const topics=[
    [/项目名称|题目|项目名|项目[叫是]|课题名称/,x=>x.title],
    [/申报[单主机构企]|企业名|公司名|哪家|申请[单机企主]|主体|什么公司/,x=>x.org],
    [/成熟度|trl/i,x=>x.trl],
    [/团队|人员|成员|分工|角色|谁|几个人|几人|班子/,x=>x.team],
    [/设备|仪器|工位|机台|装置|装备|硬件|中试条件|机时|需要.*机器|用什么.*试/,x=>x.equipment],
    [/指标|参数|数据|实测|数值|性能|测量|测试结果|试验结果|实验结果|技术结果|数字/,x=>x.metrics],
    [/风险|隐患|问题|疑点|待核|待补|不确定|短板|隐忧|难点|限制|不足|缺口|止损|未达标|缺什么|还缺|不利|需.*核实/,x=>x.risks],
    [/预算|融资|资金|财务|多少钱|经费|成本|金额|营收|估值/,(_,s)=>/预算|融资|资金|财务|经费|成本|金额|营收|估值|万元|元\/|余额|毛利/.test(s)],
    [/知识产权|专利|许可|归属|权属/,(_,s)=>/知识产权|专利|许可|权属|转让|侵权|归属/.test(s)],
    [/市场|客户|商业|订单|送样|收样|签收|采购/,(_,s)=>/市场|客户|商业|订单|送样|收样|签收|采购|合同|下游/.test(s)],
    [/批次|复测|重复性|取样|样本/,(_,s)=>/批次|批独立|批试样|批复测|首批|同卷|批取样|复测|重复性|取样|样本/.test(s)],
    [/多久|时长|多长时间|几个小时|需要几天|耗时/,(_,s)=>/\d\s*(?:小时|分钟|天|周|个月|h\b)/i.test(s)],
    [/中试|放大|工艺|工况|产线/,(_,s)=>/中试|放大|工艺|工况|设备|产线|生产线/.test(s)],
    [/司法|合规|征信|工商|法律|诉讼|被执行|违法|行政处罚/,(_,s)=>/司法|合规|征信|工商|法律|诉讼|被执行|违法|行政处罚|涉诉|监管|失信/.test(s)]
  ];
  const precise=[
    [/学历|学位|学信|毕业|院校|教育背景/,/学历|学位|学信|毕业|院校|教育背景|博士|硕士|本科/],
    [/负责人|谁.*负责|谁.*主导|谁.*带头|谁.*牵头|牵头人/,/负责人|牵头人|带头人|负责|牵头|主导/],
    [/创始人|创办人/,/创始人|创办人/],
    [/技术总监/,/技术总监/],[/项目经理/,/项目经理/],[/工艺负责人/,/工艺负责人/],
    [/强度/,/强度/],[/厚度|多厚/,/厚度|厚为|微米|纳米|毫米|[μµu]m\b/i],
    [/防水/,/防水/],[/通量/,/通量/],[/压差/,/压差/],[/孔径/,/孔径/],[/脱盐/,/脱盐/],[/剥离/,/剥离/],
    [/预算/,/预算|申请.{0,6}资金|经费/],[/融资/,/融资/],[/专利/,/专利/],[/征信/,/征信/],[/订单/,/订单/],[/温度/,/温度/],[/湿度/,/湿度/],
    [/注册资本|注册资金/,/注册资本|注册资金/],[/股东|股权|持股/,/股东|股权|持股/],[/法[人定]/,/法人|法定代表人/],
    [/诉讼|涉诉/,/诉讼|涉诉/],[/手机|电话|联系方式/,/手机|电话|联系方式/]
  ];
  function ask(question,sources) {
    const q=unitNorm(String(question||'').slice(0,250));
    const none={answer:'当前资料里没有找到足以回答这个问题的原文。',citations:[]};
    if(!q)return none;
    const intents=topics.filter(([re])=>re.test(q));
    const narrow=precise.filter(([re])=>re.test(q));
    const idTerms=q.replace(/trl(?=\d)/g,'');
    const ids=idTerms.match(/[a-z]{1,6}[-_]?\d+(?![a-z])/g)||[];
    const numbers=idTerms.replace(/[a-z]{1,6}[-_]?\d+(?![a-z])/g,' ').match(/\d+(?:\.\d+)?(?:kpa|mpa|μm|mm|nm|小时|分钟|万元|%)?/gi)||[];
    const matchIds=ids.map(id=>new RegExp('(?<![a-z])'+id+'(?![0-9])'));
    const matchNumbers=numbers.map(n=>new RegExp('(?<![\\d.])'+n.replace('.','\\.')+'(?!\\d)'));
    const keywords=q.replace(/(请问|哪些|多少|如何|什么|怎么|是否|有没有|目前|这份|这个|是谁|项目|哪个|能否|具体|介绍|情况|有无|资料|需要|请列出|说明|给我|帮我|告诉我|一下|还有|中的|相关|团队的|有哪些|了吗|吗|呢|的|[？?、，。！!,])/g,' ')
      .split(/\s+/).filter(Boolean);
    const grams=new Set(keywords.flatMap(k=>Array.from({length:Math.max(0,k.length-1)},(_,i)=>k.slice(i,i+2))));
    const sorted=[],winners=[];
    let considered=0;
    for(const ref of excerpts(sources)){
      if(ref.heading)continue;
      const text=unitNorm(ref.searchText);
      if(matchIds.length&&!matchIds.some(re=>re.test(text)))continue;
      const cues=narrow.filter(([,re])=>re.test(text)).length;
      if(narrow.length&&!cues)continue;
      if(matchNumbers.length&&!matchNumbers.some(re=>re.test(text)))continue;
      const direct=keywords.filter(k=>k.length>=2&&text.includes(k));
      const spans=[...grams].filter(g=>text.includes(g)).length;

      const facts=fields(ref);
      const hits=intents.map(([,match],i)=>match(facts,text)?i:-1).filter(i=>i>=0);
      if(!hits.length&&!cues&&!ids.length&&!numbers.length&&!direct.length && (spans<2||spans<grams.size*.55))continue;
      if(!intents.length&&!narrow.length&&!ids.length&&!numbers.length&&!direct.length&&spans<2)continue;
      if(!hits.length&&intents.length&&!cues&&!ids.length&&!numbers.length)continue;
      const score=hits.length*9+cues*10+spans*2+direct.length*5+(text.includes(q)?10:0)+(facts.metrics?1:0);
      const row={ref,score,hits,text};
      for(const i of hits)if(!winners[i]||score>winners[i].score)winners[i]=row;
      sorted.push(row);
      // Bound memory even when a common keyword matches many thousands of rows.
      if(++considered%256===0){
        sorted.sort((a,b)=>b.score-a.score);
        sorted.length=Math.min(12,sorted.length);
      }
    }
    sorted.sort((a,b)=>b.score-a.score);
    if(!sorted.length)return none;
    const citations=[],seen=new Set();
    function choose(r) {
      if(!r||seen.has(r.text)||citations.length>=4)return;
      seen.add(r.text);citations.push({id:r.ref.id,page:r.ref.page,quote:r.ref.quote});
    }
    choose(sorted[0]);
    for(const row of winners)choose(row);
    for(const r of sorted) {
      if(citations.length>=4||r.score<sorted[0].score*.55)break;
      choose(r);
    }
    const answer=citations.map(({quote},i)=>'['+(i+1)+'] '+quote).join('\n');
    return {answer,citations};
  }
  // Candidates never come from a filename, sample model or another browser session.
  // Retain incomplete staffing evidence without making up a list of named people.
  const formLimits={title:160,org:200,field:120,summary:12000,need:4000,marketPlan:4000,maturity:120};
  const memberLimits={name:80,role:100,education:500,awards:1000,bio:2000};
  const rolePart='(?:项目|技术|研发|产品|工艺|产业化|管理|市场|销售|质量|运营|财务|商务|生产|课题|团队|联合|首席|测试|检测|试验|材料|市场拓展)?(?:负责人|经理|主管|总监|主任|合伙人|总工程师|工程师|专家|顾问|创始人|科学家|带头人|研究员|总裁|总经理|总工|牵头人)|董事长|首席执行官|首席技术官|课题组长|CEO|CTO|COO|CFO|CMO';
  const roleFirst=new RegExp('^('+rolePart+')\\s*(?:为|是|姓名)?\\s*[:：、|·/\\-—]?\\s*(.+)$','i');
  const nameFirst=new RegExp('^([一-龥·]{2,5}?)\\s*(?:[（(：:、|·/\\-—,，]\\s*)?(?:任|为|担任|系)?('+rolePart+')(?:\\s|[）)。，,：:、]|$)','i');
  const clearText=t=>String(t||'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g,'').trim();
  function possibleName(name) {
    if(!name||name.length>80)return false;
    if(/^[A-Z][a-z'-]+(?: [A-Z][A-Za-z'-]+){1,3}$/.test(name))return true;
    // Prefer an unresolved team entry over treating an institution, role or headcount as a person.
    return /^[一-龥]{2,4}$/.test(name) &&
      !/团队|公司|集团|学院|大学|院所|成员|人员|分工|项目|负责|博士|硕士|教授|院士|学历|主任|申报|检测|制样|需求|未定|确定|不详|未知|未提|待|姓名|代表|职务|技术|研究|生产|工程|市场|财务|运营|拟任|先生|女士|其他|合作|中心|负责人|主管|经理|相关|参与|单位|[一二两三四五六七八九十几多]人|暂无|空缺|补充|工作|担任|姓名|数据|[为由是的任]$|^[与及由为和拟需]|\s/.test(name);
  }
  function asMember(fields) {
    const candidate={};
    for(const [key,limit] of Object.entries(memberLimits)){
      const v=clearText(fields[key]);
      candidate[key]=v.length<=limit?v:'';
    }
    if(!possibleName(candidate.name)||!candidate.role||/^(未知|岗位|待定|无|职责|分工|角色|未明确|暂无)$/.test(candidate.role))return null;
    return candidate;
  }
  function tableMember(ref) {
    // Only associate correctly aligned columns. If an Excel blank removed a cell,
    // the remaining values must not slide into a different person's attributes.
    if(!ref.header||!/(姓名|成员姓名|人员姓名)/.test(ref.header))return null;
    const sep=ref.header.includes('|')?'|':ref.header.includes('\t')?'\t':',';
    const header=ref.header.split(sep).map(x=>x.trim());
    const values=ref.quote.split(sep).map(x=>x.trim().replace(/^[A-Z]{1,3}\d+\s/,'').trim());
    if(values.length!==header.length)return null;
    const at=re=>values[header.findIndex(h=>re.test(h))]||'';
    return asMember({
      name:at(/^(?:成员|人员)?姓名$/),role:at(/分工|职责|岗位|职务|职能|角色|职位/),
      education:at(/学历|教育|学位|毕业/),awards:at(/获奖|奖项|荣誉/),bio:at(/简历|简介|背景经历|工作经历|履历/)
    });
  }
  function personLine(input) {
    const line=input.trim().replace(/^(?:核心团队|团队成员|团队分工|团队|成员|项目团队)\s*[:：]\s*/,'')
      .replace(/^[\s·•\-①-⑨\d、.)）]+/,'').replace(/[;；。]$/,'');
    const parts=line.split(/[，,|（）()]/).map(x=>x.trim()).filter(Boolean);
    let name='',role='';
    const first=line.match(roleFirst),rev=line.match(nameFirst);
    const explicit=line.match(/^(?:成员|人员)?姓名\s*[:：]\s*([^，,。|/（）()]+?)(?=\s*(?:职务|分工|角色|岗位|职能|职责|职位)\s*[:：]|[,，|（）()]|$)/);
    const task=line.match(/^([一-龥]{2,4}?)\s*[,，:：]?\s*(?:主要)?负责(?!人)([^。，,()（）|]{2,70})/);
    if(explicit){
      name=explicit[1].trim();
      role=line.match(/(?:职务|分工|角色|岗位|职能|职责|职位)\s*[:：]\s*([^，,|（）()]+)/)?.[1]||'';
    } else if(first) {
      role=first[1];
      name=first[2].split(/[,，（）()|/、:：]/)[0].replace(/(?:博士|硕士|教授|院士|先生|女士)$/,'').trim();
    } else if(rev) {name=rev[1];role=rev[2];}
    else if(task) {name=task[1];role=task[2];}
    if(!possibleName(name)||!role)return null;
    const m={name,role};
    // No pronoun resolution or joining biographies across rows. Do not transfer
    // an organisation's or another member's prizes to the first person named.
    for(const part of parts.slice(1)){
      if(part.length<2||part===name||part===role)continue;
      if(/团队|公司曾获|企业获|集体|导师|合作方|联合获得|所在单位|另有|等人|获奖人|共同获得|电话|邮箱|身份证|^另|^其|^同事|^与/.test(part))break;
      if(possibleName(part)&&!/本科|专科|学士|研究生|年经验/.test(part))break;
      if(/^(?:(?:教育背景|教育经历|学历|学位|毕业院校)\s*[:：]|毕业于|就读于)|(?:博士|硕士|学士|研究生|本科|专科)(?:学位|学历)?$/.test(part))m.education=part.replace(/^(学历|教育背景|教育经历|毕业院校|学位)\s*[:：]\s*/,'');
      else if(/^(?:奖项|荣誉|获奖情况|个人奖项|个人荣誉|获奖)\s*[:：]|^(?:曾|个人)?获(?:得|评|授)?[^，。]{1,80}(?:奖|荣誉|称号)/.test(part))m.awards=part.replace(/^(奖项|荣誉|获奖情况|个人奖项|个人荣誉|获奖)\s*[:：]\s*/,'');
      else if(/^(?:(?:经历|工作经历|履历|简介|主要经历|简历)\s*[:：]|曾任|曾在|主导过|主持过|从事|\d+\s*年.{2,20}经验)/.test(part))m.bio=part.replace(/^(经历|工作经历|履历|简介|主要经历|简历)\s*[:：]\s*/,'');
    }
    return asMember(m);
  }

  function peopleIn(ref) {
    const table=tableMember(ref);
    if(table)return [table];
    if(ref.header&&/姓名/.test(ref.header))return [];
    const chunks=[];
    // Separate two named positions before considering personal attribution.
    for(const part of ref.quote.split(/[,，、]/)){
      const marker=personLine(part);
      if(!chunks.length||marker)chunks.push(part);
      else chunks[chunks.length-1]+='，'+part;
    }
    return chunks.map(personLine).filter(Boolean);
  }
  function prefill(sources) {
    const values={title:'',org:'',field:'',summary:'',need:'',marketPlan:'',maturity:'',team:[]};
    const evidence=[],seen=new Set(), candidates={},members=new Map();
    const fieldsByName={title:[],org:[],field:[],summary:[],need:[],marketPlan:[],maturity:[],team:[]};
    const exactOrg=new RegExp(orgLabel,'i');
    function consider(key,raw,ref,score=1) {
      const rows=fieldsByName[key],value=clearText(raw);
      if(!value||value.length>(formLimits[key]||500)||/^(?:暂无|未知|未填写|待定|无|填写|待补|名称|请填写)$/.test(value))return;
      const finger=key+'|'+unitNorm(value);
      if(seen.has(finger)||rows.length>=120)return;
      seen.add(finger);
      rows.push({value,ref,score});
    }
    for(const ref of excerpts(sources)){
      if(ref.heading&&!/[:：]/.test(ref.quote))continue;
      const text=clearText(ref.quote), facts=fields(ref);
      const inline=text.replace(/[；;。]$/,'');
      const labelledTitle=/项目名(?:称)?|课题名称|项目题目|项目全称|项目标题|project (?:name|title)/i.test(text);
      if(labelledTitle&&facts.title) consider('title',facts.title,ref);
      if(facts.org && exactOrg.test(text))consider('org',facts.org,ref);
      const trl=facts.trl;
      if(trl&&!/目标|拟达|预计|计划|预期|达到后|明年|下一阶段|提升至/.test(inline))consider('maturity','TRL '+trl,ref);
      const fieldName=inline.match(/(?:所属领域|细分领域|技术领域|项目方向|申报方向|膜材类别|膜材类型|所属行业|赛道|^领域)\s*[:：]\s*([^，,。；;|\n]{2,120})/)?.[1];
      if(fieldName)consider('field',fieldName,ref,3);
      else if(facts.title) {
        const family=facts.title.match(/(?:净水|复合|封装|阻隔|光学|分离|低压|微孔|透声|防水|绝缘|阻燃|柔性|保护|渗透|涂布|质子交换|过滤|超滤|纳滤|反渗透|离子交换|气体|高分子|包装|涂层|电子功能|功能保护){1,5}(?:薄膜|膜|涂层|材料|隔膜)/)?.[0];
        if(family)consider('field',family,ref,1);
      }
      const people=peopleIn(ref);
      if(people.length||facts.team||/分工|成员|职务|教育经历|学位|获奖|奖项|岗位|履历|荣誉|学历|团队/.test(text)) {
        consider('team',text,ref,people.length?3:1);
        for(const member of people) {
          if(members.size>=50&&!members.has(member.name))continue;
          if(!members.has(member.name))members.set(member.name,member);
          else if(JSON.stringify(members.get(member.name))!==JSON.stringify(member))members.set(member.name,null);
        }
        continue;
      }
      if(labelledTitle||facts.org||trl||fieldName||text.startsWith('【'))continue;
      const service=/(?:计划.{1,12}中试|项目需求|技术需求|验证需求|服务需求|设备需求|中试需求|所需设备|希望获得|需申请|拟申请|希望申请|需提供|需要|申请验证|需求说明|申请支持|验证条件|需补充|需安排)/.test(text);
      const market=/(?:应用场景|市场(?:计划|方案|分析|需求|前景|验证|空间|路径|定位|规模)|应用与市场|客户|试用|下游|回执|送样|样品签收|销售|订单|合同|采购|签约|商业化|目标用户|应用于|用于)/.test(text);
      const specification=/(?:技术摘要|项目简介|项目概况|技术简介|核心技术|产品简介|项目摘要|技术原理|技术路线|原理说明|工艺路线)/.test(text);
      if(market)consider('marketPlan',text,ref,/(?:客户|合同|订单|市场|下游)/.test(text)?3:1);
      if(service||facts.equipment)consider('need',text,ref,service?3:2);
      if(!market&&!facts.equipment&&!service&&(
         specification||facts.metrics||/(?:实测|试样|目标|实验|检测|工况|透过率|热封|低压|回收|试验|取样|取值|批次|复测|样品|稳定性|性能|膜层|通量|涂层|制备|复合材料|适用范围|主要解决)/.test(text)
        )&&!/(?:合同|资金|预算|营收|意向|荣誉|经历|报价|万元|专利许可)/.test(text))
          consider('summary',text,ref,specification?4:facts.metrics?3:2);
    }
    for(const [key,rows] of Object.entries(fieldsByName)) {
      rows.sort((a,b)=>b.score-a.score);
      candidates[key]=rows;
    }
    const conflict=candidates.title.length>1||candidates.org.length>1;
    for(const [key,rows] of Object.entries(candidates)) {
      const single=['title','org','field','maturity'].includes(key);
      const multiple=single&&rows.length>1&&rows[0].score===rows[1].score;
      for(const {value,ref} of rows.slice(0,key==='team'?54:single?3:6)){
        const {id,page,quote}=ref;
        evidence.push({field:key,id,page,quote});
        if(key==='team'||conflict||multiple||(single&&values[key]))continue;
        const next=values[key]?values[key]+'\n'+value:value;
        if(next.length<=formLimits[key])values[key]=next;
      }
    }
    if(!conflict)values.team=[...members.values()].filter(Boolean);
    return {values,evidence};
  }

  window.Library=Object.freeze({extract,ask,profile,prefill,limits:Object.freeze(limits)});
})();
