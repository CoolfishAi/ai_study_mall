'use strict';

const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createMockServer } = require('../learning/mock-server.cjs');

function portFromEnv(value, fallback, name) {
  const port = value === undefined ? fallback : Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`${name} 必须是 1 到 65535 的整数`);
  return port;
}

function probe(port) {
  return new Promise(resolve => {
    const req = http.get({ host: '127.0.0.1', port, path: '/', timeout: 300 }, res => {
      res.resume(); resolve(true);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => req.destroy());
  });
}

async function startDemo(env = process.env) {
  const port = portFromEnv(env.DEMO_PORT, 3000, 'DEMO_PORT');
  const mockPort = portFromEnv(env.DEMO_MOCK_PORT, 3101, 'DEMO_MOCK_PORT');
  if (port === mockPort) throw new Error('DEMO_PORT 和 DEMO_MOCK_PORT 不能相同');
  const mock = createMockServer();
  let child;
  let stopping = false;
  let stopped;
  const stop = () => {
    if (stopped) return stopped;
    stopping = true;
    stopped = new Promise(resolve => {
      let mockClosed = false;
      let childClosed = !child || child.exitCode !== null || child.signalCode !== null;
      const done = () => { if (mockClosed && childClosed) resolve(); };
      mock.close(() => { mockClosed = true; done(); });
      if (typeof mock.closeAllConnections === 'function') mock.closeAllConnections();
      if (!childClosed) {
        const force = setTimeout(() => child.kill('SIGKILL'), 2000);
        force.unref();
        child.once('exit', () => { clearTimeout(force); childClosed = true; done(); });
        child.kill();
      }
      done();
    });
    return stopped;
  };
  try {
    await new Promise((resolve, reject) => {
      mock.once('error', reject);
      mock.listen(mockPort, '127.0.0.1', resolve);
    });
    const childEnv = { ...env, PORT: String(port), DEEPSEEK_API_KEY: 'LOCAL_DEMO_ONLY',
      DEEPSEEK_BASE_URL: `http://127.0.0.1:${mockPort}`, DEEPSEEK_MODEL: 'local-fixture-model',
      LLM_TIMEOUT_MS: '1000' };
    const bootstrap = `const { createApp } = require(process.argv[1]); const parent = Number(process.argv[2]);
      process.on('disconnect', () => process.exit(1)); const watcher = setInterval(() => { try { process.kill(parent, 0); } catch { process.exit(1); } }, 500);
      createApp().listen(Number(process.env.PORT), '127.0.0.1', () => console.log('DEMO_BACKEND_READY')).on('error', e => { console.error('服务监听失败：', e.code); clearInterval(watcher); process.exit(1); });`;
    child = spawn(process.execPath, ['-e', bootstrap, path.join(__dirname, '../server/app.js'), String(process.pid)], {
      cwd: __dirname, env: childEnv, stdio: ['ignore', 'pipe', 'inherit', 'ipc'], windowsHide: true,
    });
    let ready = false;
    child.stdout.on('data', data => { if (data.toString().includes('DEMO_BACKEND_READY')) ready = true; });
    let childError;
    child.on('error', error => { childError = error; });
    const deadline = Date.now() + 10000;
    while (Date.now() < deadline) {
      if (childError) throw childError;
      if (child.exitCode !== null || child.signalCode !== null) throw new Error('后端进程启动失败');
      if (ready && await probe(port)) {
        // The readiness marker is emitted only after this child successfully listens.
        await new Promise(resolve => setTimeout(resolve, 200));
        if (childError || child.exitCode !== null || child.signalCode !== null) throw childError || new Error('后端进程启动失败');
        return { port, mockPort, child, stop, isStopping: () => stopping };
      }
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    throw new Error('等待后端就绪超时');
  } catch (error) {
    await stop();
    throw error;
  }
}

async function main() {
  let demo;
  let pendingSignal;
  const shutdown = signal => {
    pendingSignal = signal;
    if (demo) demo.stop().then(() => { process.exitCode = signal === 'SIGINT' ? 130 : 143; });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  try {
    demo = await startDemo();
    if (pendingSignal) return shutdown(pendingSignal);
    demo.child.once('exit', () => {
      if (!demo.isStopping()) {
        console.error('后端进程意外退出，正在停止演示服务');
        demo.stop().then(() => { process.exitCode = 1; });
      }
    });
    console.log(`本地 fixture 演示已就绪（不调用真实模型）：http://127.0.0.1:${demo.port}`);
    console.log(`Invoke-RestMethod -Method Post -Uri http://127.0.0.1:${demo.port}/api/chat -ContentType 'application/json' -Body '{"question":"hello"}'`);
    console.log('Ctrl+C 停止演示。');
    return demo;
  } catch (error) {
    console.error(`演示启动失败：${error.message}`);
    process.exitCode = 1;
  }
}

if (require.main === module) main();
module.exports = { main, startDemo, portFromEnv };
