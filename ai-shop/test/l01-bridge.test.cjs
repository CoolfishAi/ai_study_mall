'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp, createModel } = require('../learning/bridges/L01/app.cjs');
async function start(server) { await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); return `http://127.0.0.1:${server.address().port}`; }
async function post(url, question) { const r = await fetch(`${url}/api/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question }) }); return { status: r.status, body: await r.json() }; }
// 仅用于验证适配器，不写入学生练习。
async function implemented(input, context) {
  const q = input && input.question;
  if (typeof q !== 'string' || !q.trim() || q.length > 2000) return { status: 400, body: { code: 1 } };
  try {
    const answer = await context.model.generate({ messages: [{ role: 'system', content: '规则' }, { role: 'user', content: q.trim() }] });
    if (typeof answer !== 'string' || !answer.trim()) throw Error('empty');
    return { status: 200, body: { code: 0, data: { answer } } };
  } catch { return { status: 502, body: { code: 1, msg: 'AI服务异常，请稍后重试' } }; }
}
test('HTTP 适配正常、空白、上游失败及未完成练习', async t => {
  let calls = 0;
  const server = http.createServer(createApp({ execute: implemented, callLLM: async q => { calls++; if (q === '失败') throw Error('secret'); return '回答'; } }));
  const url = await start(server); t.after(() => new Promise(resolve => server.close(resolve)));
  assert.equal((await post(url, '  ')).status, 400); assert.equal(calls, 0);
  assert.deepEqual(await post(url, '你好'), { status: 200, body: { code: 0, data: { answer: '回答' } } });
  const failure = await post(url, '失败'); assert.equal(failure.status, 502); assert.equal(JSON.stringify(failure).includes('secret'), false); assert.equal(calls, 2);
  const todoServer = http.createServer(createApp({ execute: async (input, context) => { throw context.todo('未完成'); }, callLLM: async () => { throw Error('不得调用'); } }));
  const todoUrl = await start(todoServer); t.after(() => new Promise(resolve => todoServer.close(resolve)));
  const todo = await post(todoUrl, '你好'); assert.equal(todo.status, 501); assert.match(todo.body.msg, /尚未实现/);

});
test('默认路径加载 exercise 模块并执行其导出', async t => {
  const exercisePath = require.resolve('../learning/starters/L01/exercise.cjs');
  const previous = require.cache[exercisePath];
  let received;
  require.cache[exercisePath] = { id: exercisePath, filename: exercisePath, loaded: true, exports: {
    execute: async input => { received = input; return { status: 400, body: { code: 1, msg: '隔离测试' } }; },
  } };
  let app;
  try { app = createApp({ callLLM: async () => '不应调用' }); }
  finally { if (previous) require.cache[exercisePath] = previous; else delete require.cache[exercisePath]; }
  const server = http.createServer(app); const url = await start(server);
  t.after(() => new Promise(resolve => server.close(resolve)));
  assert.deepEqual(await post(url, '测试'), { status: 400, body: { code: 1, msg: '隔离测试' } });
  assert.deepEqual(received, { question: '测试' });
});
test('无效状态或未处理异常返回安全的最终响应', async t => {
  for (const execute of [async () => ({ status: 100, body: { code: 0 } }), async () => { throw Error('secret'); }]) {
    const server = http.createServer(createApp({ execute, callLLM: async () => '回答' }));
    const url = await start(server); t.after(() => new Promise(resolve => server.close(resolve)));
    const result = await post(url, '你好'); assert.equal(result.status, 500); assert.equal(JSON.stringify(result).includes('secret'), false);
  }
});
test('数组和对象消息适配，拒绝无法转成单轮问题的消息', async () => {
  const model = createModel(async q => q); const messages = [{ role: 'system', content: '规则' }, { role: 'user', content: '问题' }];
  assert.equal(await model.generate(messages), '问题'); assert.equal(await model.generate({ messages }), '问题');
  await assert.rejects(model.generate([{ role: 'user', content: '问题' }]));
});
test('假上游经现有 callLLM、练习桥接返回 HTTP JSON', async t => {
  let received;
  const provider = http.createServer(async (req, res) => {
    let raw = ''; for await (const chunk of req) raw += chunk;
    received = { url: req.url, body: JSON.parse(raw) };
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: ' 本地回答 ' } }] }));
  });
  const providerUrl = await start(provider); t.after(() => new Promise(resolve => provider.close(resolve)));
  const keys = ['DEEPSEEK_API_KEY', 'DEEPSEEK_BASE_URL', 'DEEPSEEK_MODEL', 'LLM_TIMEOUT_MS'];
  const saved = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  const originalCwd = process.cwd(); const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'l01-bridge-')); let callLLM;
  try {
    Object.assign(process.env, { DEEPSEEK_API_KEY: 'LOCAL_TEST_ONLY', DEEPSEEK_BASE_URL: providerUrl, DEEPSEEK_MODEL: 'test-model', LLM_TIMEOUT_MS: '1000' });
    process.chdir(emptyDir); // 不读取项目的真实 .env。
    ({ callLLM } = require('../server/services/ai'));
  } finally {
    process.chdir(originalCwd); for (const key of keys) saved[key] === undefined ? delete process.env[key] : process.env[key] = saved[key]; fs.rmdirSync(emptyDir);
  }
  const server = http.createServer(createApp({ execute: implemented, callLLM }));
  const url = await start(server); t.after(() => new Promise(resolve => server.close(resolve)));
  assert.deepEqual(await post(url, '测试问题'), { status: 200, body: { code: 0, data: { answer: '本地回答' } } });
  assert.equal(received.url, '/chat/completions'); assert.equal(received.body.messages[1].content, '测试问题'); assert.notEqual(received.body.messages[0].content, '规则');
});
