'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {check, excluded} = require('../scripts/docs-check.cjs');
const {ROOT, OUTPUT, INDEX, build, readUnits} = require('../scripts/docs-build.cjs');

test('checks generated documents, practice navigation, lesson evidence and links in an isolated copy', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'course-docs-'));
  t.after(() => fs.rmSync(root,{recursive:true,force:true}));
  fs.cpSync(ROOT, root, {recursive:true, filter: p => !excluded(ROOT,p) && !/\.mp4$/i.test(p) && (!/^\.env(?:\.|$)/i.test(path.basename(p)) || path.basename(p) === '.env.example')});
  // This test checks local link existence. Decoding and hashes belong to the separate video job.
  const media = path.join(ROOT,'电商AI工作台学习计划/动画/assets');
  if (fs.existsSync(media)) for (const name of fs.readdirSync(media).filter(n => /\.mp4$/i.test(n))) {
    const target = path.join(root,'电商AI工作台学习计划/动画/assets',name);
    fs.mkdirSync(path.dirname(target),{recursive:true}); fs.writeFileSync(target,'');
  }
  for (const dir of ['personal','ai-shop/runtime','ai-shop/dist','ai-shop/build','ai-shop/coverage','video/out','video/.cache','.workbuddy']) {
    fs.mkdirSync(path.join(root,dir), {recursive:true});
    fs.writeFileSync(path.join(root,dir,'ignored.md'), '[broken](ignored-proof-missing.md)\n');
  }
  const baseline = check(root);
  assert.ok(!baseline.errors.some(e => e.includes('ignored-proof-missing')), 'ignored local files must not be scanned');
  assert.deepEqual(baseline.errors, [], 'isolated source copy starts valid');
  assert.equal(baseline.units, 42);
  assert.equal(baseline.unitDiagrams, 84);
  const markdown = path.join(root,'README.md');
  const original = fs.readFileSync(markdown,'utf8');
  fs.appendFileSync(markdown, '\n[broken](missing-proof.md)\n[bad anchor](#missing-proof-anchor)\n');
  let errors = check(root).errors;
  assert.ok(errors.some(e => e.includes('missing missing-proof.md')), errors.join('\n'));
  assert.ok(errors.some(e => e.includes('missing anchor #missing-proof-anchor')), errors.join('\n'));
  fs.writeFileSync(markdown,original);
  const aggregate = path.join(root,OUTPUT);
  const index = path.join(root, INDEX);
  const originalIndex = fs.readFileSync(index, 'utf8');
  fs.appendFileSync(aggregate,'stale\n');
  fs.appendFileSync(index, 'stale\n');
  errors = check(root).errors;
  assert.ok(errors.some(e => e.includes('aggregate is stale')), errors.join('\n'));
  assert.ok(errors.some(e => e.includes('unit index is stale')), errors.join('\n'));
  fs.writeFileSync(aggregate,build(root));
  assert.equal(fs.readFileSync(aggregate,'utf8'),build(root));
  fs.writeFileSync(index, originalIndex);

  const splitPractice = path.join(root, 'ai-shop/learning/starters/L19/README.md');
  const splitSource = fs.readFileSync(splitPractice, 'utf8');
  // All targets still exist. The first section must point back to itself.
  fs.writeFileSync(splitPractice, splitSource.replace('#unit-l19-1)', '#unit-l19-2)'));
  const ordinaryPractice = path.join(root, 'ai-shop/learning/starters/L01/README.md');
  const ordinarySource = fs.readFileSync(ordinaryPractice, 'utf8');
  fs.writeFileSync(ordinaryPractice, ordinarySource.replace('#unit-l01)', ')'));
  errors = check(root).errors;
  assert.ok(errors.some(e => e.includes('L19.1: expected practice return link')), errors.join('\n'));
  assert.ok(errors.some(e => e.includes('L01: expected practice return link')), errors.join('\n'));
  fs.writeFileSync(ordinaryPractice, ordinarySource);
  fs.writeFileSync(splitPractice, splitSource.replace(/^### L19\.2 .+$/m, '### L19.2 错误单元标题'));
  const extraPractice = path.join(root, 'ai-shop/learning/starters/L20/README.md');
  const extraSource = fs.readFileSync(extraPractice, 'utf8');
  fs.appendFileSync(extraPractice, '\n<a id="practice-l20-4"></a>\n### L20.4 多余练习\n');
  errors = check(root).errors;
  assert.ok(errors.some(e => e.includes('L19.2: practice title differs')), errors.join('\n'));
  assert.ok(errors.some(e => e.includes('L20: unexpected number of practice sections')), errors.join('\n'));
  fs.writeFileSync(splitPractice, splitSource);
  fs.writeFileSync(extraPractice, extraSource);

  const lesson = path.join(root,'电商AI工作台学习计划/逐课学习/L01-单文件AI对话接口.md');
  const source = fs.readFileSync(lesson, 'utf8');
  for (const label of ['动手任务', '完成标准']) {
    fs.writeFileSync(lesson, source.replace(new RegExp('^\\*\\*' + label + '\\*\\*[^\\r\\n]*', 'm'), '**' + label + '**'));
    assert.throws(() => readUnits([{id: 'L01', file: lesson}]), /L01: check the unit/);
  }
  const firstInput = /(当前固定用例的第一个输入为：[\s\S]*?"question":\s*")什么是HTTP(")/;
  assert.match(source, firstInput);
  fs.writeFileSync(lesson, source.replace(firstInput, '$1被篡改的输入$2'));
  errors = check(root).errors;
  assert.ok(errors.some(e => e.includes('L01: case mismatch')), errors.join('\n'));
  const cases = path.join(root,'ai-shop/learning/starters/L03/cases.json');
  const casesData = JSON.parse(fs.readFileSync(cases,'utf8'));
  casesData.cases[1].expected.status = 999;
  fs.writeFileSync(cases, JSON.stringify(casesData));
  errors = check(root).errors;
  assert.ok(errors.some(e => e.includes('L03: case mismatch')), errors.join('\n'));
  const diagram = path.join(root,'电商AI工作台学习计划/图解/L03-商品主练习-流程图.mmd');
  fs.appendFileSync(diagram, '\n  BROKEN["changed source"]\n');
  const splitLesson = path.join(root,'电商AI工作台学习计划/逐课学习/L19-电商类目知识库RAG.md');
  fs.writeFileSync(splitLesson, fs.readFileSync(splitLesson,'utf8').replace('](../图解/L19.2-思维导图.svg)', '](../图解/L19.1-思维导图.svg)'));
  fs.writeFileSync(lesson, source.replace('[流程图](#unit-l01-flow)', '[流程图](#unit-l01-mind)'));
  errors = check(root).errors;
  assert.ok(errors.some(e => e.includes('L03: Mermaid source mismatch L03-商品主练习-流程图')), errors.join('\n'));
  assert.ok(errors.some(e => e.includes('L19.2: missing L19.2-思维导图')), errors.join('\n'));
  assert.ok(errors.some(e => e.includes('L01: missing shortcut to 流程图')), errors.join('\n'));
  const stepLesson = path.join(root,'电商AI工作台学习计划/逐课学习/L02-前端对话页面实现.md');
  fs.writeFileSync(stepLesson,fs.readFileSync(stepLesson,'utf8').replace('**本步操作与观察**','删除了一步的具体观察'));
  errors = check(root).errors;
  assert.ok(errors.some(e => e.includes('L02: teaching contract')), errors.join('\n'));
  const feynmanLesson = path.join(root,'电商AI工作台学习计划/逐课学习/L04-智能文本摘要工具.md');
  fs.writeFileSync(feynmanLesson,fs.readFileSync(feynmanLesson,'utf8').replace(/\| max_tokens为什么不能代替字符计数？[^\n]+\n/,''));
  errors = check(root).errors;
  assert.ok(errors.some(e => e.includes('L04: teaching contract')), errors.join('\n'));
});
