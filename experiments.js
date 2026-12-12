(() => {
 'use strict';
 const $ = id => document.getElementById(id);
 const all = query => Array.from(document.querySelectorAll(query));
 const chart = $('lab-chart'), ctx = chart.getContext('2d');
 const ink='#435972', teal='#087981', warm='#c2571b', gray='#899daf', navy='#263f72', purple='#994756';
 const pi=Math.PI, critical=Math.sqrt(11), split=2/(3*Math.sqrt(3));
 const fmt=(x,n=2)=>(Math.abs(x)<.5*10**(-n)?0:x).toFixed(n).replace('-','−');
 const label=x=>String(+x.toFixed(3)).replace('-','−');
 const angle=x=>fmt(x,1)+'°', rad=x=>fmt(x,3)+' rad/s';
 const sample=(a,b,n,fn)=>Array.from({length:n+1},(_,i)=>fn(a+(b-a)*i/n));
 const plotLegend={
  time:[['阶跃响应',teal],['给定值 1',gray,'dash'],['首次峰值',warm,'dot']],
  root:[['根轨迹',teal],['开环极点 ×',navy],['闭环根',warm,'dot']],
  bode:[['精确曲线',teal],['幅频渐近线',navy,'dash'],['观察频率',warm,'dot']],
  nyquist:[['正频率',teal],['负频率',navy,'dash'],['临界点',purple,'dot'],['观察频率',warm,'dot']],
  pid:[['校正前',navy,'dash'],['校正后',teal],['给定值 1',gray,'dash']]
 };
 const pages={
  time:['第 3 章','二阶阶跃响应','保持自然角频率不变，从欠阻尼调到过阻尼，观察超调从何时消失。',['zeta','wn']],
  root:['补充实验','闭环根轨迹','移动增益，观察两个实根如何相遇、分开，再穿过虚轴。切换到两张频率图时保持同一个 K。',['gain']],
  bode:['补充实验','Bode 图','比较渐近线与精确曲线。把增益调到 60，检查 0 dB 与 −180° 两个交点是否对应同一频率。',['gain','freq']],
  nyquist:['补充实验','奈奎斯特曲线','从负频率沿箭头走向正频率，观察曲线与临界点 (−1, 0) 的相对位置。',['gain','freq']],
  pid:['补充实验','PID 校正前后','给同一个二阶对象输入单位阶跃。逐项改变比例、积分和微分，比较跟踪误差与超调。',['kp','ki','kd']]
 };
 const common=[['K = 24',{gain:24}],['临界 K = 60',{gain:60}],['K = 90',{gain:90}]];
 const presets={
  time:[['欠阻尼',{zeta:.5}],['临界阻尼',{zeta:1}],['过阻尼',{zeta:1.5}],['±2%',{band:.02}],['±5%',{band:.05}]],
  root:[['分离点',{gain:split}],...common],
  bode:[...common,['相位交越',{freq:Math.log10(critical)}]],
  nyquist:[...common,['负实轴交点',{freq:Math.log10(critical)}]],
  pid:[['P',{kp:4,ki:0,kd:0}],['PI',{kp:4,ki:3,kd:0}],['PD',{kp:4,ki:0,kd:1}],['PID',{kp:4,ki:3,kd:1}]]
 };
 const defaults={zeta:.5,wn:4,band:.05,gain:24,freq:0,kp:4,ki:3,kd:1}, state={...defaults};
 let mode='time',zoom=false,width=0,height=0,frame=0;
 const settings=all('.lab-control'), links=all('.lab-modes a');
 function schedule(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;refresh()});
 }
 for(const label of settings){
  const input=label.querySelector('input'),key=label.dataset.param;
  input.addEventListener('input',()=>{state[key]=+input.value;schedule()});
 }
 function set(values){
  Object.assign(state,values);
  for(const [k,v] of Object.entries(values))if($('lab-'+k))$('lab-'+k).value=v;
  schedule();
 }
 $('lab-reset').addEventListener('click',()=>{
  if(mode==='nyquist')zoom=false;if(mode==='time')state.band=defaults.band;
  set(Object.fromEntries(pages[mode][3].map(key=>[key,defaults[key]])));
 });
 $('lab-zoom').addEventListener('click',()=>{zoom=!zoom;schedule()});
 function activate(){
  const name=location.hash.slice(1);
  mode=Object.hasOwn(pages,name)?name:'time';
  const [topic,title,desc,params]=pages[mode];
  document.querySelector('.lab-shell').dataset.active=mode;
  document.title=title+' · 交互实验';
  $('lab-topic').textContent=topic;
  $('lab-heading').textContent=title;
  $('lab-intro').textContent=desc;
  chart.setAttribute('aria-label',title+'，参数和计算结果见当前读数');
  for(const a of links){
   if(a.hash==='#'+mode)a.setAttribute('aria-current','location');
   else a.removeAttribute('aria-current');
  }
  const model=mode==='time'||mode==='pid'?mode:'loop';
  for(const el of all('.lab-work [data-model]'))el.hidden=el.dataset.model!==model;
  for(const label of settings)label.hidden=!params.includes(label.dataset.param);
  $('lab-log-note').hidden=!params.includes('freq');
  $('lab-zoom').hidden=mode!=='nyquist';
  const buttons=document.querySelector('.lab-presets');
  buttons.replaceChildren();
  for(const [title,values] of presets[mode]){
   const button=document.createElement('button');
   button.type='button';button.textContent=title;
   button.addEventListener('click',()=>set(values));
   buttons.append(button);
  }
  $('lab-legend').innerHTML=plotLegend[mode].map(([s,color,shape])=>'<span><i class="'+(shape||'')+'" style="color:'+color+'"></i>'+s+'</span>').join('');
  document.querySelector('.lab-guide details').open=false;
  schedule();
 }
 function readings(rows,hint){
  const dl=$('lab-readout');
  dl.replaceChildren();
  for(const [key,value,danger] of rows){
   const row=document.createElement('div'),term=document.createElement('dt'),v=document.createElement('dd');
   term.textContent=key;v.textContent=value;
   if(danger)v.className='unsafe';
   row.append(term,v);dl.append(row);
  }
  $('lab-takeaway').textContent=hint;
 }
 function prepare(){
  const ratio=Math.min(window.devicePixelRatio||1,2);
  width=chart.clientWidth;height=chart.clientHeight;
  if(!width||!height)return false;
  chart.width=Math.round(width*ratio);chart.height=Math.round(height*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.font=(width<420?'11':'12.5')+'px Satoshi, "Microsoft YaHei", system-ui, sans-serif';
  ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineCap='round';
  return true;
 }
 function text(value,x,y,align='left',color=ink){
  ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(value,x,y);
 }
 function stroke(x1,y1,x2,y2,color,lw=1,dash=[]){
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;
  ctx.lineWidth=lw;ctx.setLineDash(dash);ctx.stroke();
 }
 function grid(xmin,xmax,ymin,ymax,xticks,yticks,xname,yname,opts={}){
  const top=(opts.top||0)+23,bottom=(opts.bottom||height)-34;
  let left=width<380?42:49,right=width-17;
  let upper=top,lower=bottom;
  if(opts.square){
   const scale=Math.min((right-left)/(xmax-xmin),(lower-upper)/(ymax-ymin));
   const dx=(right-left-(xmax-xmin)*scale)/2,dy=(lower-upper-(ymax-ymin)*scale)/2;
   left+=dx;right-=dx;upper+=dy;lower-=dy;
  }
  const X=x=>left+(x-xmin)*(right-left)/(xmax-xmin),Y=y=>lower-(y-ymin)*(lower-upper)/(ymax-ymin);
  text(yname,left,upper-12);text(xname,right,lower+27,'right');
  for(const x of xticks){
   const labelText=opts.log?label(10**x):label(x);
   stroke(X(x),upper,X(x),lower,x===0&&!opts.log?'#a6b5c6':'#e1e9ee');
   text(labelText,Math.min(width-ctx.measureText(labelText).width/2-1,X(x)),lower+12,'center');
  }
  for(const y of yticks){
   stroke(left,Y(y),right,Y(y),y===0?'#a6b5c6':'#e1e9ee');
   text(label(y),left-7,Y(y),'right');
  }
  function clip(fn){
   ctx.save();ctx.beginPath();ctx.rect(left,upper,right-left,lower-upper);ctx.clip();fn();ctx.restore();
  }
  function curve(points,color=teal,dash=[],lw=2.25){
   clip(()=>{
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.setLineDash(dash);
    points.forEach(([x,y],i)=>i?ctx.lineTo(X(x),Y(y)):ctx.moveTo(X(x),Y(y)));
    ctx.stroke();
   });
  }
  function dot(x,y,color=warm,r=4){
   if(x<xmin||x>xmax||y<ymin||y>ymax)return;
   ctx.beginPath();ctx.arc(X(x),Y(y),r,0,2*pi);ctx.fillStyle=color;ctx.fill();
   ctx.lineWidth=1.5;ctx.setLineDash([]);ctx.strokeStyle='white';ctx.stroke();
  }
  const vertical=(x,color=gray)=>curve([[x,ymin],[x,ymax]],color,[4,4],1.2);
  const horizontal=(y,color=gray)=>curve([[xmin,y],[xmax,y]],color,[5,4],1.3);
  return {X,Y,curve,dot,clip,vertical,horizontal};
 }
 function step(z,w,t){
  const v=w*t;
  if(z===1)return 1-(1+v)*Math.exp(-v);
  if(z<1){
   const d=Math.sqrt(1-z*z);
   return 1-Math.exp(-z*v)*(Math.cos(d*v)+z*Math.sin(d*v)/d);
  }
  const d=Math.sqrt(z*z-1);
  return 1-((z+d)*Math.exp((-z+d)*v)-(z-d)*Math.exp((-z-d)*v))/(2*d);
 }
 // The absolute error is monotone from the last outside extremum to its next zero.
 function timeMetrics(z,w,band){
  const d=Math.sqrt(Math.abs(1-z*z)),r=-z*w;
  const roots=z<1?fmt(r)+' ± j'+fmt(d*w):z===1?fmt(-w)+'（重根）':fmt(r+w*d)+'，'+fmt(r-w*d);
  if(z===0)return {roots,settling:Infinity,rise:Infinity};
  let lo=0,hi=1/w,rise=Infinity;
  if(z<1){
   const tp=pi/(w*d);
   const n=Math.max(0,Math.ceil(-Math.log(band)/(z*w*tp)-1e-12)-1);
   rise=(pi-Math.acos(z))/(w*d);lo=tp*n;hi=lo+rise;
  }else while(1-step(z,w,hi)>band)hi*=2;
  for(let i=0;i<64;i++){
   const mid=(lo+hi)/2;
   if(Math.abs(1-step(z,w,mid))>band)lo=mid;else hi=mid;
  }
  return {roots,settling:hi,rise};
 }
 function drawTime(){
  const {zeta:z,wn:w,band}=state,undamped=z===0;
  const {roots,settling,rise}=timeMetrics(z,w,band);
  const graph=grid(0,8,0,2.1,[0,1,2,3,4,5,6,7,8],[0,.5,1,1.5,2],'时间 t / s','输出 c(t)');
  const {X,Y}=graph;
  ctx.fillStyle='#dff3ee';ctx.fillRect(X(0),Y(1+band),X(8)-X(0),Y(1-band)-Y(1+band));
  graph.horizontal(1);
  graph.curve(sample(0,8,1000,t=>[t,step(z,w,t)]));
  const tp=z<1?pi/(w*Math.sqrt(1-z*z)):Infinity;
  if(tp<=8)graph.dot(tp,step(z,w,tp));
  const stateName=undamped?'无阻尼':z<1?'欠阻尼':z===1?'临界阻尼':'过阻尼';
  const overshoot=z<1?100*Math.exp(-z*w*tp):0;
  readings([['响应类型',stateName],['稳态终值',undamped?'不存在':'1',undamped],['超调量',undamped?'无定义':fmt(overshoot)+'%'],['首次峰值时刻',isFinite(tp)?fmt(tp,3)+' s':'无峰值'],['振荡角频率',z<1?rad(w*Math.sqrt(1-z*z)):'无振荡'],['上升时间（首次到达）',isFinite(rise)?fmt(rise)+' s':undamped?'无终值':'无有限值'],['调节时间 ±'+(100*band)+'%',isFinite(settling)?fmt(settling)+' s':'不收敛'],['闭环极点 / s⁻¹',roots]],
   undamped?'没有耗散，响应一直在 0 和 2 之间振荡。它会经过给定值许多次，却没有稳态终值。':z<1?'浅色区域表示给定值的 ±'+(band*100)+'%。在阻尼比不变时提高自然角频率，峰值会提前，超调量保持不变。'+(tp>8?'当前首次峰值超出图示 8 秒。':''):z===1?'临界阻尼的两个极点重合。此时输出单调升高，刚好进入无超调的范围。':'两个极点都是负实数。保持自然角频率不变并继续增大阻尼比，靠近原点的极点衰减更慢，最后一段会拖长。');
 }
 // The real root of x^3 - x = K on [1,∞) determines the other two roots.
 function poles(k){
  const t=k/split;
  const x=k===split?2/Math.sqrt(3):2/Math.sqrt(3)*(t<=1?Math.cos(Math.acos(t)/3):Math.cosh(Math.acosh(t)/3));
  const disc=k===split?0:4-3*x*x;
  const a=Math.sqrt(Math.max(0,disc))/2,b=Math.sqrt(Math.max(0,-disc))/2;
  return [[-2-x,0],[-2+x/2+a,b],[-2+x/2-a,-b]];
 }
 const tracks=sample(0,1,1200,v=>poles(360*v**3));
 const splitIndex=tracks.findIndex(roots=>roots[1][1]>0);
 tracks.splice(splitIndex,0,poles(split));
 const branches=[0,1,2].map(i=>tracks.map(roots=>roots[i]));
 const status=k=>k<60?'渐近稳定':k===60?'临界稳定':'不稳定';
 function drawRoot(){
  const k=state.gain,roots=poles(k);
  const graph=grid(-8,2,-5,5,[-8,-6,-4,-2,0,2],[-4,-2,0,2,4],'实部 σ / s⁻¹','虚部 jω / (rad/s)',{square:true});
  const {X,Y}=graph;
  ctx.fillStyle='#fff3ec';ctx.fillRect(X(0),Y(5),X(2)-X(0),Y(-5)-Y(5));
  graph.vertical(0,gray);
  for(const track of branches){
   graph.curve(track);
   graph.clip(()=>{
    for(const kArrow of [0.2,42,115]){
     const i=tracks.findIndex(roots=>roots[0][0]<=poles(kArrow)[0][0]);
     const [x,y]=track[i],[x0,y0]=track[i-1];
     arrow(graph,{x:x0,y:y0},{x,y},teal);
    }
   });
  }
  for(const x of [-3,-2,-1]){
   stroke(X(x)-4,Y(0)-4,X(x)+4,Y(0)+4,navy,2);
   stroke(X(x)-4,Y(0)+4,X(x)+4,Y(0)-4,navy,2);
  }
  for(const p of roots)graph.dot(p[0],p[1],warm,5.2);
  const sr=roots[1][0],si=roots[1][1];
  readings([['闭环状态',status(k),k>=60],['实根',fmt(roots[0][0],4)],['其余两根',si?fmt(sr,4)+' ± j'+fmt(si,4):fmt(sr,4)+'，'+fmt(roots[2][0],4)],['右根数',k>60?'2 个':'0 个'],['分离增益',fmt(split,5)],['临界增益','60']],
   k===split?'两个实根刚好重合，对应同一橙点。再提高增益，两个点将沿共轭分支离开实轴。':k<split?'三个闭环根都在负实轴上。逐步提高 K，靠近原点的两个根将相向运动。':k<60?'一条分支沿负实轴向左移动，另两条是共轭复根。它们仍在虚轴左边，所以自然响应会衰减。':k===60?'一对根正好落在 ±j√11，另一个实根为 −6。这个增益下，频率曲线同时通过临界点。':'浅橙区域是右半平面。两个根的实部为正，振荡会逐渐放大。');
 }
 function frequency(k,w){
  const a=6-6*w*w,b=11*w-w**3,q=k/(a*a+b*b);
  return {x:q*a,y:-q*b,db:20*Math.log10(k/Math.hypot(a,b)),phase:-[1,2,3].reduce((s,p)=>s+Math.atan(w/p),0)*180/pi};
 }
 function crossing(k){
  if(k<=6)return null;
  let lo=0,hi=10;
  for(let n=0;n<60;n++){
   const mid=(lo+hi)/2;
   if(frequency(k,mid).db>0)lo=mid;
   else hi=mid;
  }
  return (lo+hi)/2;
 }
 function asymptote(k,w){
  return 20*Math.log10(k/6)-[1,2,3].reduce((v,p)=>v+20*Math.max(0,Math.log10(w/p)),0);
 }
 function drawBode(){
  const k=state.gain,w=10**state.freq,f=frequency(k,w),wc=crossing(k);
  const base=[-2,2],ticks=[-2,-1,0,1,2];
  const g1=grid(...base,-170,40,ticks,[-160,-120,-80,-40,0,40],'ω / (rad/s)','幅值 / dB',{log:true,bottom:height*.5-2});
  const g2=grid(...base,-270,0,ticks,[-270,-180,-90,0],'ω / (rad/s)','相角 / °',{log:true,top:height*.5+6});
  const values=sample(-2,2,500,x=>[x,frequency(k,10**x)]);
  g1.horizontal(0,gray);g2.horizontal(-180,gray);
  g1.curve(values.map(([x])=>[x,asymptote(k,10**x)]),navy,[6,4],1.6);
  g1.curve(values.map(([x,y])=>[x,y.db]));
  g2.curve(values.map(([x,y])=>[x,y.phase]));
  for(const g of [g1,g2])g.vertical(state.freq,warm);
  if(wc)g1.dot(Math.log10(wc),0,navy,4.4);
  g2.dot(Math.log10(critical),-180,navy,4.4);
  g1.dot(state.freq,f.db);g2.dot(state.freq,f.phase);
  let estimated=null;
  if(k>6){
   let lo=1,hi=10;
   for(let i=0;i<45;i++){
    const mid=(lo+hi)/2;
    if(asymptote(k,mid)>0)lo=mid;
    else hi=mid;
   }
   estimated=(lo+hi)/2;
  }
  const margin=wc?180+frequency(k,wc).phase:null;
  readings([['闭环状态',status(k),k>=60],['当前幅值',fmt(f.db)+' dB'],['当前相角',angle(f.phase)],['精确 ωc',wc?rad(wc):k===6?'仅零频':'无交点'],['渐近法 ωc',estimated?fmt(estimated,1)+' rad/s':k===6?'低频整段':'无交点'],['相角裕度',wc?angle(margin):'不适用',k>=60],['幅值裕度',fmt(20*Math.log10(60/k))+' dB',k>=60]],
   k<=6?'低频增益 K/6 不超过 1，正频率上没有精确的 0 dB 穿越点。不能用相角裕度代替稳定性判定。':k===60?'精确幅频线在 √11 rad/s 穿过 0 dB，恰好也是相角达到 −180° 的频率。此时相角裕度和以 dB 表示的幅值裕度都为零。':'蓝色圆点分别标记精确的 0 dB 交点和 −180° 交点。幅频渐近线在 1、2、3 rad/s 依次折转，读出的穿越频率只能当作估计。'+(k>60?'当前相角裕度为负，闭环不稳定。':'当前相角裕度为正，闭环稳定。'));
 }
 function arrow(g,p,q,color){
  const angle=Math.atan2(g.Y(q.y)-g.Y(p.y),g.X(q.x)-g.X(p.x));
  for(const offset of [-.55,.55]){
   stroke(g.X(q.x),g.Y(q.y),g.X(q.x)-8*Math.cos(angle+offset),g.Y(q.y)-8*Math.sin(angle+offset),color,1.9);
  }
 }
 function drawNyquist(){
  const k=state.gain,w=10**state.freq,f=frequency(k,w);
  const button=$('lab-zoom');
  button.setAttribute('aria-pressed',String(zoom));button.textContent=zoom?'显示完整曲线':'放大临界点附近';
  const unit=k<=12?.5:k<=24?1:k<=60?2.5:5;
  const g=zoom
   ?grid(-2.3,.3,-1.2,1.2,[-2,-1.5,-1,-.5,0],[-1,-.5,0,.5,1],'实部 Re','虚部 Im',{square:true})
   :grid(-2.6*unit,4.4*unit,-3.6*unit,3.6*unit,[-2,-1,0,1,2,3,4].map(x=>unit*x),[-3,-2,-1,0,1,2,3].map(x=>unit*x),'实部 Re','虚部 Im',{square:true});
  // Sample tan(θ) so every positive frequency, including the ∞ limit, is covered.
  const values=sample(0,pi/2,1000,t=>t===pi/2?{x:0,y:0}:frequency(k,Math.tan(t)));
  g.curve(values.map(({x,y})=>[x,-y]),navy,[6,4],1.8);
  g.curve(values.map(({x,y})=>[x,y]));
  g.clip(()=>{
   const freq=zoom?2.8:.85;
   arrow(g,frequency(k,freq-.01),frequency(k,freq),teal);
   arrow(g,frequency(k,-freq-.01),frequency(k,-freq),navy);
  });
  g.dot(-1,0,purple,5.8);
  text('−1',g.X(-1)-7,g.Y(0)-14,'right',purple);
  g.dot(f.x,f.y,warm,4.5);
  const outside=zoom&&(f.x< -2.3||f.x>.3||Math.abs(f.y)>1.2);
  const loops=k===60?'经过临界点':k>60?'2 圈':'0 圈';
  readings([['闭环状态',status(k),k>=60],['当前实部',fmt(f.x,4)],['当前虚部',fmt(f.y,4)],['实轴交点',fmt(-k/60,4)],['对应角频率',rad(critical)],['顺时针包围',loops,k>=60],['闭环右根',k>60?'2 个':'0 个']],
   (outside?'当前观察点在放大范围之外。':'')+(k===60?'曲线恰好通过 (−1, 0)，这时不能直接数包围圈数。代入特征方程得到一对虚轴根。':k<60?'负实轴交点在 −1 右侧。完整曲线没有包围临界点，开环也没有右根，所以闭环稳定。':'负实轴交点移到 −1 左侧。正、负两支合起来顺时针包围临界点两圈，闭环有两个右根。'));
 }
 // Companion realization for y = Kd q'' + Kp q' + Ki q, integrated at constant input 1.
 function stepPid(kp,ki,kd){
  const dt=.002, points=[];
  let q=0,v=0,a=0,peak=0;
  const derivative=(q,v,a)=>1-(3+kd)*a-(2+kp)*v-ki*q;
  for(let i=0;i<=6000;i++){
   const y=kd*a+kp*v+ki*q;
   peak=Math.max(peak,y);
   if(i%4===0)points.push([i*dt,y]);
   const h=dt/2;
   const k1=derivative(q,v,a),v2=v+h*a,a2=a+h*k1;
   const k2=derivative(q+h*v,v2,a2),v3=v+h*a2,a3=a+h*k2;
   const k3=derivative(q+h*v2,v3,a3),v4=v+dt*a3,a4=a+dt*k3;
   const k4=derivative(q+dt*v3,v4,a4);
   q+=dt*(v+2*v2+2*v3+v4)/6;
   v+=dt*(a+2*a2+2*a3+a4)/6;
   a+=dt*(k1+2*k2+2*k3+k4)/6;
  }
  const final=ki>0?1:kp/(2+kp);
  let out=points.length-1;
  while(out>=0&&Math.abs(points[out][1]-final)<=.05*final)out--;
  const ts=out<points.length-1?points[out+1][0]:null;
  return {points,peak,final,ts,error:1-final,overshoot:100*Math.max(0,peak-final)/final};
 }
 const baseline=stepPid(1,0,0);
 function drawPid(){
  const {kp,ki,kd}=state,after=stepPid(kp,ki,kd);
  const ymax=Math.max(1.25,Math.ceil((after.peak+.04)*4)/4);
  const ticks=sample(0,ymax*4,ymax*4,i=>i/4);
  const g=grid(0,12,0,ymax,[0,2,4,6,8,10,12],ticks,'时间 t / s','输出 c(t)');
  g.horizontal(1);
  g.curve(baseline.points,navy,[6,4],2);
  g.curve(after.points);
  const tsLabel=n=>n===null?'未入带':fmt(n)+' s';
  const comparison=(v,unit='',precision=3)=>fmt(baseline[v],precision)+unit+' → '+fmt(after[v],precision)+unit;
  const type=ki?(kd?'PID':'PI'):(kd?'PD':'P');
  readings([['控制方式',type],['稳态终值',comparison('final')],['稳态误差',comparison('error')],['12 s 内最大值',comparison('peak')],['12 s 内超调量',comparison('overshoot','%',1)],['5% 调节时间估计',tsLabel(baseline.ts)+' → '+tsLabel(after.ts)]],
   '箭头左侧为校正前，右侧为校正后。调节时间以各自终值为中心，在 12 秒窗口内以 0.008 秒间隔读最后一次入带，窗口外未判定。'+(ki?'积分作用能消除本模型的阶跃稳态误差，积分较弱时 12 秒内可能还未到达终值。':'没有积分时，增大比例系数能减小稳态误差，有限比例增益仍有偏差。')+(kd?'微分项改变了动态过程，理想微分对阶跃的瞬间冲击未在输出图中单独绘制。':'试试保持比例和积分不变，加入少量微分观察上升过程。'));
 }
 function refresh(){
  for(const entry of settings){
   const key=entry.dataset.param,v=state[key];
   const formatted=key==='freq'?rad(10**v):key==='wn'?fmt(v,1)+' rad/s':key==='gain'&&v===split?fmt(v,5):fmt(v,key==='zeta'||key==='gain'?2:1);
   entry.querySelector('output').textContent=formatted;
   entry.querySelector('input').setAttribute('aria-valuetext',formatted);
  }
  all('.lab-presets button').forEach((button,i)=>{
   const selected=Object.entries(presets[mode][i][1]).every(([key,value])=>state[key]===value);
   button.setAttribute('aria-pressed',String(selected));
  });
  if(!prepare())return;
  ({time:drawTime,root:drawRoot,bode:drawBode,nyquist:drawNyquist,pid:drawPid})[mode]();
 }
 addEventListener('hashchange',activate);
 addEventListener('resize',schedule);
 if(window.ResizeObserver)new ResizeObserver(schedule).observe(chart);
 if(document.fonts)document.fonts.ready.then(schedule);
 activate();
})();
