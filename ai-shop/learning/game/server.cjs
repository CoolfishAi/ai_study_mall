'use strict';
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const MarkdownIt = require('markdown-it');
const {ROOT, DIR, lessonFiles, readUnits} = require('../../scripts/docs-build.cjs');
const questions = require('./quiz.cjs');

const app = express();
const renderer = new MarkdownIt({html: true});
const escape = renderer.utils.escapeHtml;
renderer.renderer.rules.heading_open = (tokens, i, options, env, self) => {
  const title = tokens[i + 1].content.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s+/g, '-');
  const count = env.headings.get(title) || 0;
  tokens[i].attrSet('id', count ? title + '-' + count : title);
  env.headings.set(title, count + 1);
  return self.renderToken(tokens, i, options);
};

function materialUrl(file) {
  return '/materials/' + path.relative(ROOT, file).split(path.sep).map(encodeURIComponent).join('/');
}

const lessons = lessonFiles(ROOT);
const budgets = new Map(lessons.map(({id, file}) => {
  const time = fs.readFileSync(file, 'utf8').match(/建议预留\s*([0-9–]+)\s*小时/);
  if (!time) throw Error('缺少课时预算 ' + id);
  return [id, time[1]];
}));
const units = readUnits(lessons).map(({id, unit, title, anchor, file, practice, task, criterion}, index) => {
  const [exercise, section] = practice.split('#');
  const [question, correct, other, explanation] = questions[unit];
  const plain = text => text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/`/g, '');
  return {
    id, unit, title, stage: Math.ceil(Number(id.slice(1)) / 10), hours: budgets.get(id),
    task: plain(task), criterion: plain(criterion), lecture: materialUrl(file) + '#' + anchor,
    quiz: {question, options: (index % 5 < 2) ? [other, correct] : [correct, other], correct, explanation},
    practice: materialUrl(path.resolve(path.dirname(file), exercise)) + (section ? '#' + section : ''),
  };
});

app.get('/api/units', (_req, res) => res.json(units));
app.use(express.static(path.join(__dirname, 'public')));

// Only publish course material and the source files linked by its exercises.
const materialRoots = [DIR, 'ai-shop/learning', 'ai-shop/server', 'ai-shop/test'].map(dir => dir + '/');
const standalone = new Set(['README.md', 'ai-shop/README.md', 'ai-shop/L01-练习指引.md', 'ai-shop/package.json']);
app.get('/materials/*', (req, res) => {
  const file = path.resolve(ROOT, req.params[0]);
  const found = fs.statSync(file, {throwIfNoEntry: false});
  if (!found?.isFile()) return res.sendStatus(404);
  const relative = path.relative(ROOT, fs.realpathSync(file)).split(path.sep).join('/');
  if (!standalone.has(relative) && !materialRoots.some(prefix => relative.startsWith(prefix))) return res.sendStatus(404);
  const ext = path.extname(file).toLowerCase();
  if (ext === '.md') {
    res.set('Content-Security-Policy', "script-src 'none'; object-src 'none'; base-uri 'none'");
    const body = renderer.render(fs.readFileSync(file, 'utf8'), {headings: new Map()});
    return res.type('html').send('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + escape(path.basename(file, ext)) + '</title><link rel="stylesheet" href="/game.css"><main class="reader"><a href="/">← 关卡地图</a>' + body + '</main></html>');
  }
  if (['.svg', '.png', '.jpg', '.webp', '.mp4'].includes(ext)) return res.sendFile(file);
  if (['.mmd', '.json', '.sql', '.js', '.cjs', '.txt'].includes(ext)) return res.type('text/plain').send(fs.readFileSync(file, 'utf8'));
  res.sendStatus(404);
});

if (require.main === module) {
  const port = Number(process.env.LEARN_GAME_PORT || 4178);
  const server = app.listen(port, '127.0.0.1', () => console.log('工作台闯关  http://127.0.0.1:' + server.address().port));
  server.on('error', err => { console.error('启动失败', err.message); process.exitCode = 1; });
}
module.exports = app;
