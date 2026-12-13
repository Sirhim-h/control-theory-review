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

test('讲义例题与课后题使用独立编号，定位到实际阅读器标题', () => {
  const {core,window} = boot();
  const questions = core.lessonQuestions();
  assert.equal(new Set(questions.map(q => q.id)).size, questions.length);
  assert.equal(new Set(questions.map(q => q.lesson + '#' + q.anchor)).size, questions.length);
  for (const q of questions) assert.match(q.id, /^[\w-]+$/);
  for (const lesson of window.controlCourse) {
    for (const [, , parts] of lesson.sections) {
      for (const [anchor, title] of parts) {
        if (/例题|^习题\s*\d+-\d+|^2-16/.test(title)) {
          assert.ok(questions.some(q => q.lesson === lesson.file && q.anchor === anchor), title);
        }
      }
    }
  }
  assert.ok(questions.some(q => q.lesson === 'second-order' && q.anchor === 'hw-9'));
  assert.ok(questions.some(q => q.lesson === 'routh' && q.anchor === 'ex312'));
  assert.ok(questions.some(q => q.lesson === 'feedforward' && q.anchor === 'indicators'));
  assert.ok(!questions.some(q => q.topic.includes('接到下一讲')));
});

test('手动收题、错因、重练、移出、重新加入和备份均保留原有自测记录', () => {
  const {core} = boot();
  const q = core.lessonQuestions().find(q => q.anchor === 'hw-9');
  const key = 'recall-v1-' + q.id;
  const history = [];
  function log(result, reason = '') {
    history.push({result, reason, at:history.length + 1, v:0});
    assert.equal(core.write(key,history), true);
    return core.reviewState(history);
  }
  core.write('recall-v1-mason-negative',[{result:'help',v:1,at:1}]);
  assert.equal(log('added').inBook,true);
  const noted = log('note','分母配方');
  assert.equal(noted.attempts,0);
  assert.equal(noted.wrong,0);
  assert.equal(noted.pending,true);
  assert.equal(core.learningSummary().chapters.find(c => c.chapter === 3).recallPending,1);
  assert.equal(core.recallSummary().pending,2);
  assert.equal(log('solo').priority,'mastered');
  assert.equal(log('wrong','分子漏项').pending,true);
  assert.equal(log('wrong').priority,'high');
  assert.equal(log('removed').inBook,false);
  assert.equal(core.recallSummary().pending,1);
  assert.equal(log('added').lastMissed.reason,'分子漏项');
  const backup = core.exportBackup();
  const restored = boot().core;
  restored.applyBackup(backup,'merge');
  restored.applyBackup(backup,'merge');
  const summary = restored.recallSummary();
  assert.equal(summary.pending,2);
  assert.equal(summary.records[q.id].length,history.length);
  const state = restored.reviewState(summary.records[q.id]);
  assert.equal(state.attempts,3);
  assert.equal(state.wrong,2);
  assert.equal(state.lastMissed.reason,'分子漏项');
  assert.equal(summary.records['mason-negative'][0].v,1);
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
