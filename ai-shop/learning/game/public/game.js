'use strict';

const byId = id => document.getElementById(id);
const stages = ['基础', '业务', '工程'];
const steps = ['预测', '动手', '验收'];
const labels = ['写下一个具体输入和你的预测', '写下实际操作和观察到的结果', '逐项核对完成标准，记下验证结果'];
const rewards = [10, 20, 30];
const prefix = 'ai-shop.learning.v1.';
const memory = new Map();
let temporary = false;
let units = [];
let current;
let step = 0;
let lastDay;

function read(key) {
  if (!temporary) {
    try {
      const value = localStorage.getItem(prefix + key);
      if (value === null) memory.delete(key);
      else memory.set(key, value);
      return value;
    }
    catch { temporary = true; }
  }
  return memory.get(key) ?? null;
}
function write(key, value) {
  memory.set(key, value);
  if (!temporary) {
    try { localStorage.setItem(prefix + key, value); }
    catch { temporary = true; }
  }
  if (temporary) byId('notice').textContent = '浏览器存储不可用，本次记录仅在当前页面保留。';
}
function record(unit, index) {
  try {
    const saved = JSON.parse(read(unit + '.' + index));
    if (saved && typeof saved.note === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(saved.day)) return saved;
  } catch { /* A damaged entry can be completed again. */ }
  return null;
}
function dayKey(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
function history() {
  const dates = new Set();
  let xp = 0, complete = 0;
  for (const {unit} of units) {
    steps.forEach((_, index) => {
      const item = record(unit, index);
      if (item) { dates.add(item.day); xp += rewards[index]; }
    });
    if (record(unit, 2)) complete++;
  }
  const cursor = new Date();
  const today = dayKey(cursor);
  const checked = dates.has(today);
  if (!checked) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (dates.has(dayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return {streak, checked, complete, xp, today};
}
function firstStep(unit) {
  return steps.findIndex((_, i) => !record(unit, i));
}
function select(unit, scroll = false) {
  current = unit;
  const pending = firstStep(unit.unit);
  step = pending === -1 ? 2 : pending;
  write('selected', unit.unit);
  render();
  if (scroll && matchMedia('(max-width:740px)').matches) byId('mission').focus();
}
function action(text, activate, pressed) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  if (pressed !== undefined) button.setAttribute('aria-pressed', String(pressed));
  button.addEventListener('click', activate);
  return button;
}
function drawMap() {
  byId('stages').replaceChildren(...stages.map((name, i) => action(name, () => {
    const group = units.filter(u => u.stage === i + 1);
    select(group.find(u => !record(u.unit, 2)) || group[0]);
  }, current.stage === i + 1)));
  const route = units.filter(u => u.stage === current.stage).map(u => {
    const item = document.createElement('li');
    const button = action('', () => select(u, true));
    const done = Boolean(record(u.unit, 2));
    button.className = done ? 'node done' : 'node';
    button.setAttribute('aria-current', String(u === current));
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.textContent = done ? '✓' : u === current ? '★' : '';
    dot.setAttribute('aria-hidden', 'true');
    const title = document.createElement('span');
    title.className = 'node-title';
    const code = document.createElement('b');
    code.textContent = u.unit;
    title.append(code, u.title);
    button.setAttribute('aria-label', u.unit + ' ' + u.title + (done ? '，已通关' : ''));
    button.append(dot, title);
    item.append(button);
    return item;
  });
  byId('route').replaceChildren(...route);
}
function updateStats() {
  const h = history();
  lastDay = h.today;
  byId('count').textContent = h.complete + ' / ' + units.length;
  byId('xp').textContent = h.xp;
  byId('streak').textContent = h.streak;
  byId('today').textContent = h.checked ? '今天已打卡，可以继续下一步。' : '练习一步，就算今天打卡。';
}
function nextUnit() {
  const index = units.indexOf(current);
  return [...units.slice(index + 1), ...units.slice(0, index)].find(u => !record(u.unit, 2));
}
function render() {
  updateStats();
  drawMap();
  const pending = firstStep(current.unit);
  const saved = record(current.unit, step);
  byId('unit-id').textContent = (pending === -1 ? '已通关 · ' : '今日任务 · ') + current.unit;
  byId('unit-title').textContent = current.title;
  byId('steps').replaceChildren(...steps.map((name, i) => {
    const button = action(name + (record(current.unit, i) ? ' ✓' : ''), () => { step = i; render(); }, step === i);
    button.disabled = pending !== -1 && i > pending;
    return button;
  }));
  const predict = current.quiz.question;
  byId('prompt').textContent = [predict, current.task, current.criterion][step];
  const quizOpen = step === 0 && !saved;
  const choices = byId('choices');
  choices.hidden = !quizOpen;
  choices.replaceChildren();
  byId('feedback').textContent = '';
  if (quizOpen) {
    for (const option of current.quiz.options) {
      const label = document.createElement('label');
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'prediction';
      radio.value = option;
      radio.required = true;
      radio.checked = read('choice.' + current.unit) === option;
      radio.addEventListener('change', () => {
        write('choice.' + current.unit, option);
        byId('feedback').textContent = '';
      });
      label.append(radio, option);
      choices.append(label);
    }
  }
  byId('lecture').href = current.lecture;
  byId('practice').href = current.practice;
  byId('label').textContent = saved ? saved.day + ' · 已保存的' + steps[step] + '记录' : labels[step];
  byId('answer').value = saved?.note ?? read('draft.' + current.unit + '.' + step) ?? '';
  byId('answer').readOnly = Boolean(saved);
  byId('answer').required = !quizOpen && !saved;
  byId('answer').hidden = byId('label').hidden = quizOpen;
  byId('answer').setCustomValidity('');
  byId('save').hidden = Boolean(saved);
  byId('save').disabled = Boolean(saved);
  byId('save').textContent = ['检查答案并打卡', '保存实作并打卡', '确认验收并通关'][step] + '  +' + rewards[step] + ' XP';
  const next = byId('next');
  next.hidden = !saved || (pending === -1 && !nextUnit());
  next.textContent = pending === -1 ? '进入下一关' : '继续本关 · ' + steps[pending];
  byId('budget').textContent = '每天可先留 25 分钟。' + current.id + (current.unit.includes('.') ? ' 三关合计约 ' : ' 整课约 ') + current.hours + ' 小时。';
}
byId('answer').addEventListener('input', () => {
  write('draft.' + current.unit + '.' + step, byId('answer').value);
  byId('answer').setCustomValidity('');
});
byId('entry').addEventListener('submit', event => {
  event.preventDefault();
  if (!current) return;
  const input = byId('answer');
  let note = input.value.trim();
  if (step === 0) {
    const option = byId('choices').querySelector(':checked')?.value;
    if (option !== current.quiz.correct) {
      byId('feedback').textContent = '再想一想。' + current.quiz.explanation;
      return;
    }
    note = option + '。' + current.quiz.explanation;
  } else if (!note) {
    input.setCustomValidity('先写下这一步的学习记录。');
    input.reportValidity();
    return;
  }
  const key = current.unit + '.' + step;
  if (firstStep(current.unit) !== step) { select(current); return; }
  write(key, JSON.stringify({note, day: dayKey(new Date())}));
  if (!temporary) byId('notice').textContent = current.unit + ' ' + steps[step] + '完成，获得 ' + rewards[step] + ' XP。' + (step === 0 ? current.quiz.explanation : step === 2 ? '本关已通关。' : '下次从“验收”继续。');
  if (step < 2) step++;
  render();
});
byId('next').addEventListener('click', () => {
  const target = firstStep(current.unit) === -1 ? nextUnit() : current;
  if (target) select(target, true);
});
window.addEventListener('storage', e => {
  if (current && (e.key === null || (e.key.startsWith(prefix) && !e.key.startsWith(prefix + 'draft.') && e.key !== prefix + 'selected'))) render();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && current) updateStats(); });
setInterval(() => { if (current && lastDay !== dayKey(new Date())) updateStats(); }, 15000);
fetch('/api/units').then(response => {
  if (!response.ok) throw Error(String(response.status));
  return response.json();
}).then(data => {
  units = data;
  const selected = read('selected');
  select(units.find(u => u.unit === selected) || units.find(u => !record(u.unit, 2)) || units[0]);
}).catch(() => { byId('unit-title').textContent = '课程读取失败'; byId('notice').textContent = '请确认学习服务仍在运行，然后刷新页面。'; });
