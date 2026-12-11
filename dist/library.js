import { resources } from './resource-index.js';

const search = document.getElementById('resource-search');
const list = document.getElementById('resource-list');
const count = document.getElementById('file-count');
const title = document.getElementById('preview-title');
const path = document.getElementById('resource-path');
const status = document.getElementById('resource-status');
const preview = document.getElementById('preview-content');
const openLink = document.getElementById('open-preview');
const originalLink = document.getElementById('download-original');
const toolbar = document.getElementById('pdf-toolbar');
const pageInput = document.getElementById('pdf-page');
const total = document.getElementById('pdf-total');
const previous = document.getElementById('pdf-prev');
const next = document.getElementById('pdf-next');
const surface = document.getElementById('pdf-surface');
const canvas = document.getElementById('pdf-canvas');

const preferredOrder = ['考点和重点', '教材与课程总览', '往年考题', '课件', '笔记', '知识结构归纳', '课程设计-大作业', '自动控制原理'];
let active;
let pdfLibrary;
let documentTask;
let documentFile;
let renderTask;
let selection = 0;
let frame = 0;

function setLink(link, url, name) {
  link.hidden = !url;
  if (!url) return;
  link.href = url;
  if (link === originalLink) link.download = name;
}

function renderList() {
  const query = search.value.trim().toLocaleLowerCase('zh-CN');
  const matches = resources.filter((file) => file.path.toLocaleLowerCase('zh-CN').includes(query));
  count.textContent = query ? '找到 ' + matches.length + ' 份资料' : '共 ' + resources.length + ' 份资料';
  const groups = Map.groupBy(matches, (file) => file.group);
  const fragment = document.createDocumentFragment();
  for (const group of preferredOrder) {
    const records = groups.get(group);
    if (!records) continue;
    const folder = document.createElement('details');
    folder.className = 'folder';
    folder.open = Boolean(query) || group === active?.group || group === '考点和重点';
    const summary = document.createElement('summary');
    summary.textContent = group + ' · ' + records.length;
    const files = document.createElement('ul');
    for (const file of records) {
      const row = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'file-choice';
      button.setAttribute('aria-pressed', String(file === active));
      button.textContent = file.name;
      const format = document.createElement('small');
      format.textContent = file.extension;
      button.append(format);
      button.addEventListener('click', () => selectFile(file, button));
      row.append(button);
      files.append(row);
    }
    folder.append(summary, files);
    fragment.append(folder);
  }
  list.replaceChildren(fragment);
}

async function renderPage(number) {
  const documentAtStart = documentFile;
  if (!documentAtStart) return;
  const current = Math.min(documentAtStart.numPages, Math.max(1, Number(number) || 1));
  pageInput.value = current;
  previous.disabled = current === 1;
  next.disabled = current === documentAtStart.numPages;
  const page = await documentAtStart.getPage(current);
  if (documentFile !== documentAtStart || Number(pageInput.value) !== current) return;
  renderTask?.cancel();
  const natural = page.getViewport({ scale: 1 });
  const width = Math.min(1200, Math.max(250, surface.clientWidth - 18));
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const viewport = page.getViewport({ scale: width / natural.width * ratio });
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  canvas.style.width = Math.round(viewport.width / ratio) + 'px';
  canvas.setAttribute('aria-label', active.name + '，第 ' + current + ' 页');
  renderTask = page.render({ canvasContext: canvas.getContext('2d'), viewport });
  try {
    await renderTask.promise;
    if (documentAtStart === documentFile) status.textContent = active.optimized ? '当前为适合屏幕阅读的版本。' : '';
  } catch (error) {
    if (error.name !== 'RenderingCancelledException' && documentAtStart === documentFile) {
      status.textContent = '本页预览失败，可单独打开文件。';
    }
  }
}

async function selectFile(file, button) {
  const selected = ++selection;
  active = file;
  renderTask?.cancel();
  documentFile = null;
  const oldTask = documentTask;
  documentTask = null;
  oldTask?.destroy().catch(() => {});
  list.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
  button?.setAttribute('aria-pressed', 'true');
  title.textContent = file.name;
  path.textContent = file.path;
  path.hidden = false;
  status.textContent = '';
  toolbar.hidden = true;
  surface.hidden = true;
  preview.replaceChildren();
  setLink(openLink, file.url, file.name);
  setLink(originalLink, file.original, file.name);
  if (button && window.matchMedia('(max-width: 800px)').matches) title.focus();

  if (file.kind === 'pdf') {
    status.textContent = '正在打开 PDF…';
    try {
      pdfLibrary ??= await import('./vendor/pdf.min.mjs');
      if (selected !== selection) return;
      pdfLibrary.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;
      documentTask = pdfLibrary.getDocument({ url: file.url, isEvalSupported: false });
      const loaded = await documentTask.promise;
      if (selected !== selection) return;
      documentFile = loaded;
      total.textContent = ' / 共 ' + loaded.numPages + ' 页';
      pageInput.max = loaded.numPages;
      toolbar.hidden = false;
      surface.hidden = false;
      await renderPage(1);
    } catch {
      if (selected === selection) status.textContent = 'PDF 预览加载失败，可单独打开文件。';
    }
  } else if (file.kind === 'image') {
    const image = new Image();
    image.alt = file.name;
    image.src = file.url;
    image.className = 'preview-image';
    preview.className = 'img-surface';
    preview.append(image);
    if (file.optimized) status.textContent = '当前为图片预览，原件在本地同名文件夹。';
  } else {
    preview.className = '';
    if (file.kind === 'text') {
      const text = document.createElement('div');
      text.className = 'preview-text';
      text.textContent = file.text;
      preview.append(text);
    } else {
      status.textContent = '可单独打开此文件。';
    }
  }
}

search.addEventListener('input', renderList);
previous.addEventListener('click', () => renderPage(Number(pageInput.value) - 1));
next.addEventListener('click', () => renderPage(Number(pageInput.value) + 1));
pageInput.addEventListener('change', () => renderPage(pageInput.value));
let lastWidth = 0;
new ResizeObserver(() => {
  if (surface.clientWidth === lastWidth) return;
  lastWidth = surface.clientWidth;
  if (!documentFile) return;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => renderPage(pageInput.value));
}).observe(surface);
const requested = new URLSearchParams(location.search).get('file');
const requestedFile = resources.find((file) => file.name === requested);
if (requestedFile) selectFile(requestedFile);
renderList();
