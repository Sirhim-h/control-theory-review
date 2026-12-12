const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'dist/experiments.js'),'utf8');
const start=source.indexOf('function poles(k){');
assert.ok(start>=0,'poles function must remain testable');
let end=start,depth=0;
for(;end<source.length;end++){
  if(source[end]==='{')depth++;
  if(source[end]==='}'&&--depth===0){end++;break;}
}
const block=source.slice(start,end);
const poles=vm.runInNewContext(block+'\npoles;',{Math,pi:Math.PI,split:2/(3*Math.sqrt(3))});

function residual(root,gain){
  const [s,w]=root;
  const real=s**3-3*s*w*w+6*(s*s-w*w)+11*s+6+gain;
  const imag=3*s*s*w-w**3+12*s*w+11*w;
  return Math.hypot(real,imag);
}

test('根轨迹低增益分支从三个开环极点准确出发',()=>{
  const roots=Array.from(poles(0),([real])=>Number(real.toFixed(8)));
  assert.deepEqual(roots,[-3,-2,-1]);
});

test('根轨迹各段均满足闭环特征方程且覆盖临界点',()=>{
  const split=2/(3*Math.sqrt(3));
  for(const gain of [0,split/2,split,0.5,1,24,60,90,360]){
    const roots=poles(gain);
    assert.equal(roots.length,3);
    for(const root of roots)assert.ok(residual(root,gain)<1e-9,`K=${gain}, root=${root}`);
  }
  const critical=poles(60).map(([real,imag])=>[Number(real.toFixed(6)),Number(imag.toFixed(6))]);
  assert.ok(critical.some(([real,imag])=>Math.abs(real)<2e-6&&Math.abs(imag-Math.sqrt(11))<2e-6));
});
