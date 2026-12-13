(() => {
  'use strict';

  const PREFIX = 'control-';
  const SCHEMA_VERSION = 2;
  const BACKUP_VERSION = 2;
  const BACKUP_FORMAT = 'control-study-backup';
  const allowedKey = /^control-(?:done|marks|position|notes|examDate|layout|sidebar-folded|place-[a-z0-9-]+|recall-v[12]-[\w-]+)$/;
  const emit = () => window.dispatchEvent(new CustomEvent('control-study-change'));

  function parse(raw, fallback = null) {
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function read(key, fallback = null) {
    try {
      const value = parse(localStorage.getItem(PREFIX + key), fallback);
      return value ?? fallback;
    } catch {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      touchMeta();
      emit();
      return true;
    } catch {
      return false;
    }
  }

  function remove(key) {
    try {
      localStorage.removeItem(PREFIX + key);
      touchMeta();
      emit();
      return true;
    } catch {
      return false;
    }
  }

  function nowISO() {
    return new Date().toISOString();
  }

  function touchMeta() {
    try {
      const old = parse(localStorage.getItem(PREFIX + 'data-meta'), {}) || {};
      localStorage.setItem(PREFIX + 'data-meta', JSON.stringify({
        schemaVersion: SCHEMA_VERSION,
        migratedAt: old.migratedAt || nowISO(),
        updatedAt: nowISO()
      }));
    } catch {
      // The record write above already reports storage failures at the call site.
    }
  }

  function ensureMeta() {
    try {
      const old = parse(localStorage.getItem(PREFIX + 'data-meta'), null);
      if (!old || old.schemaVersion !== SCHEMA_VERSION) touchMeta();
    } catch {
      // Storage can be unavailable in private or restricted contexts.
    }
  }

  function courseList() {
    return Array.isArray(window.controlCourse) ? window.controlCourse : [];
  }

  function findCourse(course, file) {
    return course.find(item => item.file === file) || null;
  }

  function courseItems(course = courseList()) {
    return course.flatMap(lesson => lesson.sections.map(([id, title]) => ({
      file: lesson.file,
      ch: lesson.ch,
      n: lesson.n,
      lessonTitle: lesson.title,
      id,
      title
    })));
  }

  function sectionHref(item, resume = false) {
    if (!item) return 'courses.html';
    return item.file + '.html' + (resume ? '?resume=1' : '') + '#' + encodeURIComponent(item.id);
  }

  const LATEX_QUERY = [
    [/\\omega\b/g, 'ω'], [/\\zeta\b/g, 'ζ'], [/\\alpha\b/g, 'α'], [/\\beta\b/g, 'β'],
    [/\\delta\b/g, 'δ'], [/\\Delta\b/g, 'Δ'], [/\\theta\b/g, 'θ'], [/\\lambda\b/g, 'λ'],
    [/\\mu\b/g, 'μ'], [/\\pi\b/g, 'π'], [/\\tau\b/g, 'τ'], [/\\phi\b/g, 'φ'],
    [/\\Phi\b/g, 'Φ'], [/\\infty\b/g, '∞'], [/\\times\b/g, '×'], [/\\sqrt\b/g, '√'],
    [/\\le\b/g, '≤'], [/\\ge\b/g, '≥'], [/\\to\b/g, '→']
  ];
  const GREEK_NAMES = {
    'α':'alpha', 'β':'beta', 'γ':'gamma', 'δ':'delta', 'Δ':'delta', 'ε':'epsilon',
    'ζ':'zeta', 'η':'eta', 'θ':'theta', 'λ':'lambda', 'μ':'mu', 'π':'pi', 'ρ':'rho',
    'σ':'sigma', 'τ':'tau', 'φ':'phi', 'Φ':'phi', 'ω':'omega', 'Ω':'omega', '∞':'infty'
  };

  function normalizeSearch(value) {
    let text = String(value ?? '').normalize('NFKC').toLowerCase();
    for (const [pattern, symbol] of LATEX_QUERY) text = text.replace(pattern, symbol);
    return text
      .replace(/[－—–]/g, '-')
      .replace(/\\/g, '')
      .replace(/[\s·、，。；：,.!?;:'"()[\]{}<>《》]/g, '');
  }

  function directIndex(text, query) {
    return String(text || '').normalize('NFKC').toLowerCase().indexOf(query.normalize('NFKC').toLowerCase());
  }

  function excerpt(text, query, width = 108) {
    const source = String(text || '').replace(/\s+/g, ' ').trim();
    if (!source) return '';
    const at = directIndex(source, query);
    if (at < 0) return source.slice(0, width) + (source.length > width ? '…' : '');
    const start = Math.max(0, at - Math.floor(width * .42));
    const end = Math.min(source.length, start + width);
    return (start ? '…' : '') + source.slice(start, end) + (end < source.length ? '…' : '');
  }

  function searchCourse(rawQuery, options = {}) {
    const query = String(rawQuery || '').trim();
    const normalized = normalizeSearch(query);
    if (!normalized) return [];
    const index = window.controlSearch;
    if (!index || !Array.isArray(index.documents)) return [];
    const limit = Math.max(1, Math.min(80, Number(options.limit) || 36));
    const exerciseOnly = options.exerciseOnly === true;
    const hits = [];

    for (const document of index.documents) {
      if (exerciseOnly && document.kind !== 'exercise') continue;
      const title = normalizeSearch(document.lessonTitle + document.sectionTitle + document.partTitle);
      const body = normalizeSearch(document.search);
      const numberHit = document.exerciseNumbers?.some(number => normalizeSearch(number) === normalized);
      const titleHit = title.includes(normalized);
      const bodyHit = body.includes(normalized);
      if (!titleHit && !bodyHit && !numberHit) continue;
      const exactExercise = numberHit ? 120 : 0;
      const inSectionTitle = normalizeSearch(document.sectionTitle).includes(normalized) ? 45 : 0;
      const inPartTitle = normalizeSearch(document.partTitle).includes(normalized) ? 55 : 0;
      const inLessonTitle = normalizeSearch(document.lessonTitle).includes(normalized) ? 35 : 0;
      const mathTerms = [normalized, ...Array.from(normalized, char => GREEK_NAMES[char]).filter(Boolean)];
      const formulaMatch = directIndex(document.text || '', query) < 0
        ? document.math?.find(formula => mathTerms.some(term => normalizeSearch(formula).includes(term)))
        : null;
      hits.push({
        ...document,
        score: exactExercise + inPartTitle + inSectionTitle + inLessonTitle + (titleHit ? 20 : 0) + (bodyHit ? 10 : 0),
        excerpt: formulaMatch ? '公式：' + formulaMatch : excerpt(document.text || document.search, query),
        query
      });
    }

    return hits.sort((a, b) =>
      b.score - a.score ||
      Number(b.exerciseNumbers?.length > 0) - Number(a.exerciseNumbers?.length > 0) ||
      a.ch - b.ch ||
      String(a.partId).localeCompare(String(b.partId))
    ).slice(0, limit);
  }

  // Use the reader's anchors, but keep textbook numbers stable if headings move.
  function lessonQuestions(course = courseList()) {
    const questions = [];
    const example = /例题|原例|笔记[上下]例|课件例\s*\d|原题|同题|反例|随堂(练习|计算|判断|推演)|读题示范|读图与计算|级\s*A\s*卷/;
    // Worked problems with descriptive headings instead of a question label.
    const extra = new Set([
      'first-order:improve', 'second-order:gain-metrics', 'routh:zero-row-h0',
      'routh:shift', 'routh:hurwitz-h1', 'feedforward:disturbance',
      'locus:rules', 'parameter:multiple', 'performance:shift'
    ]);
    for (const {file, ch, sections} of course) {
      for (const [section, title, parts = []] of sections) {
        if (section === 'review' || section === 'summary') continue;
        const add = (anchor, topic, number) => questions.push({
          lesson:file, chapter:ch, anchor, topic,
          id:file + '-text-' + (number ? 'hw-' + number : anchor),
          source:number ? '课后习题' : '讲义例题'
        });
        if (/课件综合题|(?:级\s*A\s*)?卷\s*[·三四五]/.test(title) || extra.has(file + ':' + section)) {
          add(section, title);
        }
        for (const [anchor, topic] of parts) {
          const number = topic.match(/^(?:习题\s*)?(\d+-\d+)/)?.[1];
          if (number || example.test(topic) || extra.has(file + ':' + anchor)) add(anchor, topic, number);
        }
      }
    }
    return questions;
  }

  function reviewState(history = []) {
    const clean = Array.isArray(history)
      ? history.filter(entry => entry && ['solo', 'help', 'wrong', 'review', 'added', 'removed', 'note'].includes(entry.result))
      : [];
    let score = 0;
    let inBook = false;
    for (const entry of clean) {
      if (entry.result === 'added') { inBook = true; score = Math.max(2, score); continue; }
      if (entry.result === 'removed') { inBook = false; score = 0; continue; }
      if (entry.result === 'note') continue;
      if (entry.result === 'wrong' || entry.result === 'help') inBook = true;
      if (entry.result === 'wrong') score = Math.min(12, score + 4);
      else if (entry.result === 'help') score = Math.min(12, score + 2);
      else if (entry.result === 'review') score = Math.max(0, score - 1);
      else score = Math.max(0, score - 4);
    }
    const attempts = clean.filter(entry => ['wrong','help','solo'].includes(entry.result)).length;
    const pending = score > 0;
    const priority = score >= 6 ? 'high' : score > 0 ? 'medium' : attempts && clean.at(-1)?.result !== 'removed' ? 'mastered' : 'new';
    const labels = {high:'重点复习', medium:'待巩固', mastered:'已掌握', new:'未练习'};
    return {
      score,
      pending,
      priority,
      label: labels[priority],
      inBook,
      attempts,
      wrong: clean.filter(entry => entry.result === 'wrong').length,
      solved: clean.filter(entry => entry.result === 'solo').length,
      last: clean.at(-1) || null,
      lastMissed: clean.filter(entry => entry.result === 'note' || (entry.result !== 'solo' && entry.reason)).at(-1) || null
    };
  }

  function recallRecords() {
    const result = {};
    try {
      for (const key of Object.keys(localStorage)) {
        if (!/^control-recall-v[12]-[\w-]+$/.test(key)) continue;
        const id = key.replace(/^control-recall-v[12]-/, '');
        const history = parse(localStorage.getItem(key), []);
        if (Array.isArray(history)) result[id] = history;
      }
    } catch {
      return result;
    }
    return result;
  }

  function recallSummary(course = courseList()) {
    const records = recallRecords();
    const lessonMap = Object.fromEntries(course.map(lesson => [lesson.file, lesson]));
    const items = Object.entries(records).map(([id, history]) => {
      const lessonFile = course.find(lesson => id.startsWith(lesson.file + '-'))?.file || '';
      return {id, history, state:reviewState(history), lessonFile, chapter:lessonMap[lessonFile]?.ch || null};
    });
    return {
      records,
      items,
      pending: items.filter(item => item.state.pending).length,
      high: items.filter(item => item.state.priority === 'high').length,
      mastered: items.filter(item => item.state.priority === 'mastered').length
    };
  }

  function positionFor(course = courseList(), file = null) {
    const globalPosition = read('position', {});
    const saved = file ? read('place-' + file, globalPosition) : globalPosition;
    if (!saved || !saved.file || !findCourse(course, saved.file)) return null;
    const lesson = findCourse(course, saved.file);
    const section = lesson.sections.find(([id]) => id === saved.id);
    return section ? {saved, lesson, id:section[0], title:section[1]} : null;
  }

  function nextCourseItem(course, current) {
    if (!course.length) return null;
    if (!current) return courseItems(course)[0] || null;
    const lessonIndex = course.findIndex(lesson => lesson.file === current.lesson.file);
    const sectionIndex = current.lesson.sections.findIndex(([id]) => id === current.id);
    if (sectionIndex + 1 < current.lesson.sections.length) {
      const [id, title] = current.lesson.sections[sectionIndex + 1];
      return {file:current.lesson.file, ch:current.lesson.ch, n:current.lesson.n, lessonTitle:current.lesson.title, id, title};
    }
    const lesson = course[lessonIndex + 1];
    if (!lesson || !lesson.sections.length) return null;
    const [id, title] = lesson.sections[0];
    return {file:lesson.file, ch:lesson.ch, n:lesson.n, lessonTitle:lesson.title, id, title};
  }

  function examCountdown(value = read('examDate', '2026-12-21T19:00')) {
    const match = String(value || '').match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d:\d\d)/);
    if (!match) return {date:'2026-12-21T19:00', label:'考试时间未设置', days:null, ended:false};
    const target = new Date(`${match[1]}-${match[2]}-${match[3]}T${match[4]}:00+08:00`);
    if (!Number.isFinite(target.getTime())) return {date:value, label:'考试时间格式有误', days:null, ended:false};
    const milliseconds = target.getTime() - Date.now();
    const days = Math.ceil(milliseconds / 86400000);
    return {
      date:value,
      dateLabel:`${Number(match[2])} 月 ${Number(match[3])} 日 ${match[4]}`,
      days:Math.max(0, days),
      ended:milliseconds <= 0,
      label:milliseconds <= 0 ? '考试时间已到' : days === 0 ? '今天开考' : `距考试 ${days} 天`
    };
  }

  function learningSummary(course = courseList()) {
    const done = read('done', {});
    const items = courseItems(course);
    const completed = items.filter(item => done[item.file + '#' + item.id]);
    const current = positionFor(course);
    const next = nextCourseItem(course, current);
    const firstUndone = items.find(item => !done[item.file + '#' + item.id]);
    const recalls = recallSummary(course);
    const chapterMap = {};
    for (const lesson of course) {
      const entry = chapterMap[lesson.ch] || (chapterMap[lesson.ch] = {
        chapter:lesson.ch,
        total:0,
        completed:0,
        recallPending:0,
        lessons:[]
      });
      entry.lessons.push(lesson.file);
      for (const [id] of lesson.sections) {
        entry.total++;
        if (done[lesson.file + '#' + id]) entry.completed++;
      }
      entry.recallPending += recalls.items.filter(item =>
        item.lessonFile === lesson.file && item.state.pending
      ).length;
    }
    return {
      completed:completed.length,
      total:items.length,
      percent:items.length ? Math.round(completed.length / items.length * 100) : 0,
      current,
      next,
      firstUndone,
      recalls,
      chapters:Object.values(chapterMap).sort((a, b) => a.chapter - b.chapter),
      exam:examCountdown(),
      continueHref:current ? sectionHref({file:current.lesson.file, id:current.id}, true) : (items[0] ? sectionHref(items[0]) : 'courses.html'),
      continueLabel:current ? `继续 ${current.lesson.n ? '第 ' + current.lesson.n + ' 讲' : current.lesson.title} · ${current.title}` : '从第二章开始学习',
      nextHref:next ? sectionHref(next) : 'courses.html',
      nextLabel:next ? next.title : '全部小节已学完'
    };
  }

  function exportBackup() {
    const data = {};
    try {
      for (const key of Object.keys(localStorage)) {
        if (allowedKey.test(key)) data[key] = localStorage.getItem(key);
      }
    } catch {
      throw new Error('无法读取本机学习记录');
    }
    return {
      format:BACKUP_FORMAT,
      version:BACKUP_VERSION,
      schemaVersion:SCHEMA_VERSION,
      exportedAt:nowISO(),
      data
    };
  }

  function validateBackup(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('备份文件不是完整对象');
    if (payload.format && payload.format !== BACKUP_FORMAT) throw new Error('备份格式不属于 Control Study');
    if (![1, 2].includes(payload.version)) throw new Error('备份版本不受支持');
    if (!payload.data || typeof payload.data !== 'object' || Array.isArray(payload.data)) throw new Error('备份缺少学习记录');
    for (const [key, raw] of Object.entries(payload.data)) {
      if (!allowedKey.test(key)) throw new Error('备份含未知记录 ' + key);
      if (typeof raw !== 'string') throw new Error('备份记录格式有误');
      const value = parse(raw, Symbol.for('invalid'));
      if (value === Symbol.for('invalid')) throw new Error('备份记录不是有效 JSON');
      if (/^control-recall-v[12]-/.test(key)) {
        if (!Array.isArray(value) || !value.every(entry => entry && typeof entry === 'object')) {
          throw new Error('错题练习记录格式有误');
        }
      } else if (key === 'control-examDate') {
        if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(value)) throw new Error('考试时间格式有误');
      } else if (key === 'control-layout') {
        if (!['read', 'compare', 'focus'].includes(value)) throw new Error('阅读模式格式有误');
      } else if (key === 'control-sidebar-folded') {
        if (typeof value !== 'boolean') throw new Error('目录状态格式有误');
      } else if (!value || Array.isArray(value) || typeof value !== 'object') {
        throw new Error('学习记录格式有误');
      }
    }
    return payload;
  }

  function inspectBackup(payload) {
    validateBackup(payload);
    let conflicts = 0;
    let additions = 0;
    for (const [key, raw] of Object.entries(payload.data)) {
      const current = localStorage.getItem(key);
      if (current === null) additions++;
      else if (current !== raw) conflicts++;
    }
    return {conflicts, additions, total:Object.keys(payload.data).length, version:payload.version};
  }

  function mergeValue(key, currentRaw, incomingRaw) {
    if (currentRaw === null) return incomingRaw;
    const current = parse(currentRaw, null);
    const incoming = parse(incomingRaw, null);
    if (/^control-recall-/.test(key) && Array.isArray(current) && Array.isArray(incoming)) {
      const merged = [...current, ...incoming];
      const uniqueEntries = new Map();
      for (const entry of merged) {
        const identity = [entry.at, entry.v, entry.result, entry.reason || '', entry.hints || 0, Boolean(entry.repeat)].join('|');
        uniqueEntries.set(identity, entry);
      }
      return JSON.stringify([...uniqueEntries.values()].sort((a, b) => Number(a.at || 0) - Number(b.at || 0)));
    }
    if (/^control-(?:done|marks|notes)$/.test(key) && current && incoming &&
        !Array.isArray(current) && !Array.isArray(incoming)) {
      return JSON.stringify({...incoming, ...current});
    }
    return currentRaw;
  }

  function applyBackup(payload, mode = 'merge') {
    validateBackup(payload);
    if (!['merge', 'overwrite'].includes(mode)) throw new Error('未知导入方式');
    const writes = {};
    for (const [key, incomingRaw] of Object.entries(payload.data)) {
      writes[key] = mode === 'overwrite'
        ? incomingRaw
        : mergeValue(key, localStorage.getItem(key), incomingRaw);
    }
    const keys = Object.keys(writes);
    const previous = Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)]));
    try {
      for (const [key, raw] of Object.entries(writes)) localStorage.setItem(key, raw);
      touchMeta();
      emit();
      return {written:keys.length};
    } catch (error) {
      for (const [key, raw] of Object.entries(previous)) {
        try {
          if (raw === null) localStorage.removeItem(key);
          else localStorage.setItem(key, raw);
        } catch {
          // Preserve the original storage failure instead of masking it with rollback details.
        }
      }
      throw error;
    }
  }

  ensureMeta();

  window.ControlStudy = Object.freeze({
    SCHEMA_VERSION,
    BACKUP_VERSION,
    read,
    write,
    remove,
    parse,
    courseItems,
    findCourse,
    sectionHref,
    normalizeSearch,
    searchCourse,
    lessonQuestions,
    reviewState,
    recallRecords,
    recallSummary,
    positionFor,
    learningSummary,
    examCountdown,
    exportBackup,
    validateBackup,
    inspectBackup,
    applyBackup
  });
})();
