'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {bookIntro, indexIntro, stages} = require('./docs-intro.cjs');
const ROOT = path.resolve(__dirname, '../..');
const DIR = '电商AI工作台学习计划';
const OUTPUT = `${DIR}/L01-L30-完整带学讲义.md`;
const INDEX = `${DIR}/逐课学习/README-学习顺序.md`;
const splitLessons = new Set(['L19', 'L20', 'L21', 'L23', 'L28', 'L30']);
const order = [...Array.from({length: 22}, (_, i) => i + 1), 24, 25, 23, 26, 27, 28, 29, 30];
function lessonFiles(root) {
  const dir = path.join(root, DIR, '逐课学习');
  const files = fs.readdirSync(dir);
  return order.map(n => {
    const id = `L${String(n).padStart(2, '0')}`;
    const matches = files.filter(f => f.startsWith(`${id}-`) && f.endsWith('.md'));
    if (matches.length !== 1) throw new Error(`${id}: expected one lesson, found ${matches.length}`);
    return {id, file: path.join(dir, matches[0])};
  });
}
function readUnits(lessons) {
  return lessons.flatMap(({id, file}) => {
    const source = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    const headings = [...source.matchAll(/^<a id="(unit-[^"\n]+)"><\/a>\n+#{2,3} (L\d{2}(?:\.\d+)?) ([^\n]+)$/gm)];
    const expected = splitLessons.has(id) ? [1, 2, 3].map(n => `${id}.${n}`) : [id];
    if (headings.map(m => m[2]).join() !== expected.join()) {
      throw Error(`${id}: expected unit headings ${expected.join(', ')}`);
    }
    return headings.map((match, i) => {
      const [heading, anchor, unit, title] = match;
      const key = unit.toLowerCase().replace('.', '-');
      const start = match.index + heading.length;
      const block = source.slice(start, headings[i + 1]?.index).split(/^#{1,3} /m)[0];
      const practice = `../../ai-shop/learning/starters/${id}/README.md` + (splitLessons.has(id) ? `#practice-${key}` : '');
      const task = block.match(/^\*\*动手任务\*\*[：:]?[ \t]+(\S.*)$/m);
      const criterion = block.match(/^\*\*完成标准\*\*[：:]?[ \t]+(\S.*)$/m);
      if (anchor !== `unit-${key}` || !task || !criterion || !block.includes(`[单元练习](${practice})`)) {
        throw Error(`${unit}: check the unit anchor, task, completion criterion and practice link`);
      }
      return {id, unit, title: title.trim(), file, anchor, practice, task: task[1], criterion: criterion[1], summary: criterion[1].split('。')[0].trim()};
    });
  });
}

function unitIndex(units) {
  const lines = [indexIntro.trimEnd()];
  let number = 0;
  for (const {first, last, heading, note} of stages) {
    lines.push('', `## ${heading}`, '', note, '',
      '| 顺序 | 单元讲义 | 动手入口 | 完成时先核对 |', '| --- | --- | --- | --- |');
    for (const entry of units.filter(u => u.id >= first && u.id <= last)) {
      const page = `./${path.basename(entry.file)}#${entry.anchor}`;
      number++;
      lines.push(`| ${number} | [${entry.unit} ${entry.title}](${page}) | [练习](${entry.practice}) | ${entry.summary.replace(/\|/g, '\\|')} |`);
    }
  }
  return lines.join('\n') + '\n';
}

function build(root = ROOT, lessons = lessonFiles(root), units = readUnits(lessons)) {
  const chapterFiles = new Map(lessons.map(({id,file}) => [path.resolve(file), id.toLowerCase()]));
  const outputDir = path.join(root, DIR);
  const chapters = lessons.map(({file}) => {
    const source = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').trim();
    return source.replace(/(!?\[[^\]]*\]\()([^\s)]+)(\))/g, (all, start, target, end) => {
      if (/^(?:[a-z][\w+.-]*:|#|\/)/i.test(target)) return all;
      const [name, fragment] = target.split('#');
      const resolved = path.resolve(path.dirname(file), decodeURI(name));
      if (chapterFiles.has(resolved) && !fragment) return `${start}#${chapterFiles.get(resolved)}${end}`;
      let relative = path.relative(outputDir, resolved).split(path.sep).join('/');
      if (!relative) relative = '.';
      return `${start}${relative}${fragment ? `#${fragment}` : ''}${end}`;
    });
  });
  const contents = units.map(({unit, title, anchor}, i) => `| ${i + 1} | [${unit} ${title}](#${anchor}) |`).join('\n');
  return bookIntro(contents) + chapters.join('\n\n---\n') + '\n';
}
if (require.main === module) {
  try {
    const lessons = lessonFiles(ROOT);
    const units = readUnits(lessons);
    const book = build(ROOT, lessons, units);
    const index = unitIndex(units);
    fs.writeFileSync(path.join(ROOT, OUTPUT), book);
    fs.writeFileSync(path.join(ROOT, INDEX), index);
    console.log(`Generated ${OUTPUT} and ${INDEX} (${units.length} learning units)`);
  }
  catch (e) { console.error(e.message); process.exitCode = 1; }
}
module.exports = {ROOT, DIR, OUTPUT, INDEX, order, lessonFiles, readUnits, unitIndex, build};
