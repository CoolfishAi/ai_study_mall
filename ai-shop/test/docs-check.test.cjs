'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {check, excluded} = require('../scripts/docs-check.cjs');
const {ROOT, OUTPUT, build} = require('../scripts/docs-build.cjs');

test('detects broken links, anchors, aggregate, and lesson cases in an isolated copy', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'course-docs-'));
  t.after(() => fs.rmSync(root,{recursive:true,force:true}));
  fs.cpSync(ROOT, root, {recursive:true, filter: p => !excluded(ROOT,p) && (!/^\.env(?:\.|$)/i.test(path.basename(p)) || path.basename(p) === '.env.example')});
  for (const dir of ['personal','ai-shop/runtime','ai-shop/dist','ai-shop/build','ai-shop/coverage','.workbuddy']) {
    fs.mkdirSync(path.join(root,dir), {recursive:true});
    fs.writeFileSync(path.join(root,dir,'ignored.md'), '[broken](ignored-proof-missing.md)\n');
  }
  assert.ok(!check(root).errors.some(e => e.includes('ignored-proof-missing')), 'ignored local files must not be scanned');
  const markdown = path.join(root,'README.md');
  const original = fs.readFileSync(markdown,'utf8');
  fs.appendFileSync(markdown, '\n[broken](missing-proof.md)\n[bad anchor](#missing-proof-anchor)\n');
  let errors = check(root).errors;
  assert.ok(errors.some(e => e.includes('missing missing-proof.md')), errors.join('\n'));
  assert.ok(errors.some(e => e.includes('missing anchor #missing-proof-anchor')), errors.join('\n'));
  fs.writeFileSync(markdown,original);
  const aggregate = path.join(root,OUTPUT);
  fs.appendFileSync(aggregate,'stale\n');
  errors = check(root).errors;
  assert.ok(errors.some(e => e.includes('aggregate is stale')), errors.join('\n'));
  fs.writeFileSync(aggregate,build(root));
  assert.equal(fs.readFileSync(aggregate,'utf8'),build(root));
  const lesson = path.join(root,'电商AI工作台学习计划/逐课学习/L01-单文件AI对话接口.md');
  fs.writeFileSync(lesson,fs.readFileSync(lesson,'utf8').replace('什么是HTTP','被篡改的输入'));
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
  errors = check(root).errors;
  assert.ok(errors.some(e => e.includes('L03: Mermaid source mismatch L03-商品主练习-流程图')), errors.join('\n'));
});
