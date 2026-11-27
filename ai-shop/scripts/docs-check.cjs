'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {ROOT, DIR, OUTPUT, INDEX, lessonFiles, readUnits, unitIndex, build} = require('./docs-build.cjs');
// Match the repository's local and generated directory rules in both Git and copied trees.
function excluded(root, p) {
  const relative = path.relative(root,p).split(path.sep).join('/');
  return ['.git','node_modules','.codegraph','.workbuddy','logs'].includes(path.basename(p)) ||
    ['personal','ai-shop/runtime','ai-shop/dist','ai-shop/build','ai-shop/coverage','video/out','video/.cache'].includes(relative);
}
function walk(root, dir = root) {
  return fs.readdirSync(dir, {withFileTypes:true}).flatMap(e => {
    const p = path.join(dir,e.name);
    if (e.isSymbolicLink() || excluded(root,p)) return [];
    return e.isDirectory() ? walk(root,p) : [p];
  });
}
function withoutFences(s) { return s.replace(/^\s*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\s*\1\s*$/gm, ''); }
function anchors(s) {
  const out = new Set(); const counts = new Map();
  s = withoutFences(s);
  for (const m of s.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)) out.add(m[1]);
  for (const m of s.matchAll(/^ {0,3}#{1,6}\s+(.+?)\s*#*\s*$/gm)) {
    const slug = m[1].trim().toLowerCase().replace(/<[^>]*>/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[^\p{L}\p{N}_\-\s]/gu, '').replace(/\s/g, '-');
    const count = counts.get(slug) || 0; counts.set(slug, count + 1); out.add(slug + (count ? `-${count}` : ''));
  }
  return out;
}
function checkPracticeLinks(root, lesson, units) {
  const readme = path.join(root, 'ai-shop/learning/starters', lesson.id, 'README.md');
  const source = withoutFences(fs.readFileSync(readme, 'utf8').replace(/\r\n/g, '\n'));
  const lessonPath = path.relative(path.dirname(readme), lesson.file).split(path.sep).join('/');
  // Keep each return link scoped to its practice section. Another valid unit link on
  // the same page must not mask a swapped or missing destination.
  const sections = source.split(/^<a id="(practice-[^"\n]+)"><\/a>[ \t]*$/m);
  const expectedSections = units.filter(unit => unit.practice.includes('#')).length;
  assert.equal((sections.length - 1) / 2, expectedSections, `${lesson.id}: unexpected number of practice sections`);
  for (const unit of units) {
    let body = source;
    let label = '本课学习单';
    const practiceAnchor = unit.practice.split('#')[1];
    if (practiceAnchor) {
      const start = sections.indexOf(practiceAnchor);
      assert.ok(start >= 0 && start === sections.lastIndexOf(practiceAnchor), `${unit.unit}: expected one #${practiceAnchor} section`);
      const [heading, ...lines] = sections[start + 1].trimStart().split('\n');
      assert.equal(heading.trimEnd(), `### ${unit.unit} ${unit.title}`, `${unit.unit}: practice title differs from lesson`);
      body = lines.join('\n').split(/^#{1,3} /m)[0];
      label = '返回本单元讲义';
    }
    const expected = `${lessonPath}#${unit.anchor}`;
    const links = [...body.matchAll(/\[([^\]]+)\]\(([^)\n]+)\)/g)].filter(match => match[1] === label);
    assert.ok(links.length === 1 && links[0][2] === expected, `${unit.unit}: expected practice return link to ${expected}`);
  }
}

function checkDiagram(root, section, name) {
  const target = `../图解/${name}.svg`;
  const escapedTarget = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = '!\\[[^\\]]*\\]\\(' + escapedTarget + '\\)\\s*<details>\\s*<summary>[^<]*</summary>\\s*`{3}mermaid\\s*\\n([\\s\\S]*?)\\n`{3}\\s*</details>';
  const match = new RegExp(pattern).exec(section);
  if (!match) throw Error(`missing ${name} image or embedded Mermaid`);
  const base = path.join(root, DIR, '图解', name);
  if (!fs.existsSync(base + '.svg')) throw Error(`missing ${name}.svg`);
  const stored = fs.readFileSync(base + '.mmd', 'utf8').replace(/\r\n/g, '\n').trim();
  if (stored !== match[1].replace(/\r\n/g, '\n').trim()) throw Error(`Mermaid source mismatch ${name}`);
}

function check(root = ROOT) {
  const errors = []; const fail = msg => errors.push(msg);
  const rel = p => path.relative(root,p).split(path.sep).join('/');
  let lessons = [];
  let units = [];
  try {
    lessons = lessonFiles(root);
    units = readUnits(lessons);
    const book = fs.readFileSync(path.join(root, OUTPUT), 'utf8').replace(/\r\n/g, '\n');
    const index = fs.readFileSync(path.join(root, INDEX), 'utf8').replace(/\r\n/g, '\n');
    if (book !== build(root, lessons, units)) fail(`${OUTPUT}: aggregate is stale; run docs:build`);
    if (index !== unitIndex(units)) fail(`${INDEX}: unit index is stale; run docs:build`);
  }
  catch(e) { fail(`build: ${e.message}`); }
  const files = walk(root); const markdown = files.filter(f => /\.md$/i.test(f));
  const anchorCache = new Map();
  for (const file of markdown) {
    const contents = withoutFences(fs.readFileSync(file,'utf8'));
    const links = [...contents.matchAll(/!?\[[^\]]*\]\((<[^>]+>|[^\s)]+)(?:\s+['"][^)]*['"])?\)/g)].map(m => m[1].replace(/^<|>$/g,''));
    for (const m of contents.matchAll(/\b(?:href|src)\s*=\s*["']([^"']+)["']/gi)) links.push(m[1]);
    for (const target of links) {
      if (/^(?:https?:|mailto:|tel:|data:|javascript:|\/\/)/i.test(target)) continue;
      try {
        const parts = target.split('#'); let name = decodeURIComponent(parts.shift().split('?')[0]); const fragment = decodeURIComponent(parts.join('#'));
        if (/^[a-z]:[\\/]/i.test(name)) {
          const normalized = name.replace(/\\/g,'/'); const marker = '/ai_project/';
          const pos = normalized.toLowerCase().indexOf(marker); if (pos < 0) { fail(`${rel(file)}: external absolute path ${target}`); continue; }
          name = path.join(root, normalized.slice(pos + marker.length));
        }
        const dest = name ? (path.isAbsolute(name) ? name : path.resolve(path.dirname(file),name)) : file;
        if (!fs.existsSync(dest)) { fail(`${rel(file)}: missing ${target}`); continue; }
        const stat = fs.statSync(dest);
        if (fragment && stat.isFile() && /\.md$/i.test(dest)) {
          if (!anchorCache.has(dest)) anchorCache.set(dest, anchors(fs.readFileSync(dest,'utf8')));
          if (!anchorCache.get(dest).has(fragment)) fail(`${rel(file)}: missing anchor ${target}`);
        }
      } catch(e) { fail(`${rel(file)}: invalid link ${target}: ${e.message}`); }
    }
  }
  let snippets = 0; let scenarios = 0; let diagrams = 0; let teachingLessons = 0;
  let unitDiagrams = 0;
  for (const lesson of lessons) {
    const {id, file} = lesson;
    const lessonUnits = units.filter(unit => unit.id === id);
    if (lessonUnits.length) {
      try { checkPracticeLinks(root, lesson, lessonUnits); }
      catch (e) { fail(`ai-shop/learning/starters/${id}/README.md: ${e.message}`); }
    }
    const s = fs.readFileSync(file,'utf8');
    try {
      const data = JSON.parse(fs.readFileSync(path.join(root,'ai-shop/learning/starters',id,'cases.json'),'utf8'));
      for (const [label, expected] of [['当前固定用例的第一个输入为：',data.cases[0].input],['这个正常用例的最低输出要求为：',data.cases[0].expected]]) {
        const after = s.split(label)[1]; const match = after && after.match(/```json\s*\n([\s\S]*?)\n```/);
        if (!match) throw Error(`missing ${label}`);
        assert.deepStrictEqual(JSON.parse(match[1]), expected, label);
      }
      const sections = [...s.matchAll(/^### 场景(\d+)：([^\r\n]+)\s*\n([\s\S]*?)(?=^### 场景\d+：|^## |(?![\s\S]))/gm)];
      assert.equal(sections.length, data.cases.length, 'scenario count');
      sections.forEach((section, i) => {
        const scenario = data.cases[i];
        assert.equal(Number(section[1]), i + 1, 'scenario order');
        assert.equal(section[2].trim(), scenario.name, 'scenario name');
        const blocks = [...section[3].matchAll(/```json\s*\n([\s\S]*?)\n```/g)];
        assert.equal(blocks.length, 2, 'scenario JSON blocks');
        assert.deepStrictEqual(JSON.parse(blocks[0][1]), scenario.input, 'scenario input');
        assert.deepStrictEqual(JSON.parse(blocks[1][1]), scenario.expected, 'scenario expected');
        scenarios++;
      });
    } catch(e) { fail(`${id}: case mismatch: ${e.message}`); }
    const js = [...s.matchAll(/```(?:js|javascript)\s*\n([\s\S]*?)\n```/g)];
    if (js.length !== 3) fail(`${id}: expected 3 JavaScript snippets, found ${js.length}`);
    for (const [i,m] of js.entries()) { snippets++; try { new vm.Script(`(async function(){\n${m[1]}\n})`); } catch(e) { fail(`${id}: snippet ${i+1}: ${e.message}`); } }
    try {
      for (const heading of ['上课前：先确认你能接上这一课', '用大白话先串起来', '先看整个流程', '再把架构打开：文件怎样分工', '**工程落点（路径相对ai-shop/，README与personal等另标）**', '讲完再核对：本课追问的过关证据']) {
        assert.ok(s.includes(heading), `missing ${heading}`);
      }
      for (const marker of ['**本步操作与观察**', '**单场景观察命令**', '**工程验收证据**']) {
        assert.equal(s.split(marker).length - 1, 3, `expected three ${marker}`);
      }
      const stepCommands = [...s.matchAll(/\*\*单场景观察命令\*\*：`pnpm learn:step (L\d{2}) (\d+)`/g)];
      assert.equal(stepCommands.length, 3, 'step command format');
      const cases = JSON.parse(fs.readFileSync(path.join(root,'ai-shop/learning/starters',id,'cases.json'),'utf8')).cases;
      for (const m of stepCommands) { assert.equal(m[1], id, 'step command lesson'); assert.ok(cases[Number(m[2])-1], 'step command scenario'); }
      const questionSection = s.split('### 第一轮：合上文档讲3–5分钟')[1]?.split('### 讲完再核对：')[0] || '';
      const questions = [...questionSection.matchAll(/^\d\. (.+)$/gm)].map(m => m[1].trim());
      assert.equal(questions.length, 3, 'three independent Feynman questions');
      const rubric = s.split('| 追问 | 能说明这些才算讲清 | 讲不清时怎样补练 |')[1]?.split('</details>')[0] || '';
      const rows = rubric.split('\n').filter(l => l.startsWith('| ') && !l.startsWith('| ---')).map(l => l.split('|').slice(1,-1).map(c=>c.trim()));
      assert.equal(rows.length, 3, 'three Feynman criteria and repairs');
      rows.forEach((row,i) => { assert.equal(row[0],questions[i], 'criterion matches question'); assert.equal(row.length,3); assert.ok(row[1].length>10 && row[2].length>10, 'nonempty criterion and repair'); });
      assert.ok(!s.includes('先预测相关用例会发生什么，再执行'), 'old generic step check remains');
      teachingLessons++;
    } catch(e) { fail(`${id}: teaching contract: ${e.message}`); }
    const chapterPrefix = id === 'L03' ? 'L03-商品主练习' : id;
    for (const kind of ['流程图','模块职责图','思维导图']) {
      try { checkDiagram(root, s, `${chapterPrefix}-${kind}`); diagrams++; }
      catch (e) { fail(`${id}: ${e.message}`); }
    }
    for (const unit of lessonUnits) {
      const exercise = `[单元练习](${unit.practice})`;
      const section = s.slice(s.indexOf(exercise)).split(/\n(?:#{1,3} |<a id="unit-)/)[0];
      for (const [kind, suffix] of [['流程图','flow'], ['思维导图','mind']]) {
        try {
          if (unit.unit === id) {
            const anchor = `${unit.anchor}-${suffix}`;
            const afterAnchor = s.split(`<a id="${anchor}"></a>`)[1]?.trimStart().split(/\r?\n/)[0];
            if (!section.includes(`[${kind}](#${anchor})`) || !afterAnchor?.endsWith(`(../图解/${chapterPrefix}-${kind}.svg)`)) {
              throw Error(`missing shortcut to ${kind}`);
            }
          } else {
            checkDiagram(root, section, `${unit.unit}-${kind}`);
          }
          unitDiagrams++;
        } catch (e) { fail(`${unit.unit}: ${e.message}`); }
      }
    }
  }
  for (const file of files.filter(f => /\.svg$/i.test(f))) {
    const xml = fs.readFileSync(file,'utf8'); const stack = []; let rootCount=0;
    const stripped = xml.replace(/<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>/g,'');
    for (const m of stripped.matchAll(/<([^>]+)>/g)) {
      const t=m[1].trim(); if (t.startsWith('!')) continue;
      if (t.startsWith('/')) { const name=t.slice(1).trim(); if (stack.pop() !== name) { fail(`${rel(file)}: malformed XML closing ${name}`); break; } }
      else { const name=(t.match(/^[\w:.-]+/) || [])[0]; if (!name) { fail(`${rel(file)}: malformed XML tag`); break; } if (!stack.length) { rootCount++; if (name !== 'svg') fail(`${rel(file)}: XML root is not svg`); } if (!t.endsWith('/')) stack.push(name); }
    }
    if (stack.length || rootCount !== 1) fail(`${rel(file)}: malformed XML structure`);
    if (file.includes(`${path.sep}图解${path.sep}`) && !fs.existsSync(file.replace(/\.svg$/i,'.mmd'))) fail(`${rel(file)}: missing Mermaid source`);
  }
  for (const file of files.filter(f => /\.mmd$/i.test(f) && f.includes(`${path.sep}图解${path.sep}`))) if (!fs.existsSync(file.replace(/\.mmd$/i,'.svg'))) fail(`${rel(file)}: missing SVG`);
  return {errors, markdown: markdown.length, lessons: lessons.length, units: units.length, snippets, scenarios, diagrams, unitDiagrams, teachingLessons};
}
if (require.main === module) { const result = check(); for (const e of result.errors) console.error(e); console.log(`Checked ${result.markdown} Markdown files, ${result.lessons} lessons, ${result.units} units, ${result.snippets} JS snippets, ${result.scenarios} scenarios, ${result.diagrams} chapter diagrams, ${result.unitDiagrams} unit diagram references, ${result.teachingLessons} teaching contracts; ${result.errors.length} errors. Mermaid rendering and personal mastery are not validated.`); if (result.errors.length) process.exitCode=1; }
module.exports = {check, anchors, excluded};
