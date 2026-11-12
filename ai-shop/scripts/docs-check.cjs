'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {ROOT, DIR, OUTPUT, lessonFiles, build} = require('./docs-build.cjs');
// Match the repository's local and generated directory rules in both Git and copied trees.
function excluded(root, p) {
  const relative = path.relative(root,p).split(path.sep).join('/');
  return ['.git','node_modules','.codegraph','.workbuddy','logs'].includes(path.basename(p)) ||
    ['personal','ai-shop/runtime','ai-shop/dist','ai-shop/build','ai-shop/coverage'].includes(relative);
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
function check(root = ROOT) {
  const errors = []; const fail = msg => errors.push(msg);
  const rel = p => path.relative(root,p).split(path.sep).join('/');
  let lessons = [];
  try { lessons = lessonFiles(root); if (fs.readFileSync(path.join(root,OUTPUT),'utf8').replace(/\r\n/g,'\n') !== build(root)) fail(`${OUTPUT}: aggregate is stale; run docs:build`); }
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
  let snippets = 0; let scenarios = 0; let diagrams = 0;
  for (const {id,file} of lessons) {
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
    for (const kind of ['流程图','模块职责图','思维导图']) {
      const pattern = '!\\[[^\\]]*\\]\\(\\.\\./图解/(' + id + '-(?:商品主练习-)?' + kind + ')\\.svg\\)\\s*<details>[\\s\\S]*?```mermaid\\s*\\n([\\s\\S]*?)\\n```[\\s\\S]*?</details>';
      const image = new RegExp(pattern).exec(s);
      if (!image) { fail(`${id}: missing ${kind} reference or embedded Mermaid`); continue; }
      const base = path.join(root, DIR, '图解', image[1]);
      for (const ext of ['mmd','svg']) if (!fs.existsSync(`${base}.${ext}`)) fail(`${id}: missing ${image[1]}.${ext}`);
      if (fs.existsSync(`${base}.mmd`)) {
        const source = fs.readFileSync(`${base}.mmd`,'utf8').replace(/\r\n/g,'\n').trim();
        if (source !== image[2].replace(/\r\n/g,'\n').trim()) fail(`${id}: Mermaid source mismatch ${image[1]}`);
        diagrams++;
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
  return {errors, markdown: markdown.length, lessons: lessons.length, snippets, scenarios, diagrams};
}
if (require.main === module) { const result = check(); for (const e of result.errors) console.error(e); console.log(`Checked ${result.markdown} Markdown files, ${result.lessons} lessons, ${result.snippets} JS snippets, ${result.scenarios} scenarios, ${result.diagrams} diagrams; ${result.errors.length} errors. Mermaid rendering is not validated.`); if (result.errors.length) process.exitCode=1; }
module.exports = {check, anchors, excluded};
