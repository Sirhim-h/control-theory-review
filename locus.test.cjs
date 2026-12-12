const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'dist',f),'utf8');
const parts=['locus','parameter','performance'];
const docs=parts.map(f=>read(f+'.html')).join('\n');
const charts=new Map([...docs.matchAll(/data-case="([^"]+)">.*?application\/json">(.*?)<\/script>/g)].map(m=>[m[1],JSON.parse(m[2])]));
test('第四章目录、课后题和原图',()=>{
 const env={window:{}};
 vm.runInNewContext(read('course-index.js'),env);
 const chapter=Array.from(env.window.controlCourse.filter(x=>x.ch===4),x=>[x.file,x.n]);
 assert.deepEqual(chapter,parts.map((f,i)=>[f,i+1]));
 assert.deepEqual([...docs.matchAll(/<h3>习题 4-(\d+)/g)].map(m=>Number(m[1])),Array.from({length:17},(_,i)=>i+1));
 const materials=vm.runInNewContext(read('resource-index.js').replace('export const resources =',''));
 const figures=[...docs.matchAll(/href="library.html\?file=([^&"]+)&amp;page=(\d+)"/g)];
 assert.equal(figures.length,38);
 for(const [,name] of figures)assert(materials.some(m=>m.name===decodeURIComponent(name)),name);
});
test('交互图的预设点、共轭性、临界稳定与分离',()=>{
 assert.equal(charts.size,25);
 for(const [k,{marks,g,points}] of charts){
   for(const [label,i] of marks){
     assert(g[i]>0);
     const row=points[i],right=Math.max(...row.map(([x])=>x));
     for(const [x,y] of row)assert(row.some(([u,v])=>Math.hypot(u-x,v+y)<1e-5),k);
     if(/^(临界稳定|过虚轴|纯虚根|过原点)$/.test(label))assert(Math.abs(right)<1e-5,k);
     if(/^(分离|汇合|重根|复重根|实轴重根|临界阻尼)$/.test(label))
       assert(row.some(([x,y],j)=>row.some(([u,v],l)=>j!==l&&Math.hypot(u-x,v-y)<1e-4)),k);
   }
 }
 for(const [key,critical] of [['classic',6],['exam04',6],['exam05',3],['10',150],['11',126],['17',8.5],['16b',22.75]]){
   const {marks,g}=charts.get(key);
   assert.equal(g[marks.find(([name])=>/临界稳定|过虚轴/.test(name))[1]],critical);
 }
});
test('随堂检查两套数值的公式',()=>{
 const src=read('recall.js'),katex=require('./dist/vendor/katex/katex.min.js');
 const bank=vm.runInNewContext(src.slice(src.indexOf('const questions'),src.indexOf('const records'))+'questions');
 const own=bank.filter(q=>parts.includes(q.lesson));
 assert.equal(own.length,9);
 for(const q of own)for(const v of q.variants)for(const t of [v.prompt,...v.hints,...v.steps]){
   assert(!t.includes('[['));
   assert.equal(t.split('$').length%2,1);
   t.split('$').forEach((tex,i)=>{if(i%2)katex.renderToString(tex,{throwOnError:true,strict:'ignore'})});
 }
});
