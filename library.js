import { resources } from './resource-index.js';
import './pdf-tools.js';

const tools = globalThis.reviewPdfTools;
const byId = id => document.getElementById(id);
const list = byId('resource-list'), search = byId('resource-search');
const title = byId('preview-title'), path = byId('resource-path'), status = byId('resource-status');
const preview = byId('preview-content'), toolbar = byId('pdf-toolbar'), surface = byId('pdf-surface');
const pageInput = byId('pdf-page'), previous = byId('pdf-prev'), next = byId('pdf-next');
const canvas = byId('pdf-canvas'), paper = byId('pdf-paper');
const cropButton = byId('pdf-crop'), selectionMark = byId('crop-mark');
const thumbButton = byId('show-pages'), thumbPanel = byId('pdf-pages');
const exportButton = byId('pdf-export'), dialog = byId('png-preview');
const chooseButton = byId('choose-local'), input = byId('select-pdfs'), importStatus = byId('import-status');
const preferredOrder = [tools.group, '考点和重点', '教材与课程总览', '往年考题', '课件', '笔记', '知识结构归纳', '课程设计-大作业', '自动控制原理'];
const temporary = new Map();
const choicesByButton = new WeakMap();
let locals = [];
let active, library, documentTask, documentFile, renderTask, localUrl;
let documentId = 0, renderId = 0, currentPage = 1;
let thumbId = 0, thumbTask, thumbBatch = [];
let pngId = 0, pngTask, pngUrl;
let drag, crop, importing = false;

async function pdfjs() {
  library ??= await import('./vendor/pdf.min.mjs');
  library.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;
  return library;
}

function setLink(link, url, download) {
  link.hidden = !url;
  if (!url) {
    link.removeAttribute('href');
    return;
  }
  link.href = url;
  if (download) link.download = download;
}

function updateUrl(page) {
  const url = new URL(location.href);
  for (const key of ['file','local','page']) url.searchParams.delete(key);
  if (active?.id) url.searchParams.set('local', active.id);
  else if (active) url.searchParams.set('file', active.name);
  if (page) url.searchParams.set('page', page);
  if (url.hash === '#file-shelf') url.hash = '';
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}

function buttonFor(file, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'file-choice';
  choicesByButton.set(button,file);
  button.setAttribute('aria-pressed', String(file === active));
  button.textContent = label || file.name;
  const format = document.createElement('small');
  format.textContent = file.extension + (file.id ? ' · ' + file.pages + ' 页' + (temporary.has(file.id) ? ' · 临时' : '') : '');
  button.append(format);
  button.addEventListener('click', () => selectFile(file, 1, true));
  return button;
}

function renderList() {
  const query = search.value.trim().toLocaleLowerCase('zh-CN');
  const groups = new Map(preferredOrder.map(group => [group, []]));
  let matches = 0;
  for (const file of [...locals,...resources]) {
    if (!file.path.toLocaleLowerCase('zh-CN').includes(query)) continue;
    if (!groups.has(file.group)) groups.set(file.group, []);
    groups.get(file.group).push(file);
    matches++;
  }
  byId('file-count').textContent = query ? '找到 ' + matches + ' 份资料' : '共 ' + matches + ' 份资料';
  const fragment = document.createDocumentFragment();
  for (const [group, records] of groups) {
    if (!records.length) continue;
    const folder = document.createElement('details');
    folder.className = 'folder';
    folder.open = Boolean(query) || group === active?.group || group === tools.group || group === '考点和重点';
    const summary = document.createElement('summary');
    summary.textContent = group + ' · ' + records.length;
    const files = document.createElement('ul');
    for (const file of records) {
      const row = document.createElement('li');
      row.append(buttonFor(file));
      files.append(row);
    }
    folder.append(summary, files);
    fragment.append(folder);
  }
  if (!matches) fragment.append('没有找到资料，请换个关键词。');
  list.replaceChildren(fragment);
}

function welcome() {
  title.textContent = '文件预览';
  status.textContent = '从资料目录选择文件，或从这里开始。';
  preview.className = 'quick-files';
  const choices = [['自动控制原理笔记.pdf','手写笔记'],['第3章  线性系统的时域分析.pdf','第三章课件'],['自动控制理论 课后习题.pdf','教材课后习题']];
  for (const [name,label] of choices) {
    const file = resources.find(f => f.name === name);
    if (file) preview.append(buttonFor(file,label));
  }
}

function cancelThumbnails() {
  thumbId++;
  thumbTask?.cancel();
  thumbTask = null;
  thumbBatch = [];
  byId('thumb-grid').replaceChildren();
}

function clearPng() {
  pngId++;
  pngTask?.cancel();
  pngTask = null;
  if (pngUrl) URL.revokeObjectURL(pngUrl);
  pngUrl = null;
  byId('png-image').removeAttribute('src');
  byId('png-image').hidden = true;
  setLink(byId('png-download'), null);
}

function stopPreview() {
  renderId++;
  renderTask?.cancel();
  renderTask = null;
  documentFile = null;
  if (dialog.open) dialog.close();
  clearPng();
  cancelThumbnails();
  thumbButton.setAttribute('aria-expanded','false');
  thumbPanel.hidden = true;
  setCrop(null);
  documentTask?.destroy().catch(() => {});
  documentTask = null;
  if (localUrl) URL.revokeObjectURL(localUrl);
  localUrl = null;
  toolbar.hidden = surface.hidden = path.hidden = byId('remove-local').hidden = true;
  canvas.width = canvas.height = 0;
  preview.replaceChildren();
  preview.className = '';
  setLink(byId('open-preview'), null);
  setLink(byId('download-original'), null);
}

async function selectFile(file, page = 1, userAction = false) {
  const id = ++documentId;
  stopPreview();
  active = file;
  if (userAction) {
    for (const button of list.querySelectorAll('.file-choice')) {
      const chosen = choicesByButton.get(button) === file;
      button.setAttribute('aria-pressed', String(chosen));
      if (chosen) button.closest('details').open = true;
    }
  }
  if (!file) {
    updateUrl();
    welcome();
    return;
  }
  title.textContent = file.name;
  path.hidden = false;
  path.textContent = file.path;
  status.textContent = '';
  byId('remove-local').hidden = !file.id;
  if (userAction && window.matchMedia('(max-width: 800px)').matches) {
    title.focus({preventScroll:true});
    title.scrollIntoView({block:'start'});
  }
  updateUrl(file.kind === 'pdf' && Number.isSafeInteger(Number(page)) && Number(page)>0 ? page : null);
  if (file.kind === 'pdf') {
    status.textContent = '正在打开 PDF…';
    try {
      let url = file.url;
      if (file.id) {
        const blob = temporary.get(file.id) || await tools.read(file.id);
        if (id !== documentId) return;
        if (!blob) throw new Error('本地文件不存在');
        localUrl = URL.createObjectURL(blob);
        url = localUrl;
      }
      setLink(byId('open-preview'), url);
      setLink(byId('download-original'), file.id ? url : file.original, file.name);
      const pdf = await pdfjs();
      if (id !== documentId) return;
      documentTask = pdf.getDocument({ url, isEvalSupported: false });
      const loaded = await documentTask.promise;
      if (id !== documentId) return;
      documentFile = loaded;
      byId('pdf-total').textContent = ' / ' + loaded.numPages + ' 页';
      pageInput.max = loaded.numPages;
      toolbar.hidden = surface.hidden = false;
      await renderPage(page);
    } catch (error) {
      if (id === documentId) status.textContent = file.id ? '无法读取本地副本，请重新导入未加密的有效 PDF。' : '预览加载失败，可单独打开文件。';
    }
  } else {
    setLink(byId('open-preview'), file.url);
    setLink(byId('download-original'), file.original, file.name);
    if (file.kind === 'image') {
      const image = new Image();
      image.alt = file.name;
      image.src = file.url;
      image.className = 'preview-image';
      preview.className = 'img-surface';
      preview.append(image);
      if (file.optimized) status.textContent = '当前为图片预览，原件在本地同名文件夹。';
    } else if (file.kind === 'text') {
      const text = document.createElement('div');
      text.className = 'preview-text';
      text.textContent = file.text;
      preview.append(text);
    } else status.textContent = '可单独打开此文件。';
  }
}

async function renderPage(number) {
  if (!documentFile) return;
  const id = ++renderId, pdf = documentFile;
  const page = tools.pageNumber(number, pdf.numPages);
  if (page !== currentPage) setCrop(null);
  currentPage = page;
  pageInput.value = page;
  previous.disabled = page === 1;
  next.disabled = page === pdf.numPages;
  updateUrl(page);
  renderTask?.cancel();
  cropButton.disabled = exportButton.disabled = true;
  paper.style.visibility = 'hidden';
  status.textContent = '正在显示第 ' + page + ' 页…';
  try {
    const sheet = await pdf.getPage(page);
    if (id !== renderId) return;
    const natural = sheet.getViewport({scale:1});
    const target = Math.min(1200, Math.max(120, surface.clientWidth - 22));
    const scale = Math.min(target / natural.width * Math.min(2, devicePixelRatio || 1), 8192 / natural.height);
    const viewport = sheet.getViewport({scale});
    // A detached canvas prevents two cancelled renders from sharing a context.
    const buffer = document.createElement('canvas');
    buffer.width = Math.ceil(viewport.width);
    buffer.height = Math.ceil(viewport.height);
    renderTask = sheet.render({canvasContext:buffer.getContext('2d'), viewport});
    await renderTask.promise;
    if (id !== renderId) return;
    canvas.width = buffer.width;
    canvas.height = buffer.height;
    canvas.getContext('2d').drawImage(buffer, 0, 0);
    buffer.width = buffer.height = 0;
    paper.style.width = target + 'px';
    paper.style.visibility = 'visible';
    canvas.setAttribute('aria-label', active.name + '，第 ' + page + ' 页');
    status.textContent = active.optimized ? '当前为屏幕预览版。要从高清源文件提取原图，请导入原 PDF。' : '';
    setLink(byId('open-preview'), (localUrl || active.url) + '#page=' + page);
    cropButton.disabled = exportButton.disabled = false;
    if (!thumbPanel.hidden) showBatch(page);
  } catch (error) {
    if (id === renderId && error.name !== 'RenderingCancelledException') status.textContent = '本页预览失败，可尝试其他页或单独打开。';
  }
}

async function showBatch(number) {
  const pdf = documentFile;
  if (!pdf || thumbPanel.hidden) return;
  const grid = byId('thumb-grid');
  if (thumbBatch.includes(number)) {
    Array.from(grid.children).forEach((btn,i) => btn.setAttribute('aria-pressed',String(thumbBatch[i] === currentPage)));
    return;
  }
  cancelThumbnails();
  const id = thumbId;
  const batch = thumbBatch = tools.pageBatch(number, pdf.numPages);
  byId('thumb-prev').disabled = batch[0] === 1;
  byId('thumb-next').disabled = batch.at(-1) === pdf.numPages;
  byId('thumb-range').textContent = '第 ' + batch[0] + '–' + batch.at(-1) + ' 页';
  for (const num of batch) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('aria-label','显示第 ' + num + ' 页');
    btn.setAttribute('aria-pressed',String(num === currentPage));
    btn.addEventListener('click',() => renderPage(num));
    const small = document.createElement('canvas');
    small.setAttribute('aria-hidden','true');
    btn.append(small, String(num));
    grid.append(btn);
  }
  for (const [i,num] of batch.entries()) {
    try {
      const sheet = await pdf.getPage(num);
      if (id !== thumbId) return;
      const unit = sheet.getViewport({scale:1});
      const viewport = sheet.getViewport({scale: Math.min(195/unit.width,240/unit.height)});
      const small = grid.children[i].firstChild;
      small.width = Math.ceil(viewport.width);
      small.height = Math.ceil(viewport.height);
      thumbTask = sheet.render({canvasContext: small.getContext('2d'), viewport});
      await thumbTask.promise;
      if (id !== thumbId) return;
      if (num !== currentPage) sheet.cleanup();
    } catch {
      if (id !== thumbId) return;
      grid.children[i].firstChild.replaceWith('预览失败 ');
    }
  }
}

thumbButton.addEventListener('click', () => {
  thumbPanel.hidden = !thumbPanel.hidden;
  thumbButton.setAttribute('aria-expanded',String(!thumbPanel.hidden));
  if (thumbPanel.hidden) cancelThumbnails();
  else showBatch(currentPage);
});
byId('thumb-prev').addEventListener('click',() => showBatch(thumbBatch[0]-1));
byId('thumb-next').addEventListener('click',() => showBatch(thumbBatch.at(-1)+1));
search.addEventListener('input',renderList);
previous.addEventListener('click',() => renderPage(currentPage-1));
next.addEventListener('click',() => renderPage(currentPage+1));
pageInput.addEventListener('change',() => renderPage(pageInput.value));
pageInput.addEventListener('keydown',e => { if (e.key === 'Enter') pageInput.blur(); });
let lastWidth = 0, frame;
new ResizeObserver(() => {
  const width = surface.clientWidth;
  if (!width || Math.abs(width-lastWidth) < 1) return;
  lastWidth = width;
  if (!documentFile) return;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => renderPage(currentPage));
}).observe(surface);

function setCrop(rect) {
  crop = rect ? tools.box(rect) : null;
  selectionMark.hidden = byId('crop-coordinates').hidden = !crop;
  cropButton.setAttribute('aria-pressed',String(Boolean(crop)));
  cropButton.textContent = crop ? '取消框选' : '框选局部';
  exportButton.textContent = crop ? '预览选区 PNG' : '预览整页 PNG';
  paper.classList.toggle('selecting', Boolean(crop));
  if (!crop) { drag = null; return; }
  const styles = {x:'left',y:'top',w:'width',h:'height'};
  for (const [field,property] of Object.entries(styles)) {
    selectionMark.style[property] = (crop[field]*100) + '%';
    byId('crop-'+field).value = +(crop[field] * 100).toFixed(1);
  }
}
cropButton.addEventListener('click', () => setCrop(crop ? null : {x:.1,y:.1,w:.8,h:.4}));
byId('crop-coordinates').addEventListener('change', () => {
  const rect = {};
  for (const name of ['x','y','w','h']) rect[name] = Number(byId('crop-'+name).value)/100;
  setCrop(rect);
});
function fraction(e) {
  const bounds = canvas.getBoundingClientRect();
  return { x:(e.clientX-bounds.left)/bounds.width, y:(e.clientY-bounds.top)/bounds.height };
}
paper.addEventListener('pointerdown',e => {
  if (!crop || drag || !e.isPrimary || e.button !== 0) return;
  drag = {old: crop, start: fraction(e), id:e.pointerId};
  paper.setPointerCapture(e.pointerId);
});
paper.addEventListener('pointermove',e => {
  if (drag?.id === e.pointerId) setCrop(tools.dragBox(drag.start, fraction(e)));
});
paper.addEventListener('pointerup',e => {
  if (drag?.id !== e.pointerId) return;
  const end = fraction(e);
  const restore = Math.abs(end.x-drag.start.x)<.005 || Math.abs(end.y-drag.start.y)<.005;
  setCrop(restore ? drag.old : tools.dragBox(drag.start, end));
  drag = null;
});
paper.addEventListener('lostpointercapture',e => {
  if (drag?.id === e.pointerId) { setCrop(drag.old); drag = null; }
});
document.addEventListener('keydown',e => {
  if (crop && !dialog.open && e.key === 'Escape') setCrop(null);
});

async function exportImage() {
  if (!documentFile || dialog.open) return;
  clearPng();
  const id = pngId, page = currentPage, file = active, region = crop;
  byId('png-title').textContent = region ? '局部 PNG 预览' : '整页 PNG 预览';
  byId('png-source').textContent = file.name + ' · 第 ' + page + ' 页' + (file.optimized ? ' · 屏幕预览版' : '');
  const progress = byId('png-size');
  progress.textContent = '正在从 PDF 渲染图片…';
  dialog.showModal();
  const output = document.createElement('canvas');
  try {
    const sheet = await documentFile.getPage(page);
    if (id !== pngId) return;
    const plan = tools.outputPlan(sheet.getViewport({scale:1}), region);
    const viewport = sheet.getViewport({scale:plan.scale});
    output.width = plan.width;
    output.height = plan.height;
    pngTask = sheet.render({canvasContext: output.getContext('2d'), viewport, transform:plan.transform, background:'#fff'});
    await pngTask.promise;
    if (id !== pngId) return;
    const blob = await new Promise(resolve => output.toBlob(resolve,'image/png'));
    if (id !== pngId) return;
    if (!blob) throw new Error('无法编码图片');
    pngUrl = URL.createObjectURL(blob);
    const image = byId('png-image');
    image.src = pngUrl;
    image.hidden = false;
    progress.textContent = plan.width + ' × ' + plan.height + ' 像素 · ' + (blob.size/1048576).toFixed(2) + ' MB';
    setLink(byId('png-download'), pngUrl, tools.imageName(file.name,page,region));
  } catch {
    if (id === pngId) progress.textContent = '图片生成失败。请缩小框选范围后重试。';
  } finally {
    output.width = output.height = 0;
  }
}
exportButton.addEventListener('click',exportImage);
byId('png-close').addEventListener('click',() => dialog.close());
dialog.addEventListener('close',clearPng);

function report(text) {
  importStatus.hidden = !text;
  importStatus.textContent = text;
}
async function importFile(file) {
  if (!file.size) throw new Error('文件为空');
  const bytes = await file.arrayBuffer();
  if (!new TextDecoder().decode(bytes.slice(0,1024)).includes('%PDF-')) throw new Error('请选择 PDF 文件');
  if (!globalThis.crypto?.subtle) throw new Error('请通过本机 localhost 或 127.0.0.1 打开资料库');
  const id = await tools.digest(bytes);
  const existing = locals.find(item => item.id === id);
  if (existing) return {file:existing, duplicate:true};
  const pdf = await pdfjs();
  const check = pdf.getDocument({data:bytes, isEvalSupported:false});
  let pages;
  try {
    const doc = await check.promise;
    pages = doc.numPages;
    await doc.getPage(1);
  } catch (error) {
    throw new Error(error.name === 'PasswordException' ? '请使用未加密的 PDF' : '无法读取，请检查 PDF 是否完整');
  } finally {
    await check.destroy().catch(() => {});
  }
  const record = { id, pages, name:file.name, path:tools.group + '/' + file.name, group:tools.group,
    kind:'pdf', extension:'PDF', added:Date.now() };
  const blob = file.slice(0,file.size,'application/pdf');
  try {
    await tools.store(record,blob);
  } catch (err) {
    if (err.name === 'ConstraintError') {
      const records = await tools.saved();
      const duplicate = records.find(r => r.id === id);
      if (duplicate) { locals.unshift(duplicate); return {file:duplicate, duplicate:true}; }
    }
    temporary.set(id,blob);
  }
  locals.unshift(record);
  return {file:record};
}

async function importFiles(files) {
  if (importing || !files.length) return;
  importing = chooseButton.disabled = true;
  const before = documentId;
  let selected, duplicates = 0, saved = 0, pending = 0;
  const errors = [];
  try {
    await ready;
    for (const [index,file] of files.entries()) {
      report('正在检查第 ' + (index+1) + ' / ' + files.length + ' 份文件…');
      try {
        const result = await importFile(file);
        selected ||= result.file;
        if (result.duplicate) duplicates++;
        else if (temporary.has(result.file.id)) pending++;
        else saved++;
      } catch (err) { errors.push(file.name + '（' + err.message + '）'); }
    }
    const notices = [];
    if (saved) notices.push('已在本地保存 ' + saved + ' 份。');
    if (duplicates) notices.push(duplicates + ' 份与已导入内容相同，未重复保存。');
    if (pending) notices.push('本地存储不可用或空间不足，' + pending + ' 份仅在此页面临时可读，刷新后消失。');
    if (errors.length) notices.push('未导入 ' + errors.join('、'));
    report(notices.join(' '));
    if (selected) {
      search.value = '';
      renderList();
      if (documentId === before) selectFile(selected,1,true);
    }
  } finally {
    importing = chooseButton.disabled = false;
  }
}

chooseButton.addEventListener('click', () => input.click());
input.addEventListener('change', () => {
  const files = [...input.files];
  input.value = '';
  importFiles(files);
});
document.addEventListener('dragover', e => {
  if (!e.dataTransfer.types.includes('Files')) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = importing ? 'none' : 'copy';
  byId('main').classList.add('file-dragging');
});
document.addEventListener('dragleave', e => {
  if (!e.relatedTarget) byId('main').classList.remove('file-dragging');
});
document.addEventListener('drop', e => {
  byId('main').classList.remove('file-dragging');
  if (!e.dataTransfer.files.length) return;
  e.preventDefault();
  importFiles([...e.dataTransfer.files]);
});
byId('remove-local').addEventListener('click',async () => {
  const item = active;
  if (!item?.id || !confirm('移除浏览器内的“' + item.name + '”副本？电脑上的原文件会保留。')) return;
  try {
    if (!temporary.delete(item.id)) await tools.remove(item.id);
    locals = locals.filter(file => file.id !== item.id);
    if (active === item) selectFile(null);
    renderList();
    report('已移除本地副本。');
  } catch { report('移除失败，请稍后重试。'); }
});

const params = new URLSearchParams(location.search);
const requested = params.get('file');
const requestedFile = resources.find(file => file.name === requested || file.path === requested);
const requestedId = params.get('local');
const page = params.get('page');
if (requestedFile) selectFile(requestedFile,page);
else welcome();
renderList();
const ready = tools.saved().then(records => {
  locals = records.sort((a,b) => b.added - a.added);
  if (requestedId && !active) {
    const match = locals.find(r => r.id === requestedId);
    if (match) selectFile(match,page);
    else report('当前浏览器未保存这份 PDF，请重新导入。');
  }
  renderList();
}).catch(() => report('浏览器存储不可用，导入的资料仅在当前页面临时可读。'));
