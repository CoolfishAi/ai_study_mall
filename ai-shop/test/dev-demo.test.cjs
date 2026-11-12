'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const net = require('node:net');
const { spawn } = require('node:child_process');
const path = require('node:path');
async function bind(port = 0) { const s = net.createServer(socket => { socket.on('error', () => {}); socket.end(); }); await new Promise((r, j) => s.once('error', j).listen(port, '127.0.0.1', r)); return s; }
async function freePort() { const s = await bind(); const p = s.address().port; await new Promise(r => s.close(r)); return p; }
function launch(port, mockPort) {
  const child = spawn(process.execPath, [path.join(__dirname, '../scripts/dev-demo.cjs')], { cwd: __dirname, env: { ...process.env, DEMO_PORT: String(port), DEMO_MOCK_PORT: String(mockPort), DEEPSEEK_API_KEY: 'SHOULD_NOT_BE_USED', DEEPSEEK_BASE_URL: 'http://127.0.0.1:1' }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let output = ''; child.stdout.on('data', d => { output += d; }); child.stderr.on('data', d => { output += d; }); return { child, output: () => output };
}
async function waitFor(fn) { const end = Date.now() + 10000; while (Date.now() < end) { if (fn()) return; await new Promise(r => setTimeout(r, 30)); } throw new Error('等待超时'); }
function exit(child) { return child.exitCode !== null || child.signalCode !== null ? Promise.resolve() : new Promise((resolve, reject) => { const timer = setTimeout(() => { child.kill('SIGKILL'); reject(new Error('进程退出超时')); }, 10000); child.once('exit', () => { clearTimeout(timer); resolve(); }); }); }
async function post(port, question) { const response = await fetch(`http://127.0.0.1:${port}/api/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question }), signal: AbortSignal.timeout(5000) }); return { status: response.status, body: await response.json() }; }
async function released(port) { const s = await bind(port); await new Promise(r => s.close(r)); }

test('真实子进程提供固定问答、失败和超时，停止后释放端口', { timeout: 20000 }, async () => {
  const port = await freePort(); let mockPort = await freePort(); while (mockPort === port) mockPort = await freePort(); const demo = launch(port, mockPort);
  try {
    await waitFor(() => demo.output().includes('演示已就绪') || demo.child.exitCode !== null);
    assert.equal(demo.child.exitCode, null, demo.output());
    const answer = await post(port, '你好'); assert.equal(answer.status, 200); assert.equal(answer.body.code, 0); assert.ok(answer.body.data.answer);
    assert.equal((await post(port, '模拟：失败')).status, 502);
    const start = Date.now(); assert.equal((await post(port, '模拟：超时')).status, 502); assert.ok(Date.now() - start < 4500);
  } finally { demo.child.kill('SIGTERM'); await exit(demo.child); }
  await new Promise(r => setTimeout(r, 700)); await released(port); await released(mockPort);
});
test('端口冲突会失败并清理已启动的 mock', { timeout: 20000 }, async () => {
  const occupied = await bind(); const port = occupied.address().port; let mockPort = await freePort(); while (mockPort === port) mockPort = await freePort(); const demo = launch(port, mockPort);
  try { await waitFor(() => demo.child.exitCode !== null); assert.notEqual(demo.child.exitCode, 0, demo.output()); await released(mockPort); }
  finally { if (demo.child.exitCode === null) { demo.child.kill(); await exit(demo.child); } await new Promise(r => occupied.close(r)); }
});
test('非法端口不启动服务，导入模块不自动启动', { timeout: 20000 }, async () => {
  const { portFromEnv } = require('../scripts/dev-demo.cjs'); assert.throws(() => portFromEnv('0', 3000, 'DEMO_PORT'));
  const demo = launch('invalid', await freePort()); await exit(demo.child); assert.notEqual(demo.child.exitCode, 0);
});



test('mock 端口冲突不会启动后端', { timeout: 20000 }, async () => {
  const occupied = await bind(); const mockPort = occupied.address().port; let port = await freePort(); while (port === mockPort) port = await freePort(); const demo = launch(port, mockPort);
  try { await waitFor(() => demo.child.exitCode !== null); assert.notEqual(demo.child.exitCode, 0, demo.output()); await released(port); }
  finally { if (demo.child.exitCode === null) { demo.child.kill(); await exit(demo.child); } await new Promise(r => occupied.close(r)); }
});


function launchControlled(port, mockPort) {
  const script = `const { main } = require(process.argv[1]);
    main().then(demo => {
      if (!demo) return process.disconnect();
      process.send('ready');
      process.once('message', action => {
        if (action === 'backend-exit') demo.child.kill('SIGKILL');
        else if (action === 'sigint') process.emit('SIGINT', 'SIGINT');
        process.disconnect();
      });
    });`;
  const child = spawn(process.execPath, ['-e', script, path.join(__dirname, '../scripts/dev-demo.cjs')], {
    cwd: __dirname, env: { ...process.env, DEMO_PORT: String(port), DEMO_MOCK_PORT: String(mockPort) },
    stdio: ['ignore', 'pipe', 'pipe', 'ipc'], windowsHide: true,
  });
  let output = ''; let ready = false;
  child.stdout.on('data', d => { output += d; }); child.stderr.on('data', d => { output += d; });
  child.on('message', message => { if (message === 'ready') ready = true; });
  return { child, output: () => output, ready: () => ready };
}

for (const [action, expectedCode] of [['backend-exit', 1], ['sigint', 130]]) {
  test(`${action} 处理后退出并释放两个端口`, { timeout: 20000 }, async () => {
    const port = await freePort(); let mockPort = await freePort(); while (mockPort === port) mockPort = await freePort();
    const demo = launchControlled(port, mockPort);
    try {
      await waitFor(() => demo.ready() || demo.child.exitCode !== null);
      assert.ok(demo.ready(), demo.output());
      demo.child.send(action);
      await exit(demo.child);
      assert.equal(demo.child.exitCode, expectedCode, demo.output());
      await released(port); await released(mockPort);
    } finally {
      if (demo.child.exitCode === null && demo.child.signalCode === null) { demo.child.kill('SIGKILL'); await exit(demo.child); }
    }
  });
}
