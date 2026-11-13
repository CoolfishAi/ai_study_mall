'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { inspectStep, main } = require('../learning/step.cjs');

test('单步观察保留TODO前调用证据，不把半成品宣布为通过', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'learning-step-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const modulePath = path.join(dir, 'exercise.cjs');
  fs.writeFileSync(modulePath, "exports.execute=async(i,c)=>{await c.model.generate([]);throw c.todo('继续TODO-3')}");
  const scenario = { input: { question: '测试' }, expected: { status: 200, body: { code: 0 } } };
  const pending = await inspectStep(modulePath, 'L01', scenario);
  assert.equal(pending.code, 2); assert.equal(pending.kind, 'todo');
  assert.equal(pending.observation.calls.model, 1);
  assert.equal(pending.observation.events.length, 2);
  fs.writeFileSync(modulePath, "exports.execute=async()=>({status:400,body:{code:1}})");
  assert.equal((await inspectStep(modulePath, 'L01', scenario)).code, 1);
  fs.writeFileSync(modulePath, "exports.execute=async()=>({status:200,body:{code:0}})");
  assert.equal((await inspectStep(modulePath, 'L01', scenario)).code, 0);
  fs.writeFileSync(modulePath, "exports.execute=async()=>{while(true){}}");
  const stuck = await inspectStep(modulePath, 'L01', scenario, 100);
  assert.equal(stuck.code, 1); assert.equal(stuck.kind, 'timeout');
});

test('单步入口拒绝非法课程或场景，不执行任意模块', async () => {
  await assert.rejects(main(['../other', '1']), /课程号/);
  await assert.rejects(main(['L01', '0']), /用法/);
  await assert.rejects(main(['L01', '999']), /范围/);
});
