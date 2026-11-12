const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const { once } = require('node:events');

const cwd = path.join(__dirname, '..');
const testKey = 'local-test-only';

function appEnv(baseURL, overrides = {}) {
  return {
    ...process.env,
    DEEPSEEK_API_KEY: testKey,
    DEEPSEEK_BASE_URL: baseURL,
    DEEPSEEK_MODEL: 'test-model',
    ZAI_API_KEY: '',
    ZAI_BASE_URL: '',
    ZAI_MODEL: '',
    PORT: '3000',
    LLM_TIMEOUT_MS: '200',
    ...overrides,
  };
}

async function startApp(t, env) {
  const child = spawn(process.execPath, ['-e', `
    const { createApp } = require('./server/app');
    const server = createApp().listen(0, '127.0.0.1', () => {
      console.log('READY ' + server.address().port);
    });
  `], { cwd, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  const exited = once(child, 'exit');
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) child.kill();
    await exited;
  });

  let output = '';
  let errors = '';
  child.stderr.on('data', chunk => { errors += chunk; });
  const port = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('测试服务启动超时')), 10000);
    const fail = err => { clearTimeout(timer); reject(err); };
    child.once('error', fail);
    child.once('exit', () => fail(new Error(`测试服务启动失败：${errors}`)));
    child.stdout.on('data', chunk => {
      output += chunk;
      const match = output.match(/READY (\d+)/);
      if (match) { clearTimeout(timer); resolve(Number(match[1])); }
    });
  });
  return `http://127.0.0.1:${port}`;
}

test('L01 HTTP接口与真实SDK的本地上游回归', { timeout: 20000 }, async t => {
  const calls = [];
  const provider = http.createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw);
    const question = body.messages[1].content;
    calls.push({ body, url: req.url, authorization: req.headers.authorization });
    if (question === 'timeout') return; // 等待SDK主动取消，不产生外部请求。

    res.setHeader('Content-Type', 'application/json');
    if (question.startsWith('error-')) {
      res.writeHead(Number(question.slice(6)));
      return res.end(JSON.stringify({ error: { message: 'provider-detail-test' } }));
    }
    const variants = {
      empty: { content: '' },
      whitespace: { content: '  ' },
      null: { content: null },
      object: { content: { unexpected: true } },
      truncated: { content: '未完成回答' },
    };
    const choices = question === 'missing' ? [] : [{
      finish_reason: question === 'truncated' ? 'length' : 'stop',
      message: { role: 'assistant', ...(variants[question] || { content: '  测试回答  ' }) },
    }];
    res.end(JSON.stringify({ choices }));
  });
  await new Promise(resolve => provider.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    provider.closeAllConnections();
    await new Promise(resolve => provider.close(resolve));
  });
  const baseURL = `http://127.0.0.1:${provider.address().port}`;
  const app = await startApp(t, appEnv(baseURL));
  async function post(body, raw = false) {
    const response = await fetch(`${app}/api/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: raw ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });
    return { status: response.status, body: await response.json() };
  }

  await t.test('正常输入去空白，SDK发送正确模型和两种角色', async () => {
    assert.deepEqual(await post({ question: '  什么是HTTP  ' }), {
      status: 200, body: { code: 0, data: { answer: '测试回答' } },
    });
    assert.equal(calls.at(-1).url, '/chat/completions');
    assert.equal(calls.at(-1).authorization, `Bearer ${testKey}`);
    assert.equal(calls.at(-1).body.model, 'test-model');
    assert.deepEqual(calls.at(-1).body.messages.map(m => m.role), ['system', 'user']);
    assert.equal(calls.at(-1).body.messages[1].content, '什么是HTTP');
  });

  await t.test('缺失、空白、错误类型与超长输入不调用上游', async () => {
    const count = calls.length;
    for (const body of [{}, [], { question: '' }, { question: ' \n ' },
      { question: 0 }, { question: true }, { question: {} },
      { question: [] }, { question: null }, { question: '字'.repeat(2001) }]) {
      const result = await post(body);
      assert.equal(result.status, 400);
      assert.equal(result.body.code, 1);
    }
    const response = await fetch(`${app}/api/chat`, { method: 'POST' });
    assert.equal(response.status, 400);
    assert.equal(calls.length, count);
    assert.equal((await post({ question: '字'.repeat(2000) })).status, 200);
  });

  await t.test('损坏JSON和超过1MB的请求均返回统一错误', async () => {
    const count = calls.length;
    assert.deepEqual(await post('{broken', true), {
      status: 400, body: { code: 1, msg: '请求格式错误' },
    });
    assert.deepEqual(await post({ question: 'x'.repeat(1024 * 1024) }), {
      status: 413, body: { code: 1, msg: '请求内容过大' },
    });
    assert.equal(calls.length, count);
  });

  await t.test('鉴权、限流和上游故障均返回502，且不自动重试', async () => {
    for (const status of [401, 429, 500]) {
      const count = calls.length;
      assert.deepEqual(await post({ question: `error-${status}` }), {
        status: 502, body: { code: 1, msg: 'AI服务异常，请稍后重试' },
      });
      assert.equal(calls.length, count + 1);
    }
  });

  await t.test('无效回答和被截断的回答不作为成功结果', async () => {
    for (const question of ['empty', 'whitespace', 'null', 'object', 'missing', 'truncated']) {
      assert.deepEqual(await post({ question }), {
        status: 502, body: { code: 1, msg: 'AI服务异常，请稍后重试' },
      });
    }
  });

  await t.test('上游不返回时超时收尾，无重试且服务仍可继续使用', async () => {
    const count = calls.length;
    const started = Date.now();
    assert.equal((await post({ question: 'timeout' })).status, 502);
    assert.ok(Date.now() - started < 4000);
    assert.equal(calls.length, count + 1);
    assert.equal((await post({ question: '恢复后继续提问' })).status, 200);
  });

  await t.test('未知路由返回统一404', async () => {
    const response = await fetch(`${app}/api/unknown`);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { code: 1, msg: '接口不存在' });
  });

  await t.test('未配置DeepSeek时，使用Z.ai的显式配置', async () => {
    const fallback = await startApp(t, appEnv(baseURL, {
      DEEPSEEK_API_KEY: ' ', ZAI_API_KEY: testKey,
      ZAI_BASE_URL: baseURL, ZAI_MODEL: 'fallback-model',
    }));
    const response = await fetch(`${fallback}/api/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: '备用服务' }),
    });
    assert.equal(response.status, 200);
    assert.equal(calls.at(-1).body.model, 'fallback-model');
  });
});

test('L01启动前拒绝缺失或错误配置', () => {
  const cases = [
    [{ DEEPSEEK_API_KEY: '', ZAI_API_KEY: '' }, 'ZAI_API_KEY'],
    [{ DEEPSEEK_BASE_URL: '' }, 'DEEPSEEK_BASE_URL'],
    [{ DEEPSEEK_MODEL: '' }, 'DEEPSEEK_MODEL'],
    [{ DEEPSEEK_BASE_URL: 'not-a-url' }, 'HTTP(S)'],
    [{ DEEPSEEK_BASE_URL: 'file:///invalid' }, 'HTTP(S)'],
    [{ PORT: '0' }, 'PORT'], [{ PORT: '65536' }, 'PORT'],
    [{ PORT: 'bad' }, 'PORT'], [{ PORT: '' }, 'PORT'],
    [{ LLM_TIMEOUT_MS: '0' }, 'LLM_TIMEOUT_MS'],
    [{ LLM_TIMEOUT_MS: '120001' }, 'LLM_TIMEOUT_MS'],
    [{ LLM_TIMEOUT_MS: 'bad' }, 'LLM_TIMEOUT_MS'],
  ];
  for (const [overrides, expected] of cases) {
    const result = spawnSync(process.execPath, ['server/app.js'], {
      cwd, env: appEnv('http://127.0.0.1:1', overrides),
      encoding: 'utf8', timeout: 5000, windowsHide: true,
    });
    assert.equal(result.status, 1, `配置应拒绝：${expected}`);
    assert.ok(result.stderr.includes(expected));
    assert.ok(!result.stderr.includes(testKey));
    assert.ok(!result.stdout.includes('已启动'));
  }
});
