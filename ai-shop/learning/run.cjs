'use strict';

const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { Worker } = require('node:worker_threads');
const { validateProduct } = require('./contracts.cjs');

function getLesson(id) {
  if (!/^L(?:0[1-9]|[12]\d|30)$/.test(id || '')) throw new Error('课程号必须是L01到L30');
  const folder = path.join(__dirname, 'starters', id);
  return { ...JSON.parse(fs.readFileSync(path.join(folder, 'cases.json'), 'utf8')), folder };
}

function subset(actual, expected, label = 'output') {
  if (expected && typeof expected === 'object' && !Array.isArray(expected)) {
    assert.ok(actual && typeof actual === 'object' && !Array.isArray(actual), `${label}应为对象`);
    for (const [key, value] of Object.entries(expected)) subset(actual[key], value, `${label}.${key}`);
  } else assert.deepEqual(actual, expected, `${label}与预期不一致`);
}

function executeCase(modulePath, lessonId, scenario, timeoutMs = 2000, options = {}) {
  return new Promise(resolve => {
    const worker = new Worker(path.join(__dirname, 'worker.cjs'), {
      workerData: { modulePath, lessonId, case: scenario, diagnostic: options.diagnostic === true },
    });
    let settled = false;
    const finish = async result => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      await worker.terminate();
      resolve(result);
    };
    const timer = setTimeout(() => finish({ kind: 'timeout', message: '练习超时；检查循环与未结束的等待' }), timeoutMs);
    worker.once('message', finish);
    worker.once('error', error => finish({ kind: 'error', message: error.message }));
    worker.once('exit', code => {
      if (!settled) finish({ kind: 'error', message: `练习未返回结果，退出码${code}` });
    });
  });
}

function verifyResult(result, scenario) {
  assert.equal(result.kind, 'result', result.message || '没有练习结果');
  subset(result.output, scenario.expected);
  if (scenario.calls) subset(result.calls, scenario.calls, 'calls');
  if (scenario.product_count !== undefined) assert.equal(result.products.length, scenario.product_count);
  if (scenario.note_count !== undefined) assert.equal(result.notes.length, scenario.note_count);
  if (scenario.record_count !== undefined) assert.equal(result.records.length, scenario.record_count);
  if (scenario.validate_product) {
    const row = result.output.body.data.product;
    validateProduct(row);
    const saved = result.products.find(product => product.id === row.id);
    assert.ok(saved, '返回的商品ID必须真的存在于store');
    assert.deepEqual(saved, row, '返回结果必须等于实际保存的数据');
  }
  if (scenario.stored) {
    const row = result.products.find(product => product.id === scenario.stored.id);
    subset(row, scenario.stored, 'stored');
  }
  if (scenario.validate_history) {
    const data = result.output.body.data;
    assert.ok(Array.isArray(data.history));
    assert.equal(data.history.length, data.history_length);
    assert.ok(data.history.length <= 20 && data.history.length % 2 === 0);
    data.history.forEach((message, index) => {
      assert.equal(message.role, index % 2 === 0 ? 'user' : 'assistant');
      assert.equal(typeof message.content, 'string');
    });
  }
  for (const secret of scenario.forbidden_strings || []) assert.ok(!JSON.stringify(result).includes(secret), '结果或观察记录泄漏了不应返回的原文');
}

async function main(args) {
  const id = args[0];
  const lesson = getLesson(id);
  console.log(`${id} ${lesson.title}\n练习入口：${path.join(lesson.folder, 'exercise.cjs')}\n${lesson.focus}`);
  if (!args.includes('--check')) {
    console.log('运行环境已就绪；练习尚未因此完成。填写TODO后执行：pnpm learn ' + id + ' --check');
    for (const scenario of lesson.cases) console.log(JSON.stringify({ case: scenario.name, input: scenario.input, expected: scenario.expected }, null, 2));
    return 0;
  }
  let todo = 0; let failed = 0;
  for (const scenario of lesson.cases) {
    const result = await executeCase(path.join(lesson.folder, 'exercise.cjs'), id, scenario);
    if (result.kind === 'todo') { todo++; console.log(`待实现：${scenario.name}；${result.message}`); continue; }
    try { verifyResult(result, scenario); console.log(`通过：${scenario.name}`); }
    catch (error) { failed++; console.log(`未通过：${scenario.name}；${error.message}`); }
  }
  console.log(`结果：${lesson.cases.length - todo - failed}通过，${todo}待实现，${failed}未通过。这里只验证核心逻辑；页面／数据库／真实服务与费曼验收另做。`);
  return failed ? 1 : todo ? 2 : 0;
}

if (require.main === module) main(process.argv.slice(2)).then(code => { process.exitCode = code; }).catch(error => {
  console.error(error.message); process.exitCode = 1;
});

module.exports = { getLesson, subset, executeCase, verifyResult, main };
