(()=>{
'use strict';
const one=(s,root=document)=>root.querySelector(s),all=(s,root=document)=>Array.from(root.querySelectorAll(s));
const course=window.controlCourse||[],file=location.pathname.split('/').pop().replace(/\.html$/,'')||'index';
const lesson=course.find(x=>x.file===file),home=file==='index',bar=one('.header');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const core=window.ControlStudy;
function get(key,d){return core?core.read(key,d):d}
function store(key,v){
 const ok=core?core.write(key,v):false;
 if(!ok)notify('当前浏览器无法保存记录，请检查可用空间。');
 return ok;
}
const icons={
 wave:'M2 10l5-5 8 8 7-7M2 18l5-5 7 7 8-8',
 book:'M12 6c-3-2-6-2-10-2v15q6-1 10 2 4-3 10-2V4q-6 0-10 2v15',
 lab:'M9 3h6m-5 0v7L4 20q0 1 2 1h12q2 0 2-1l-6-10V3M8 14h8',
 list:'M9 5h12M9 12h12M9 19h12M2 5l1 1 2-2m-3 8 1 1 2-2m-3 8 1 1 2-2',
 star:'M12 2l3.1 6.4L22 9.5l-5 5 1.3 7-6.3-3.3-6.3 3.3 1.3-7-5-5 6.9-1.1z',
 note:'M11 4H4v16h16v-7M10 10l8-8 4 4-9 9-5 1zM16 5l3 3',
 folder:'M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6',
 more:'M4 12h.1M12 12h.1M20 12h.1',next:'M9 5l7 7-7 7',prev:'M15 5l-7 7 7 7',
 close:'M5 5l14 14M19 5L5 19',done:'M4 12l5 5L20 6',
 menu:'M4 6h16M4 12h16M4 18h16',pin:'M6 21V4h12v17l-6-4z',
 copy:'M9 8h11v13H9zM15 5V3H4v13h2',idea:'M9 18h6m-5 3h4M9 15c0-2-4-2-4-7a7 7 0 0 1 14 0c0 5-4 5-4 7z',
 settings:'M4 6h4m4 0h8M4 18h9m4 0h3M4 12h10m4 0h2M8 4v4m9 8v4M14 10v4',
 house:'M3 10l9-8 9 8M5 9v11h5v-6h4v6h5V9'
};
const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="'+(k==='more'?4:1.8)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>';
const btn=(action,k,label,hide=false)=>'<button type="button" data-ui="'+action+'" aria-label="'+label+'" title="'+label+'">'+svg(k)+(hide?'':'<span>'+label+'</span>')+'</button>';
const chapters=['自动控制的一般概念','控制系统的数学模型','线性系统的时域分析','线性系统的根轨迹法','线性系统的频域分析法','线性系统的校正方法','线性离散系统的分析与校正（另外补充的课件）','非线性控制系统分析'];
const short=['自动控制概述','控制系统的数学模型','线性系统的时域分析','根轨迹分析','频率特性分析','控制系统的校正','线性离散控制系统','非线性控制系统'];
const source=i=>'library.html?file='+encodeURIComponent('第'+i+'章'+(i===7?' ':'  ')+chapters[i-1]+'.pdf');
const clean=t=>t.replace(/^([一二三四五六七八九十]+、|0?\d+[　 ]|3\.\d\s+)/,'');
const addr=(f,id='')=>(lesson&&f===file&&id?'':f+'.html')+(id?'#'+id:'');
const label=c=>'第 '+c.ch+' 章'+(c.n?' · 第 '+c.n+' 讲':'');
const status=document.createElement('div');status.className='study-toast';status.setAttribute('role','status');status.hidden=true;document.body.append(status);
let timer;
function notify(s){status.hidden=false;status.textContent=s;clearTimeout(timer);timer=setTimeout(()=>status.hidden=true,2300)}
const modal=document.createElement('dialog');modal.className='study-pop';modal.setAttribute('aria-labelledby','study-title');document.body.append(modal);
function open(title,body){
 modal.innerHTML='<div class="pop-head"><h2 id="study-title">'+esc(title)+'</h2>'+btn('close','close','关闭',true)+'</div><div class="pop-body">'+body+'</div>';
 if(!modal.open)modal.showModal();
 one('.pop-body',modal).scrollTop=0;
}
modal.addEventListener('click',e=>{if(e.target===modal||e.target.closest('a'))modal.close()});
let settlingFrame,current,sections=[],last,rail,segment,aside,toolbar;
const progress=get('done',{}),marks=get('marks',{}),notes=get('notes',{}),date=get('examDate','2026-12-21T19:00');
const itemKey=()=>file+'#'+current.id;
const landing=()=>{const p=get('position',{});return course.some(c=>c.file===p.file)?p.file+'.html?resume=1#'+encodeURIComponent(p.id||''):'first-order.html'};
const exercise=(title)=>/习题\s*[23]-\d|^2-16|随堂(?:计算|练习|变式)|[45] 级 A 卷/.test(title);
function markedText(value,term){
 const raw=String(value??''),needle=String(term||'').trim();
 if(!needle)return esc(raw);
 const variants=[...new Set([needle,needle.replace(/[－—–]/g,'-')])].filter(Boolean).sort((a,b)=>b.length-a.length);
 const expression=new RegExp('('+variants.map(v=>v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','giu');
 return raw.split(expression).map((part,i)=>i%2?('<mark>'+esc(part)+'</mark>'):esc(part)).join('');
}
function search(train=false,term=''){
 open(train?'习题训练':'搜索课程内容','<p class="search-scope">'+(train?'按题号、题型或关键词查讲义中的习题、例题和随堂练习。':'检索讲义正文、公式、习题编号、题目解析和课程标题。')+'</p><input id="study-query" type="search" placeholder="'+(train?'搜索题号或题型，如 3-12、劳斯':'搜索正文、公式或题号，如 劳斯、ω、3-12')+'" aria-label="搜索内容"'+(train?' data-train="true"':'')+'><div id="study-results" aria-live="polite"></div>');
 const input=one('#study-query'),target=one('#study-results');
 function show(){
  const q=input.value.trim();
  if(!q){
   target.innerHTML='<div class="search-empty"><b>输入关键词开始检索</b><p>可直接输入“劳斯”“ω”“二阶”“3-12”或“稳态误差”。</p></div>';
   return;
  }
  const hits=core?core.searchCourse(q,{exerciseOnly:train,limit:train?60:42}):[];
  if(!hits.length){
   target.innerHTML='<div class="search-empty"><b>没有找到“'+esc(q)+'”</b><p>试试缩短关键词、改用题号，或到<a href="library.html">资料库</a>翻阅原卷。</p></div>';
   return;
  }
  const groups=new Map();
  for(const hit of hits){
   if(!groups.has(hit.file))groups.set(hit.file,[]);
   groups.get(hit.file).push(hit);
  }
  let html='<p class="search-count">找到 '+hits.length+' 处相关内容</p>';
  for(const [lessonFile,rows] of groups){
   const c=course.find(item=>item.file===lessonFile);if(!c)continue;
   html+='<section class="search-group"><h3>'+label(c)+'　'+esc(c.title)+'<small>'+rows.length+' 处</small></h3>';
   for(const hit of rows){
    const section=hit.sectionTitle&&hit.sectionTitle!==hit.partTitle?'<span>'+esc(hit.sectionTitle)+'</span>':'';
    const exerciseNumbers=hit.exerciseNumbers?.slice(0,3).map(n=>'习题 '+n).join(' · ')||'';
    html+='<a class="search-hit" href="'+addr(hit.file,hit.partId)+'"><span class="search-hit-meta">'+section+(exerciseNumbers?'<em>'+esc(exerciseNumbers)+'</em>':'')+'</span><strong>'+markedText(hit.partTitle||hit.sectionTitle,q)+'</strong><p>'+markedText(hit.excerpt,q)+'</p>'+svg('next')+'</a>';
   }
   html+='</section>';
  }
  target.innerHTML=html;
 }
 input.value=term;input.oninput=show;show();input.focus();
}
function notebook(){
 let html='';
 for(const c of course)for(const [id,text] of c.sections){
  const key=c.file+'#'+id;
  if(!marks[key]&&!notes[key])continue;
  html+='<div class="jot"><a href="'+addr(c.file,id)+'">'+(marks[key]?svg('star'):'')+label(c)+'　'+esc(clean(text))+'</a><p>'+esc(notes[key])+'</p></div>';
 }
 open('收藏与笔记',html||'<p>在讲义里点「收藏」或「笔记」，内容会按小节保存在这里。</p>');
}
function editNote(){
 const key=itemKey();
 open('小节笔记','<p>'+esc(clean(one('h2',current).textContent))+'</p><textarea id="personal" rows="8" placeholder="记下没看懂的步骤，或自己的解法…" aria-label="个人笔记"></textarea><p class="save-tip">自动保存到此浏览器</p>'+btn('notebook','book','查看全部笔记'));
 const field=one('#personal');field.value=notes[key]||'';field.focus();
 field.oninput=()=>{if(field.value.trim())notes[key]=field.value;else delete notes[key];if(store('notes',notes))one('.save-tip').textContent='已在本机保存';refresh()};
}
function settings(){
 const meta=get('data-meta',{});
 open('学习记录与设置','<div class="quick-actions">'+btn('notebook','note','收藏与笔记')+'<a href="exam.html">'+svg('list')+'考点与计划</a><a href="library.html">'+svg('folder')+'资料库</a></div><h3>已学小节</h3>'+
 course.map(c=>'<a class="progress-row" href="'+addr(c.file)+'">'+esc(c.title)+'<span>'+c.sections.filter(([id])=>progress[c.file+'#'+id]).length+' / '+c.sections.length+'</span></a>').join('')+
 '<h3>考试时间（北京时间）</h3><input type="datetime-local" id="exam-time" value="'+esc(get('examDate',date))+'"><h3>本机备份</h3><p>导出笔记、收藏、自测、错题、阅读位置和设置。新备份带格式版本，导入前会先显示新增与冲突数量。课程文件和 PDF 请单独保存。</p><p class="data-version">记录格式 v'+(meta.schemaVersion||core?.SCHEMA_VERSION||1)+' · 原始记录保持兼容</p><div class="quick-actions"><button id="backup">导出记录</button><button id="recover">导入记录</button></div><input type="file" accept=".json,application/json" id="infile" hidden>');
 one('#exam-time').onchange=e=>{if(e.target.value&&store('examDate',e.target.value)){applyDate(e.target.value);notify('考试时间已更新')}};
 one('#backup').onclick=()=>{
  if(!core){notify('统一学习数据模块未加载，暂时无法导出。');return}
  try{
   const payload=core.exportBackup();
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));a.download='control-study-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);notify('学习记录已导出');
  }catch{notify('无法导出学习记录，请检查浏览器存储权限。')}
 };
 one('#recover').onclick=()=>one('#infile').click();
 one('#infile').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{
   if(!core)throw Error('core missing');
   if(f.size>6000000)throw Error('backup too large');
   const payload=JSON.parse(await f.text());
   const info=core.inspectBackup(payload);
   open('导入学习记录','<div class="import-summary"><p><b>'+info.total+'</b> 组记录可导入</p><dl><div><dt>本机尚未存在</dt><dd>'+info.additions+'</dd></div><div><dt>与当前记录冲突</dt><dd>'+info.conflicts+'</dd></div><div><dt>备份格式</dt><dd>v'+info.version+'</dd></div></dl></div><p class="import-warning">“合并”会保留本机冲突设置，并把错题多次练习记录合并去重；“覆盖”会用备份替换同名记录。两种操作都不会改动 PDF 原件或课程文件。</p><div class="import-actions"><button type="button" data-import="merge">合并导入（保留本机冲突项）</button><button type="button" data-import="overwrite">覆盖同名记录</button><button type="button" data-import="cancel">取消</button></div>');
   all('[data-import]',modal).forEach(button=>button.onclick=()=>{
    const mode=button.dataset.import;
    if(mode==='cancel'){modal.close();return}
    try{
     const result=core.applyBackup(payload,mode);
     notify('已导入 '+result.written+' 组学习记录，正在刷新');
     setTimeout(()=>location.reload(),260);
    }catch(error){
     notify(error?.name==='QuotaExceededError'?'本机空间不足，导入未生效。':'导入失败，原记录已保留。');
    }
   });
  }catch(error){
   if(error?.message==='core missing')notify('统一学习数据模块未加载，暂时无法导入。');
   else notify('无法导入，请检查备份格式和本机空间。');
  }
 };
}
function applyDate(d){
 const m=String(d).match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d:\d\d)/);if(!m)return;
 const time=one('.pitch time');if(time){time.dateTime=d+':00+08:00';time.textContent=Number(m[2])+' 月 '+Number(m[3])+' 日　'+m[4]}
 if(file==='exam')one('.page-intro .meta').textContent=m[1]+'.'+m[2]+'.'+m[3]+'　'+m[4]+' · 全大题';
}
function updateCockpit(){
 const cockpit=one('.learning-cockpit');if(!cockpit||!core)return;
 const data=core.learningSummary(course),current=data.current;
 const set=(name,value)=>{const el=one('[data-cockpit="'+name+'"]',cockpit);if(el)el.textContent=value};
 set('current',current?'第 '+current.lesson.ch+' 章'+(current.lesson.n?' · 第 '+current.lesson.n+' 讲':'')+' · '+current.title:'尚未保存阅读位置');
 set('progress',data.completed+' / '+data.total+' 节 · '+data.percent+'%');
 set('next',data.nextLabel);
 set('review',data.recalls.pending?data.recalls.pending+' 题待复习'+(data.recalls.high?' · '+data.recalls.high+' 题高优先':''):'暂无待复习题');
 set('exam',data.exam.label);
 const resume=one('[data-cockpit="continue"]',cockpit);if(resume){resume.href=data.continueHref;const label=one('span',resume);if(label)label.textContent=current?'继续阅读':'开始学习'}
 const next=one('[data-cockpit="next-link"]',cockpit);if(next)next.href=data.nextHref;
 const meter=one('progress',cockpit);if(meter){meter.max=100;meter.value=data.percent}
 cockpit.dataset.ready='true';
}
function updateExamCenter(){
 const host=one('#exam-live');if(!host||!core)return;
 const data=core.learningSummary(course),done=get('done',{});
 const rows=data.chapters.map(chapter=>{
  const lessons=course.filter(lesson=>lesson.ch===chapter.chapter);
  const nextItem=lessons.flatMap(lesson=>lesson.sections.map(([id,title])=>({lesson,id,title}))).find(item=>!done[item.lesson.file+'#'+item.id])||
   lessons[0]?.sections[0]&&{lesson:lessons[0],id:lessons[0].sections[0][0],title:lessons[0].sections[0][1]};
  const status=chapter.completed===chapter.total?'已学完':chapter.completed?'进行中':'未开始';
  return '<a class="exam-live-chapter" href="'+(nextItem?addr(nextItem.lesson.file,nextItem.id):'courses.html')+'"><span>第 '+chapter.chapter+' 章 <small>'+esc(short[chapter.chapter-1]||'')+'</small></span><b>'+chapter.completed+' / '+chapter.total+' 节</b><em>'+status+'</em><small>'+(chapter.recallPending?chapter.recallPending+' 题待复习':'暂无待复习')+'</small></a>';
 }).join('');
 host.innerHTML='<div class="exam-live-head"><div><span class="eyebrow">LIVE STUDY STATUS</span><h2>你的复习状态</h2></div><p><strong>'+esc(data.exam.label)+'</strong><span>已学 '+data.completed+' / '+data.total+' 节 · '+data.percent+'%</span></p></div><div class="exam-live-grid">'+(rows||'<p>课程目录尚未加载。</p>')+'</div><p class="exam-live-note">这里只汇总已建立讲义的小节与本机错题记录，不把尚未编写的章节记为“未完成”。</p>';
 host.dataset.ready='true';
}
applyDate(date);
updateCockpit();
updateExamCenter();
addEventListener('control-study-change',()=>{updateCockpit();updateExamCenter()});
addEventListener('storage',()=>{updateCockpit();updateExamCenter()});
if(home){
 all('.btn,.scene-base button').forEach(el=>el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();el.style.setProperty('--x',(e.clientX-r.left)/r.width*100+'%')}));
}
if(one('.entries')){
 const summary=one('.catalog-stats');
 function updateHome(){
  const done=get('done',{}),position=get('position',{}),items=course.flatMap(c=>c.sections.map(([id])=>c.file+'#'+id));
  summary.textContent='已学 '+items.filter(k=>done[k]).length+' / '+items.length+' 节';
  for(const row of all('.entries li')){
   const c=course.find(x=>x.file===row.dataset.topic);if(!c)continue;
   const a=one('a',row),last=c.file===position.file;
   a.href=last?landing():addr(c.file);
   let tag=one('.chapter-state',row);
   if(!tag){tag=document.createElement('span');tag.className='chapter-state';one('.ch',row).append(tag)}
   tag.textContent=(last?'上次读到 · ':'')+c.sections.filter(([id])=>done[c.file+'#'+id]).length+' / '+c.sections.length+' 节';
   tag.classList.toggle('recent',last);
  }
  if(home)one('.resume').href=landing();
 }
  updateHome();addEventListener('pageshow',updateHome);addEventListener('storage',updateHome);addEventListener('control-study-change',updateHome);
}
function drawer(){
 const rows=short.map((name,j)=>{
  const ch=j+1;
  const items=course.filter(c=>c.ch===ch).map(c=>{
   const links=c.sections.map(([id,text])=>'<a href="'+addr(c.file,id)+'" '+(c===lesson&&id===current.id?'aria-current="location"':'')+'>'+esc(clean(text))+'</a>').join('');
   return '<details '+(c===lesson?'open':'')+'><summary>'+(c.n?'第 '+c.n+' 讲　':'')+esc(c.title)+'</summary>'+links+'</details>';
  }).join('');
  return '<details class="menu-list" '+(ch===lesson.ch?'open':'')+'><summary>第 '+ch+' 章　'+name+'</summary>'+items+'<a href="'+source(ch)+'">第 '+ch+' 章课件原文 '+svg('folder')+'</a></details>';
 });
 open('课程目录',rows.join('')+'<a class="progress-row" href="exam.html">考点与复习计划</a>');
 const here=one('[aria-current=location]',modal),body=one('.pop-body',modal);
 if(here)body.scrollTop=Math.max(0,here.getBoundingClientRect().top-body.getBoundingClientRect().top-body.clientHeight*.44);
}
function buildReader(){
 document.body.classList.add('is-lesson');
 const reader=one('.reader'),article=one('article.lesson'),toc=one('.toc'),intro=one('.page-intro'),inner=one('.wrap',intro);
 sections=all('section[id]',article);current=sections[0];
 sections.forEach(s=>{all('h3',s).forEach((h,i)=>{if(!h.id)h.id=s.id+'-h'+i})});
 // Keep the crop and the original PDF connected, including when a lesson is reopened.
 for(const a of all('a.source-image',article)){
  const caption=a.closest('figure')?.querySelector('figcaption')||a.nextElementSibling;
  if(!caption||caption.querySelector('a')||!caption.matches('figcaption,p'))continue;
  const text=caption.textContent, m=text.match(/第\s*(\d+)\s*页/);
  if(!m)continue;
  const name=/胡寿松/.test(text)?'《自动控制原理》胡寿松 笔记【54页】.pdf':/笔记/.test(text)?'自动控制原理笔记.pdf':/习题|同书 PDF/.test(text)?'自动控制理论 课后习题.pdf':/课件/.test(text)?chapters[2]:/级 A 卷|exam2005a|评分细则/.test(text)?'exam200'+(/04/.test(text)?'4':'5')+'a'+(/评分细则/.test(text)?'key':'')+'.doc':null;
  if(!name)continue;
  const link=document.createElement('a');link.href=(name===chapters[2]?source(3):'library.html?file='+encodeURIComponent(name))+'&page='+m[1];link.className='see-pdf';link.textContent='查看原页 ↗';caption.append('　',link);
 }
 toc.id='course-sidebar';toc.setAttribute('aria-label','课程目录');
 const catalog=one('ul',toc);catalog.className='inside-list';catalog.remove();
 toc.innerHTML='<div class="subject"><img alt="" width="50" height="66" src="media/servo.png"><div><strong>自动控制原理</strong><a href="exam.html">查看考点与计划 '+svg('next')+'</a></div></div><div class="course-meter"><span>学习进度</span><b></b><progress max="100" value="0"></progress></div><h2><button type="button" class="fold-toc" aria-controls="course-sidebar" aria-expanded="true" title="收起课程目录" aria-label="收起课程目录">'+svg('list')+'课程目录'+svg('prev')+'</button></h2>';
 short.forEach((name,j)=>{
  const i=j+1, group=course.filter(c=>c.ch===i);
  const details=document.createElement('details');details.open=i===lesson.ch;
  details.innerHTML='<summary>第 '+i+' 章　'+name+svg('next')+'</summary>';
  for(const c of group){
   const unit=document.createElement('details');unit.open=c===lesson;unit.className='lesson-group';
   const heading=document.createElement('summary');heading.className='unit-link';
   heading.textContent=(c.n?'第 '+c.n+' 讲　':'')+c.title;heading.insertAdjacentHTML('beforeend',svg('next'));
   unit.append(heading);details.append(unit);
   if(c===lesson){heading.setAttribute('aria-current','page');unit.append(catalog)}
   else{
    const list=document.createElement('ul');list.className='other-sections';
    list.innerHTML='<li><a href="'+addr(c.file)+'">从讲首开始</a></li>'+c.sections.map(([id,t])=>'<li><a href="'+addr(c.file,id)+'">'+esc(clean(t))+'</a></li>').join('');
    unit.append(list);
   }
  }
  details.insertAdjacentHTML('beforeend','<a class="slides-link" href="'+source(i)+'">'+svg('folder')+'课件原文</a>');
  toc.append(details);
 });
 toc.insertAdjacentHTML('beforeend','<div class="rail-actions">'+btn('notebook','note','收藏与笔记')+'</div>');
 one('.meta',inner).innerHTML='<a href="courses.html" aria-label="课程目录">'+svg('house')+'</a> / <a href="courses.html">第 '+lesson.ch+' 章　'+short[lesson.ch-1]+'</a>'+(lesson.n?' / 第 '+lesson.n+' 讲':'');
 const title=one('h1',inner);
 title.insertAdjacentHTML('afterend','<div class="chapter-progress"><div></div><span></span></div>');
 segment=one('.chapter-progress');one('div',segment).innerHTML=sections.map((s,i)=>'<a href="#'+s.id+'" title="'+esc(one('h2',s).textContent)+'" aria-label="第 '+(i+1)+' 节"></a>').join('');
 article.prepend(intro);
 const tools=document.createElement('div');tools.className='study-tools';
 tools.innerHTML=btn('menu','menu','目录')+btn('fav','pin','收藏')+btn('note','note','笔记')+btn('recall','list','自测')+btn('layout','more','阅读设置',true);
 inner.insertBefore(tools,title);toolbar=tools;
 rail=document.createElement('div');rail.className='study-side';
 rail.innerHTML='<aside id="recall" data-lesson="'+file+'"></aside><div class="tip-box"><h2>'+svg('idea')+'学习提示</h2><p></p><a href="#practice">本讲课后题 '+svg('next')+'</a></div><div class="pair-side" hidden><h2>原图对照</h2><div class="compare-pics"></div></div>';
 reader.append(rail);aside=one('#recall',rail);
 for(const s of sections){
  const title=one('h2',s);title.textContent=clean(title.textContent);
  const n=sections.indexOf(s);
  const nav=document.createElement('div');nav.className='topic-bottom';nav.innerHTML=btn('done','done','标记学完')+(n+1<sections.length?'<a href="#'+sections[n+1].id+'">下一节 '+svg('next')+'</a>':'');
  s.append(nav);
 }
 const fixed=document.createElement('div');fixed.className='study-dock';fixed.innerHTML=btn('prev','prev','上一节')+'<div>'+btn('menu','menu','目录',true)+btn('fav','pin','收藏',true)+btn('note','note','笔记',true)+btn('layout','more','阅读设置',true)+'</div>'+btn('next','next','下一节');
 article.append(fixed);
 const reveal=document.createElement('button');
 reveal.type='button';reveal.className='reveal-toc';reveal.title='展开课程目录';reveal.setAttribute('aria-label',reveal.title);reveal.setAttribute('aria-controls',toc.id);reveal.setAttribute('aria-expanded','false');
 reveal.innerHTML=svg('menu')+'<span>目录</span>'+svg('next');toc.before(reveal);
 const fold=one('.fold-toc',toc);
 function foldSidebar(collapsed,initial=false){
  const target=initial?null:readingAnchor();
  document.body.classList.toggle('toc-collapsed',collapsed);
  if(initial)return;
  store('sidebar-folded',collapsed);
  (collapsed?reveal:fold).focus({preventScroll:true});
  restoreAnchor(target);update();
 }
 fold.onclick=()=>foldSidebar(true);reveal.onclick=()=>foldSidebar(false);
 foldSidebar(get('sidebar-folded',false)===true,true);
 const progressLine=document.createElement('div');progressLine.className='read-progress';bar.append(progressLine);
 const attr=location.search.includes('resume=1'),p=get('place-'+file,get('position',{}));
 if(attr&&p?.file===file&&sections.some(el=>el.id===p.id)){
  window.addEventListener('load',()=>requestAnimationFrame(()=>{
   const anchor=document.getElementById(p.id);
   const block=anchor.children[p.block];
   if(p.layout===document.body.dataset.layout&&block&&Number.isFinite(p.top)&&block.getClientRects().length)restoreAnchor({el:block,top:p.top});
   else if(p.layout===document.body.dataset.layout&&Math.abs(p.width-innerWidth)<26&&isFinite(p.offset))window.scrollTo(0,scrollY+anchor.getBoundingClientRect().top+Number(p.offset));
   else anchor.scrollIntoView();
  }),{once:true});
 }
 setLayout(get('layout','read'),false);
 function save(){
  if(!current)return;
  const p={file,id:current.id,y:scrollY,width:innerWidth,offset:-current.getBoundingClientRect().top,layout:document.body.dataset.layout};
  const point=readingAnchor();
  if(point&&point.el.parentElement===current){
   p.block=Array.from(current.children).indexOf(point.el);p.top=point.top;
  }
  store('position',p);store('place-'+file,p);
 }
 let saving,raf;
 function update(){
  raf=null;
  let s=sections[0];
  for(const a of sections)if(a.getBoundingClientRect().top<=bar.offsetHeight+95)s=a;
  if(s!==last){current=s;last=s;refresh();syncCompare()}
  progressLine.style.transform='scaleX('+Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))+')';
 }
 addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(update);clearTimeout(saving);saving=setTimeout(save,420)},{passive:true});
 addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
 addEventListener('resize',()=>{if(!raf)raf=requestAnimationFrame(update)});
 update();
}
function refresh(){
 if(!lesson||!current)return;
 const i=sections.indexOf(current),key=itemKey();
 const valid=course.flatMap(c=>c.sections.map(([id])=>c.file+'#'+id));
 const total=valid.filter(x=>progress[x]).length;
 one('.course-meter b').textContent=total+' / '+valid.length+' 节';
 one('.course-meter progress').value=100*total/valid.length;
 const links=all('.inside-list a');
 links.forEach(a=>{if(a.hash==='#'+current.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');a.classList.toggle('is-done',!!progress[file+a.hash])});
 const focused=links.find(a=>a.hasAttribute('aria-current')),side=one('.toc');
 if(focused&&focused.getClientRects().length&&getComputedStyle(side).position==='sticky'){
   const a=focused.getBoundingClientRect(),b=side.getBoundingClientRect();
   if(a.top<b.top+58||a.bottom>b.bottom)side.scrollTop+=a.top-b.top-b.height/2;
 }
 all('.chapter-progress a').forEach((a,j)=>{a.className=j<=i?'visited':'';if(j===i)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current')});
 one('span',segment).textContent='本讲位置　'+(i+1)+' / '+sections.length;
 all('[data-ui=fav]').forEach(b=>{b.setAttribute('aria-pressed',String(!!marks[key]));b.title=marks[key]?'取消收藏':'收藏当前小节';if(one('span',b))one('span',b).textContent=marks[key]?'已收藏':'收藏'});
 all('[data-ui=note]').forEach(b=>b.classList.toggle('has-note',!!notes[key]));
 for(const s of sections){
  const b=one('[data-ui=done]',s),ok=!!progress[file+'#'+s.id];b.setAttribute('aria-pressed',String(ok));one('span',b).textContent=ok?'已学完':'标记学完';
 }
 const tips={locus:'先确定增益换算式。实轴候选点要回查实轴段和增益符号。',parameter:'先把参数单独提出来，再决定实轴上数奇数还是偶数。',performance:'找出重根和虚轴交点，最后用劳斯首列核实稳定范围。',mason:'顺着信号箭头找回路。每经过一个负号就变号，两个回路共用节点就不能相乘。','first-order':'先找到最终值，再看响应第一次到达 63.2% 的时刻。比较调节时间要使用同一个误差带。','second-order':'先把闭环分母的最高次项系数化为 1。看清分子有没有零点，再选指标公式。',routh:'从闭环特征多项式开始，缺项补零。首列为零和整行全零的处理步骤不同。',steady:'先确认误差定义，再数开环积分。阶跃、斜坡和抛物线的拉氏变换分母各差一个 s。',feedforward:'沿着箭头检查扰动的正负号。先写输出和取样点的关系，再求补偿器。'};
 const note=one('.note,.takeaway,.summary',current),txt=note?.textContent?.replace(/^(本部分小结|小结)\s*/,'');
 const tip=one('.tip-box p');tip.textContent=tips[file];
 if(txt&&txt.length<135&&!one('.katex',note))tip.textContent=txt;
 const pos=course.indexOf(lesson);
 one('[data-ui=prev] span').textContent=i>0?'上一节':pos>0?'上一讲':'课程目录';
 one('[data-ui=next] span').textContent=i+1<sections.length?'下一节':pos+1<course.length?'下一讲':'课程目录';
}
function syncCompare(){
 const pics=one('.compare-pics');if(!pics||!current)return;
 const compare=document.body.dataset.layout==='compare';
 pics.parentElement.hidden=!compare;aside.hidden=compare;one('.tip-box').hidden=compare;
 pics.replaceChildren();if(!compare)return;
 for(const a of all('a.source-image',current)){
  const clone=a.cloneNode(true);clone.removeAttribute('id');pics.append(clone);
  const p=document.createElement('p');p.textContent=one('img',a)?.alt||'';pics.append(p);
 }
 if(!pics.children.length)pics.innerHTML='<p>这节以推导或小结为主。可在资料库中对照原文。</p><a href="'+source(lesson.ch)+'">打开课件</a>';
 rail.scrollTop=0;
}
function readingAnchor(){
 if(!current||scrollY<20)return null;
 const line=bar.offsetHeight+60;
 const el=Array.from(current.children).find(x=>x.getBoundingClientRect().bottom>line&&x.getClientRects().length)||current;
 return {el,top:el.getBoundingClientRect().top};
}
function restoreAnchor(pos){
 cancelAnimationFrame(settlingFrame);
 if(!pos)return;
 let passes=3;
 function align(){
  if(!pos.el.getClientRects().length)return;
  const delta=pos.el.getBoundingClientRect().top-pos.top;
  if(Math.abs(delta)>.6)scrollTo({top:scrollY+delta,behavior:'instant'});
  if(--passes)settlingFrame=requestAnimationFrame(align);
 }
 align();
}
for(const event of ['pointerdown','keydown','wheel','touchstart'])addEventListener(event,()=>cancelAnimationFrame(settlingFrame),{passive:true});
function setLayout(mode,keep=true){
 if(!['read','compare','focus'].includes(mode))mode='read';
 const before=keep?readingAnchor():null;
 document.body.dataset.layout=mode;
 if(keep)store('layout',mode);syncCompare();
 if(keep)restoreAnchor(before);
}
function navStep(direction){
 const next=sections[sections.indexOf(current)+direction],c=course[course.indexOf(lesson)+direction];
 location.href=next?'#'+next.id:c?addr(c.file):'courses.html';
}
if(lesson&&one('.reader .lesson'))buildReader();


document.addEventListener('click',e=>{
 const b=e.target.closest('[data-ui]');if(!b)return;
 switch(b.dataset.ui){
  case 'settings':settings();break;
  case 'wrong':window.openWrongbook();break;
  case 'train':search(true);break;
  case 'search':search();break;
  case 'menu':drawer();break;
  case 'notebook':notebook();break;
  case 'close':modal.close();break;
  case 'note':editNote();break;
  case 'prev':navStep(-1);break;
  case 'next':navStep(1);break;
  case 'fav':{
    const k=itemKey();marks[k]=!marks[k];if(store('marks',marks))notify(marks[k]?'已收藏小节':'已取消收藏');refresh();break;
  }
  case 'done':{
    const k=file+'#'+b.closest('section').id;progress[k]=!progress[k];store('done',progress);refresh();break;
  }
  case 'layout':
   open('阅读设置','<div class="mode-list">'+[['read','图文上下阅读'],['compare','原图与讲解左右对照'],['focus','沉浸阅读']].map(([v,t])=>'<button data-mode="'+v+'" aria-pressed="'+(document.body.dataset.layout===v)+'">'+t+'</button>').join('')+'</div><p>窄屏下原图随正文排列。点击公式右侧按钮可复制 LaTeX。</p>'+btn('settings','settings','学习记录与设置'));
   all('[data-mode]',modal).forEach(el=>el.onclick=()=>{modal.close();setLayout(el.dataset.mode)});break;
  case 'recall':
   if(aside.hidden)setLayout('read');
   if(getComputedStyle(rail).position==='sticky'){rail.scrollTop=0;aside.querySelector('button,input')?.focus({preventScroll:true})}
   else{open('课后自测','<div class="self-area"></div>');one('.self-area').append(aside);modal.addEventListener('close',()=>rail.prepend(aside),{once:true})}
   break;
 }
});
document.addEventListener('keydown',e=>{
 if(!modal.open&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();search()}
});
if(!lesson)return;
if (location.hash && /-h\d+$/.test(location.hash)) requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());
for(const f of all('.lesson .math[data-tex]')){
 const row=document.createElement('div');row.className='formula-row';
 f.before(row);row.append(f);row.insertAdjacentHTML('beforeend',btn('copy','copy','复制 LaTeX',true));
 one('button',row).onclick=async()=>{
  try{await navigator.clipboard.writeText(f.dataset.tex);notify('公式已复制')}
  catch{open('复制公式','<textarea aria-label="公式源码" readonly></textarea>');one('textarea',modal).value=f.dataset.tex;one('textarea',modal).select()}
 };
}
const viewer=document.createElement('dialog');viewer.className='image-view';viewer.setAttribute('aria-label','原图查看器');
viewer.innerHTML='<div class="viewer-tools"><button aria-label="缩小">−</button><button>适应窗口</button><button aria-label="放大">＋</button><button>全屏</button><a download>下载原图</a><button>关闭</button></div><div class="zoom-plane"><img alt="" draggable="false"></div>';document.body.append(viewer);
const plane=one('.zoom-plane',viewer),image=one('img',viewer);
let scale=1,drag;
function resize(v){
 scale=Math.min(5,Math.max(.5,v));
 const w=Math.min(plane.clientWidth-16,(plane.clientHeight-16)*image.naturalWidth/image.naturalHeight);
 if(w>0)image.style.width=w*scale+'px';
}
const [minus,fit,plus,full,close]=all('button',viewer);
minus.onclick=()=>resize(scale/1.3);fit.onclick=()=>resize(1);plus.onclick=()=>resize(scale*1.3);
if(!viewer.requestFullscreen)full.hidden=true;
full.hidden=false;
full.onclick=()=>{viewer.classList.toggle('wide-image');full.textContent=viewer.classList.contains('wide-image')?'还原':'全屏';resize(scale)};
close.onclick=()=>viewer.close();
viewer.addEventListener('close',()=>{full.textContent='全屏';viewer.classList.remove('wide-image')});
viewer.onclick=e=>{if(e.target===viewer)viewer.close()};
plane.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,l:plane.scrollLeft,t:plane.scrollTop};plane.setPointerCapture(e.pointerId)});
plane.addEventListener('pointermove',e=>{if(!drag)return;plane.scrollLeft=drag.l+drag.x-e.clientX;plane.scrollTop=drag.t+drag.y-e.clientY});
plane.addEventListener('pointerup',e=>{if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)resize(scale===1?2:1);drag=null});
plane.onpointercancel=()=>drag=null;
plane.onwheel=e=>{if(e.ctrlKey){e.preventDefault();resize(scale*(e.deltaY<0?1.15:1/1.15))}};
document.addEventListener('click',e=>{
 const a=e.target.closest('a.source-image');
 if(!a||!one('img',a)||e.ctrlKey||e.metaKey||e.shiftKey||!viewer.showModal)return;
 e.preventDefault();viewer.showModal();image.onload=()=>{resize(1);plane.scrollTo(0,0)};
 image.alt=one('img',a)?.alt||'教材原图';image.src=a.href;one('a',viewer).href=a.href;
});
new ResizeObserver(()=>{if(viewer.open)resize(scale)}).observe(plane);
})();
