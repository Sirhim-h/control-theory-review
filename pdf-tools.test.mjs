// Run locally using Node 22+ via node sites/control-review/pdf-tools.test.mjs.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import './dist/pdf-tools.js';
import { resources } from './dist/resource-index.js';
import * as pdfjs from './dist/vendor/pdf.min.mjs';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('./dist/vendor/pdf.worker.min.mjs', import.meta.url).href;
const tools = globalThis.reviewPdfTools;
const read = name => readFile(new URL('./dist/' + name,import.meta.url));
const html = String(await read('library.html'));
const js = String(await read('library.js'));
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert(ids.length === new Set(ids).size);
for (const [,id] of js.matchAll(/byId\('([^']+)'\)/g)) assert(ids.includes(id), id + ' is absent from HTML');
for (const id of ['x','y','w','h']) assert(ids.includes('crop-' + id));
assert.match(html,/href="pdf-tools.css"/);
assert.match(html,/id="select-pdfs"[^>]+multiple/);
assert.match(js,/params.get\('file'\)/);
assert.match(js,/params.get\('page'\)/);
assert.doesNotMatch(js,/\b(?:https?:\/\/|fetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket)\b/);

assert.equal(tools.pageNumber(null,100),1);
assert.equal(tools.pageNumber('22.7',100),22);
assert.equal(tools.pageNumber(119,100),100);
assert.equal(tools.pageNumber('-2',100),1);
assert.deepEqual(tools.pageBatch(23,100), [19,20,21,22,23,24]);
assert.deepEqual(tools.pageBatch(100,100), [97,98,99,100]);
assert.deepEqual(tools.pageBatch(1,1), [1]);
assert.deepEqual(tools.dragBox({x:.75,y:.5},{x:.25,y:.25}),{x:.25,y:.25,w:.5,h:.25});
assert.deepEqual(tools.dragBox({x:-.5,y:0},{x:2,y:5}),{x:0,y:0,w:1,h:1});
assert.equal(tools.imageName('教材.pdf',37,null),'教材_第37页_整页.png');
assert.equal(tools.imageName('A/B.pdf',8,{x:0,y:.25,w:.5,h:.75}),'A_B_第8页_局部_0-250-500-750.png');
assert.equal(await tools.digest(new TextEncoder().encode('abc')), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
const oversized = tools.outputPlan({width:50000,height:30000});
assert(oversized.width * oversized.height <= 16000000);
assert(oversized.width <= 8192);
const hashes = new Set();
for (const [name,num] of [['第3章  线性系统的时域分析.pdf',37], ['自动控制原理笔记.pdf',21], ['自动控制理论 课后习题.pdf',8], ['exam2005a.doc',3]]) {
  const file = resources.find(f => f.name === name);
  assert(file?.kind === 'pdf');
  const bytes = new Uint8Array(await read(file.url));
  const hash = await tools.digest(bytes);
  assert.equal(await tools.digest(bytes.slice()),hash);
  hashes.add(hash);
  const task = pdfjs.getDocument({data:bytes,isEvalSupported:false});
  try {
    const doc = await task.promise;
    const page = await doc.getPage(num);
    const view = page.getViewport({scale:1});
    const full = tools.outputPlan(view,null);
    const crop = tools.outputPlan(view,{x:.25,y:.25,w:.5,h:.5});
    assert(crop.width > 0 && crop.height > 0);
    assert(crop.width <= full.width && crop.height <= full.height);
    const [x,y] = view.convertToPdfPoint(view.width/4,view.height/4);
    const [left,top] = page.getViewport({scale:crop.scale}).convertToViewportPoint(x,y);
    assert(Math.abs(left + crop.transform[4]) < 1e-5 && Math.abs(top + crop.transform[5]) < 1e-5);
    console.log(name, num + '/' + doc.numPages, view.rotation + '°', full.width+'×'+full.height, crop.width+'×'+crop.height);
  } finally { await task.destroy(); }
}
assert.equal(hashes.size,4);
console.log('PDF module checks passed.');
