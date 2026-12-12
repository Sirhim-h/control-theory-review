(()=>{
 const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
 const rows=$$('.entries li'), filters=$$('.filter button'), query=$('#find');
 const groups={roots:"locus parameter performance",model:"mason",time:"first-order second-order routh steady feedforward"};
 const extras={locus:'4-1 4-2 4-3 4-4 180度 根轨迹增益 实轴段',parameter:'4-5 4-6 4-7 4-8 4-9 0度 正反馈 负反馈',performance:'4-10 4-11 4-12 4-13 4-14 4-15 4-16 4-17 阻尼比 临界稳定 临界阻尼',mason:'信号流程图 传递函数', 'first-order':'一阶系统 斜坡 加速度 3-1 3-2',steady:'3-20 3-21 静态误差 系统型别 动态误差 终值定理 加速度',feedforward:'3-22 3-23 给定补偿 扰动补偿 前馈 积分 复合控制', 'second-order':'3-5 3-6 速度反馈 阻尼比 超调量 PD',routh:'routh 劳斯表'};
 let group='all';
 function show(){
   const term=query.value.trim();
   const fullTextFiles=new Set(window.ControlStudy?.searchCourse(term,{limit:80}).map(hit=>hit.file)||[]);
   for(const row of rows){
     const k=row.dataset.topic;
     const topics=window.controlCourse?.find(c=>c.file===k)?.sections.flat(3).join('')||'';
     const fallback=(row.textContent+topics+(extras[k]||'')).toLowerCase().replace(/\s/g,'').includes(term.toLowerCase().replace(/\s/g,''));
     row.hidden=(group!=='all'&&!groups[group].split(' ').includes(k))||(term&&!fullTextFiles.has(k)&&!fallback)
   }
   $('#empty').hidden=rows.some(el=>!el.hidden);
 }
 filters.forEach(b=>b.onclick=()=>{filters.forEach(el=>el.setAttribute('aria-pressed',String(b===el)));group=b.dataset.group;show()});
 query.oninput=show;
 if(!$('.scene'))return;
 function header(){$('.header').classList.toggle('solid',scrollY>$('.scene').offsetHeight-90)}
 header();addEventListener('scroll',header,{passive:true});
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),btn=$('#motion'), cv=$('canvas'),ctx=cv.getContext('2d');
 cv.width=1672;cv.height=941;
 let tl;
 function draw(t){
   ctx.clearRect(0,0,1672,941);
   const e=155*Math.exp(-2.8*t)*(Math.cos(8*t)+.35*Math.sin(8*t));
   ctx.save();ctx.translate(920+e,757);ctx.scale(1,.2);
   ctx.strokeStyle='rgba(255,199,100,'+(1-Math.max(t-1.33,0)/.67)+')';
   ctx.lineWidth=3;ctx.shadowBlur=12;ctx.shadowColor='#ff8500';
   for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,0,68+i*30+Math.abs(e)*.3,0,2*Math.PI);ctx.stroke()}
   ctx.restore()
 }
 function play(){
  if(tl?.isActive()){tl.progress(1);return}
  btn.textContent='跳过动画';
  const s={t:0};
  tl=gsap.timeline({onComplete(){ctx.clearRect(0,0,1672,941);btn.textContent='重播动画'}});
  tl.from('.pitch > *',{y:20,opacity:0,stagger:.065,duration:.65,ease:'power3.out',clearProps:'transform,opacity'},0)
    .to(s,{t:2,duration:2,ease:'none',onUpdate(){draw(s.t)}},0);
 }
 if(window.gsap){
  btn.hidden=reduce.matches;btn.onclick=play;
  reduce.addEventListener('change',()=>{btn.hidden=reduce.matches;tl?.progress(1)});
  try{if(!reduce.matches&&!location.hash&&!sessionStorage.getItem('control-intro')){play();sessionStorage.setItem('control-intro','1')}}catch{}
 }
})();
