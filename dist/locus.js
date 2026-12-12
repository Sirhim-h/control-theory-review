(() => {
 const fmt = x => Math.abs(x)<1e-6 ? '0' : String(+x.toPrecision(6));
 function complex([x,y]) {
   if(Math.abs(y)<1e-6)return fmt(x);
   const real=Math.abs(x)<1e-6?'':fmt(x);
   return real+(y<0?'−':real?'+':'')+'j'+fmt(Math.abs(y));
 }
 for(const host of document.querySelectorAll('.rlab')){
  const {points,g,marks,lim,zeros,asym,var:v}=JSON.parse(host.querySelector('script').textContent);
  const [l,r,h]=lim, scale=Math.min(548/(r-l),356/(2*h)), X=x=>300+(x-(l+r)/2)*scale,Y=y=>202-y*scale;
  const id='clip-'+host.dataset.case;
  const line=(x,y,a,b,style='')=>'<line x1="'+X(x)+'" y1="'+Y(y)+'" x2="'+X(a)+'" y2="'+Y(b)+'" '+style+'/>';
  let svg='<svg viewBox="0 0 600 416" role="img" aria-label="'+host.querySelector('strong').textContent+'，蓝色箭头表示参数增加"><defs><clipPath id="'+id+'"><rect x="18" y="16" width="564" height="372"/></clipPath></defs>';
  const step=10**Math.floor(Math.log10(62/scale)),unit=[1,2,2.5,5,10].find(x=>x*step*scale>=59)*step;
  const tick=(x,y,t)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle">'+fmt(t)+'</text>';
  svg+='<g stroke="#dee6ef">';
  for(let i=-Math.ceil(600/scale/unit);i<=Math.ceil(600/scale/unit);i++){
   const n=unit*i;
   if(X(n)>21&&X(n)<578)svg+=line(n,186/scale,n,-186/scale)+tick(X(n),409,n);
   if(i&&Y(n)>30&&Y(n)<375)svg+=line(l,n,r,n)+tick(34,Y(n)-6,n);
  }
  svg+='</g><g stroke="#708399" stroke-width="1.5">'+line(l,0,r,0)+line(0,-186/scale,0,186/scale)+'</g><text x="559" y="189">σ</text><text x="'+(X(0)+9)+'" y="24">jω</text><g clip-path="url(#'+id+')">';
  for(const [c,a] of asym)svg+=line(c,0,c+900*Math.cos(a)/scale,900*Math.sin(a)/scale,'stroke="#a26925" stroke-width="2" stroke-dasharray="7 6"');
  if(host.dataset.case==='shift')svg+=line(-1,-h,-1,h,'stroke="#a26925" stroke-width="2" stroke-dasharray="5 5"');
  for(let j=0;j<points[0].length;j++){
    const xy=points.map(row=>[X(row[j][0]),Y(row[j][1])]);
    svg+='<polyline points="'+xy.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' ')+'" fill="none" stroke="#215ccc" stroke-width="3.2"/>';
    let [px,py]=xy[0],dist=0;
    for(const [x,y] of xy){
     dist+=Math.hypot(x-px,y-py);
     if(dist>(j===0?21:18)&&x>30&&x<570&&y>27&&y<377){
       svg+='<path d="M-8 -6L7 0L-8 6Z" fill="#215ccc" transform="translate('+x+' '+y+') rotate('+Math.atan2(y-py,x-px)*180/Math.PI+')"/>';
       dist=-80;
     }
     px=x;py=y;
    }
  }
  for(const [x,y] of points[0])svg+='<path transform="translate('+X(x)+' '+Y(y)+')" d="M-6 -6L6 6M6 -6L-6 6" stroke="#142745" stroke-width="3.5"/>';
  for(const [x,y] of zeros)svg+='<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="6" fill="white" stroke="#142745" stroke-width="3"/>';
  svg+='<g class="rl-live"></g></g></svg>';
  host.insertAdjacentHTML('beforeend',svg+'<div class="rl-guide">× 起点　○ 有限终点　蓝色箭头为增大方向　<span>● 当前根</span></div><label>'+v+'<input type="range" min="0" max="'+(g.length-1)+'" aria-label="改变参数 '+v+'"><b></b></label><div class="rl-keys"></div><output aria-live="polite"></output>');
  const slider=host.querySelector('input'), keys=host.querySelector('.rl-keys');
  for(const [title,i] of [['起点',0],...marks]){
    const b=document.createElement('button');b.type='button';b.textContent=title;b.value=i;
    b.onclick=()=>{slider.value=i;update()};keys.append(b);
  }
  function update(){
   const i=Number(slider.value),row=points[i],max=Math.max(...row.map(([x])=>x));
   host.querySelector('b').textContent=fmt(g[i]);
   slider.setAttribute('aria-valuetext',v+' = '+fmt(g[i]));
   for(const b of keys.children)b.setAttribute('aria-pressed',Number(b.value)===i);
   host.querySelector('.rl-live').innerHTML=row.map(([x,y])=>'<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="6.5" stroke="white" stroke-width="2" fill="#c53516"/>').join('');
   const state=!i?'参数为零时的起点':max>1e-6?'有右半平面根':max< -1e-6?'全部在左半平面':'最右侧根在虚轴上';
   host.querySelector('output').textContent=state+'　s = '+row.map(complex).join('，')+(row.some(([x,y])=>X(x)<18||X(x)>582||Y(y)<16||Y(y)>388)?'（部分根在图外）':'');
  }
  slider.value=marks[0][1];slider.oninput=update;update();
 }
})();
