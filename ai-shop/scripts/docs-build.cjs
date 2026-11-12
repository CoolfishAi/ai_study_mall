'use strict';
const fs = require('node:fs');
const path = require('node:path');
const intro = require('./docs-intro.cjs');
const ROOT = path.resolve(__dirname, '../..');
const DIR = '电商AI工作台学习计划';
const OUTPUT = `${DIR}/L01-L30-完整带学讲义.md`;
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
function build(root = ROOT) {
  const lessons = lessonFiles(root);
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
  return intro.replace(/\r\n/g, '\n') + chapters.join('\n\n---\n') + '\n';
}
if (require.main === module) {
  try { fs.writeFileSync(path.join(ROOT, OUTPUT), build()); console.log(`Generated ${OUTPUT}`); }
  catch (e) { console.error(e.message); process.exitCode = 1; }
}
module.exports = {ROOT, DIR, OUTPUT, order, lessonFiles, build};
