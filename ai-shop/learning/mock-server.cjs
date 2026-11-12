'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const product = require('./fixtures/product.json');
const responses = require('./fixtures/model-responses.json');

function createMockServer() {
  return http.createServer(async (req, res) => {
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(data));
    };
    if (req.method === 'GET' && req.url === '/health') return send(200, { mode: 'local-fixture', real_model: false });
    if (req.method === 'GET' && req.url === '/fixtures/product') return send(200, { code: 0, data: product });
    if (req.method === 'GET' && req.url === '/assets/headphones-front.svg') {
      res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8' });
      return res.end(fs.readFileSync(path.join(__dirname, 'fixtures/headphones-front.svg')));
    }
    if (req.method !== 'POST' || req.url !== '/chat/completions') return send(404, { error: { message: 'local route not found' } });
    try {
      let size = 0; const chunks = [];
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 1024 * 1024) return send(413, { error: { message: 'local request too large' } });
        chunks.push(chunk);
      }
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      const last = Array.isArray(body.messages) ? body.messages.filter(message => message.role === 'user').at(-1) : null;
      if (typeof last?.content !== 'string') return send(400, { error: { message: 'messages require user text' } });
      if (last.content === '模拟：失败') return send(500, { error: { message: 'LOCAL_SIMULATED_UPSTREAM_FAILURE' } });
      if (last.content === '模拟：超时') {
        // SDK应先超时；最终也关闭此连接，避免本地替身无限持有资源。
        const timer = setTimeout(() => { if (!res.destroyed) send(504, { error: { message: 'LOCAL_MOCK_DEADLINE' } }); }, 5000);
        res.once('close', () => clearTimeout(timer));
        return;
      }
      const content = last.content === '模拟：空回答' ? '' : last.content === '模拟：坏JSON' ? '{bad' : responses.answer;
      return send(200, { id: 'local-fixture-response', object: 'chat.completion', model: 'local-fixture-model',
        choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content } }],
        usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 } });
    } catch {
      if (!res.headersSent && !res.destroyed) send(400, { error: { message: 'invalid local JSON request' } });
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.LEARNING_MOCK_PORT || 3101);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error('LEARNING_MOCK_PORT必须是1到65535的整数'); process.exitCode = 1;
  } else {
    createMockServer().listen(port, '127.0.0.1', () => {
      console.log(`本地固定响应服务：http://127.0.0.1:${port}；仅演示，不调用真实模型。Ctrl+C停止。`);
    }).on('error', error => { console.error('本地替身启动失败：', error.code || 'unknown'); process.exitCode = 1; });
  }
}

module.exports = { createMockServer };
