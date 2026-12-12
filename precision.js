/* 零初值。h、d、area 分别对应 1/D，s/D，1/(sD)，D=s²+2as+b。 */
function precisionKernel(a,b,t){
 const disc=a*a-b;
 let h,d;
 if(Math.abs(disc)<1e-10){
   h=t*Math.exp(-a*t);d=(1-a*t)*Math.exp(-a*t);
 }else if(disc<0){
   const w=Math.sqrt(-disc);
   h=Math.exp(-a*t)*Math.sin(w*t)/w;d=Math.exp(-a*t)*Math.cos(w*t)-a*h;
 }else{
   const r=Math.sqrt(disc),p=-a+r,q=-a-r;
   h=(Math.exp(p*t)-Math.exp(q*t))/(2*r);
   d=(p*Math.exp(p*t)-q*Math.exp(q*t))/(2*r);
 }
 return {h,d,area:(1-d-2*a*h)/b};
}
function precisionError(type,order,K,t,g=0){
 if(type===3){
   const {h,area}=precisionKernel(.5,K,t);
   return h+(1-K*g)*area;
 }
 if(type===2){
   const {h,d,area}=precisionKernel(K,K,t);
   return [d,h,area][order];
 }
 const p=type===0?K+1:K;
 const v=-Math.expm1(-p*t)/p, e=[Math.exp(-p*t),v,(t-v)/p][order];
 return type===0?([1,t,t*t/2][order]+K*e)/p:e;
}
for(const lab of document.querySelectorAll('.precision-lab')){
 const comp=lab.dataset.model==='feed';
 lab.innerHTML='<div class="precision-controls">'+(comp?
   '<label>补偿系数 b<input type="range" name="gain" min="0" max="1.5" step=".01" value=".25"></label>':
   '<label>系统型别<select name="type"><option>0 型</option><option selected>Ⅰ 型</option><option>Ⅱ 型</option></select></label><label>给定信号<select name="order"><option>阶跃</option><option selected>斜坡</option><option>抛物线</option></select></label>')+
   '<label>增益 K<input name="K" type="range" min="1" max="8" step=".25" value="2"></label><button type="button">重置</button></div><canvas height="260" role="img" aria-label="误差随时间变化曲线"></canvas><output aria-live="polite"></output>';
 const sel=s=>lab.querySelector(s),cv=sel('canvas'),ctx=cv.getContext('2d');
 function draw(){
  const W=cv.clientWidth,H=cv.clientHeight,ratio=Math.min(devicePixelRatio||1,2);
  if(W<100)return;
  cv.width=W*ratio;cv.height=H*ratio;ctx.scale(ratio,ratio);
  const K=+sel('[name=K]').value,kind=comp?3:sel('[name=type]').selectedIndex,order=comp?1:sel('[name=order]').selectedIndex,b=comp?+sel('[name=gain]').value:0;
  const duration=comp?14:10,n=480;
  const y=Array.from({length:n+1},(_,i)=>precisionError(kind,order,K,i*duration/n,b));
  const end=comp?1/K-b:order>kind?Infinity:order<kind?0:1/(K+(kind===0?1:0));
  const top=1.1*Math.max(.1,...y,isFinite(end)?end:0),bottom=1.1*Math.min(0,...y,isFinite(end)?end:0);
  const X=i=>47+(W-64)*i/n,Y=v=>H-32-(H-60)*(v-bottom)/(top-bottom);
  const line=(x1,y1,x2,y2,c)=>{ctx.beginPath();ctx.strokeStyle=c;ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()};
  ctx.fillStyle='#415365';ctx.font='12px system-ui';ctx.textAlign='left';ctx.fillText('e(t)',10,17);ctx.fillText('t / s',W-30,H-10);
  for(let i=0;i<=4;i++){
    const v=bottom+i*(top-bottom)/4;
    line(X(0),Y(v),X(n),Y(v),'#dfebeb');ctx.textAlign='right';ctx.fillText(v.toFixed(2),41,Y(v)+4);
  }
  ctx.textAlign='center';
  for(let i=0;i<=duration;i+=2){const x=X(i*n/duration);line(x,28,x,H-32,'#e2eaea');ctx.fillText(i,x,H-16)}
  line(X(0),Y(0),X(n),Y(0),'#8499a0');
  if(isFinite(end)){ctx.setLineDash([5,4]);ctx.lineWidth=2;line(X(0),Y(end),X(n),Y(end),'#13787a');ctx.setLineDash([])}
  ctx.strokeStyle='#c05419';ctx.lineWidth=2.6;ctx.beginPath();y.forEach((v,i)=>i===0?ctx.moveTo(X(i),Y(v)):ctx.lineTo(X(i),Y(v)));ctx.stroke();
  sel('output').textContent='K = '+K.toFixed(2)+(comp?'　b = '+b.toFixed(2):'')+'　e('+duration+' s) = '+y[n].toFixed(3)+'　'+(isFinite(end)?'理论终值（虚线） '+end.toFixed(3):'误差无界');
 }
 lab.addEventListener('input',draw);
 sel('button').onclick=()=>{lab.querySelectorAll('input').forEach(el=>el.value=el.defaultValue);lab.querySelectorAll('select').forEach(el=>el.selectedIndex=1);draw()};
 new ResizeObserver(draw).observe(lab);draw();
}
