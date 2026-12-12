const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dist = path.join(__dirname, 'dist');
const read = name => fs.readFileSync(path.join(dist, name), 'utf8');

function makeStorage() {
  const store = {};
  Object.defineProperties(store, {
    getItem: {value:key => Object.hasOwn(store, key) ? store[key] : null},
    setItem: {value:(key, value) => { store[key] = String(value); }},
    removeItem: {value:key => { delete store[key]; }}
  });
  return store;
}

function boot() {
  const localStorage = makeStorage();
  const listeners = new Map();
  const window = {
    controlCourse: [],
    controlSearch: {documents:[]},
    addEventListener: (name, fn) => {
      if (!listeners.has(name)) listeners.set(name, []);
      listeners.get(name).push(fn);
    },
    dispatchEvent: event => (listeners.get(event.type) || []).forEach(fn => fn(event))
  };
  const context = vm.createContext({
    window,
    localStorage,
    CustomEvent: class CustomEvent {
      constructor(type) { this.type = type; }
    },
    console
  });
  vm.runInContext(read('course-index.js'), context);
  vm.runInContext(read('search-index.js'), context);
  vm.runInContext(read('study-core.js'), context);
  return {core:window.ControlStudy, window, localStorage};
}

test('full-text index searches body, formulas and exercise numbers', () => {
  const {core} = boot();
  for (const query of ['劳斯', 'ω', '3-12', '2-16', '稳态误差', 'sqrt']) {
    const hits = core.searchCourse(query);
    assert.ok(hits.length > 0, query);
    assert.ok(hits.every(hit => hit.partId && hit.sectionId), query);
  }
  const exercise = core.searchCourse('3-12', {exerciseOnly:true});
  assert.ok(exercise.some(hit => hit.file === 'routh' && hit.exerciseNumbers.includes('3-12')));
  assert.ok(core.searchCourse('完全不存在的课程关键词').length === 0);
});

test('review priority is transparent and responds to later attempts', () => {
  const {core} = boot();
  const attempt = (result, at) => ({result, at, v:0, reason:result === 'wrong' ? '符号或计算错误' : ''});
  const wrong = core.reviewState([attempt('wrong', 1)]);
  assert.equal(wrong.pending, true);
  assert.equal(wrong.priority, 'medium');
  const repeated = core.reviewState([attempt('wrong', 1), attempt('wrong', 2)]);
  assert.equal(repeated.priority, 'high');
  const onceSolo = core.reviewState([attempt('wrong', 1), attempt('wrong', 2), attempt('solo', 3)]);
  assert.equal(onceSolo.pending, true);
  const mastered = core.reviewState([attempt('wrong', 1), attempt('wrong', 2), attempt('solo', 3), attempt('solo', 4)]);
  assert.equal(mastered.priority, 'mastered');
  const regressed = core.reviewState([...Array(4).fill(null).map((_, index) => attempt(index < 2 ? 'solo' : index === 2 ? 'help' : 'wrong', index))]);
  assert.equal(regressed.pending, true);
  assert.match(mastered.lastMissed.reason, /符号/);
});

test('progress summary derives current lesson, next section and chapter totals', () => {
  const {core, window, localStorage} = boot();
  const c = window.controlCourse[0];
  localStorage.setItem('control-position', JSON.stringify({file:c.file, id:c.sections[0][0]}));
  localStorage.setItem('control-done', JSON.stringify({[c.file + '#' + c.sections[0][0]]:true}));
  localStorage.setItem('control-recall-v1-routh-gain', JSON.stringify([{result:'wrong',v:0,at:1,reason:'计算'}]));
  const summary = core.learningSummary(window.controlCourse);
  assert.equal(summary.completed, 1);
  assert.equal(summary.current.lesson.file, c.file);
  assert.equal(summary.next.title, c.sections[1][1]);
  assert.ok(summary.recalls.pending >= 1);
  assert.ok(summary.chapters.some(chapter => chapter.chapter === 3 && chapter.recallPending >= 1));
});

test('versioned backups inspect conflicts, merge histories and support overwrite', () => {
  const {core, localStorage} = boot();
  localStorage.setItem('control-notes', JSON.stringify({'mason#map':'本机笔记'}));
  localStorage.setItem('control-recall-v1-routh-gain', JSON.stringify([{result:'wrong',v:0,at:1}]));
  const payload = core.exportBackup();
  assert.equal(payload.format, 'control-study-backup');
  assert.equal(payload.version, 2);
  localStorage.setItem('control-notes', JSON.stringify({'mason#map':'后来修改'}));
  localStorage.setItem('control-recall-v1-routh-gain', JSON.stringify([{result:'solo',v:1,at:2}]));
  const info = core.inspectBackup(payload);
  assert.ok(info.conflicts >= 1);
  core.applyBackup(payload, 'merge');
  assert.equal(JSON.parse(localStorage.getItem('control-notes'))['mason#map'], '后来修改');
  assert.equal(JSON.parse(localStorage.getItem('control-recall-v1-routh-gain')).length, 2);
  core.applyBackup(payload, 'overwrite');
  assert.equal(JSON.parse(localStorage.getItem('control-notes'))['mason#map'], '本机笔记');
  assert.equal(JSON.parse(localStorage.getItem('control-recall-v1-routh-gain')).length, 1);
});

test('invalid or unknown backup records are rejected before writing', () => {
  const {core, localStorage} = boot();
  localStorage.setItem('control-notes', JSON.stringify({keep:true}));
  assert.throws(() => core.validateBackup({version:1, data:{'control-unknown':'{}'}}), /未知记录/);
  assert.throws(() => core.validateBackup({version:99, data:{}}), /版本/);
  assert.equal(localStorage.getItem('control-notes'), JSON.stringify({keep:true}));
});
