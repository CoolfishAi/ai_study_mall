'use strict';
const path = require('node:path');
const { getLesson, executeCase, verifyResult } = require('./run.cjs');

async function inspectStep(modulePath, id, scenario, timeoutMs = 2000) {
  const result = await executeCase(modulePath, id, scenario, timeoutMs, { diagnostic: true });
  const observation = result.trace || (result.kind === 'result' ? {
    calls: result.calls, events: result.events, note_count: result.notes.length,
    record_count: result.records.length, product_count: result.products.length,
  } : null);
  let code = result.kind === 'todo' ? 2 : 1;
  let message = result.message || '没有有效结果';
  if (result.kind === 'result') {
    try { verifyResult(result, scenario); code = 0; message = '当前场景通过；不代表整课、工程或本人验收通过'; }
    catch (error) { message = error.message; }
  }
  return { code, kind: result.kind, message, observation, ...(result.kind === 'result' ? { output: result.output } : {}) };
}

async function main(args) {
  if (args.length !== 2 || !/^[1-9]\d*$/.test(args[1])) throw new Error('用法：pnpm learn:step L01 1；最后的数字是cases.json中的场景序号，从1开始');
  const lesson = getLesson(args[0]);
  const scenario = lesson.cases[Number(args[1]) - 1];
  if (!scenario) throw new Error('场景序号超出本课范围');
  console.log(`${args[0]} 场景${args[1]}：${scenario.name}`);
  const report = await inspectStep(path.join(lesson.folder, 'exercise.cjs'), args[0], scenario);
  console.log(JSON.stringify(report, null, 2));
  console.log('这是单场景观察。TODO退出2、错误或不符合预期退出1、当前场景通过退出0；结课仍须全场景、工程和本人费曼验收。');
  return report.code;
}
if (require.main === module) main(process.argv.slice(2)).then(code => { process.exitCode = code; }).catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { inspectStep, main };
