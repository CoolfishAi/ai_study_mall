const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { verifyMaterials } = require('../verify-materials.cjs');
const { validateProduct, createProductStore } = require('../contracts.cjs');
const { createContext } = require('../context.cjs');
const { getLesson, executeCase, verifyResult } = require('../run.cjs');
const { createMockServer } = require('../mock-server.cjs');
const { runCheckpoint } = require('../checkpoints.cjs');
const product = require('../fixtures/product.json');

test('30课材料可运行，但环境检查不宣称本人完成', () => {
  const result = verifyMaterials();
  assert.equal(result.lessons, 30);
  assert.ok(result.scenarios >= 90);
  assert.equal(result.learner_completion_verified, false);
  assert.throws(() => getLesson('../L01'));
});

test('商品金额、未知库存、ID及store副本边界', async () => {
  assert.throws(() => validateProduct({ ...product, price_cents: 129.5 }));
  assert.throws(() => validateProduct({ ...product, price_cents: -1 }));
  assert.throws(() => validateProduct({ ...product, stock: -1 }));
  validateProduct({ ...product, stock: null });
  const store = createProductStore([product]);
  const read = await store.get(product.id);
  read.price_cents = 1;
  assert.equal((await store.get(product.id)).price_cents, 12900);
  await assert.rejects(store.update(product.id, { id: 'another' }));
  await assert.rejects(store.update(product.id, { price_cents: 129.5 }));
  assert.equal((await store.get(product.id)).price_cents, 12900);
});

test('检查器拒绝未执行写入或伪造保存ID的漂亮响应', () => {
  const scenario = { expected: { status: 201, body: { code: 0 } }, validate_product: true };
  assert.throws(() => verifyResult({ kind: 'result', output: { status: 201, body: { code: 0, data: { product } } }, products: [] }, scenario));
  assert.throws(() => verifyResult({ kind: 'result', output: { status: 201, body: { code: 0, data: { product } } }, products: [{ ...product, id: 'wrong' }] }, scenario));
});

test('TODO与死循环都不能被误判为通过', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'course-runner-test-'));
  const todo = path.join(dir, 'todo.cjs');
  const loop = path.join(dir, 'loop.cjs');
  t.after(() => { fs.unlinkSync(todo); fs.unlinkSync(loop); fs.rmdirSync(dir); });
  fs.writeFileSync(todo, "exports.execute = async (input, context) => { throw context.todo('还没写'); };\n");
  fs.writeFileSync(loop, 'exports.execute = async () => { while (true) {} };\n');
  const pending = await executeCase(todo, 'L01', { input: {} });
  assert.equal(pending.kind, 'todo');
  const timed = await executeCase(loop, 'L01', { input: {} }, 150);
  assert.equal(timed.kind, 'timeout');
});

test('观察记录脱敏、实际工具读取变化后的库存', async () => {
  const context = createContext('L20');
  context.observe({ event: 'model.error', status: 502, api_key: 'DO_NOT_LOG_ME', raw_text: 'DO_NOT_LOG_ME' });
  assert.ok(!JSON.stringify(context.events).includes('DO_NOT_LOG_ME'));
  assert.equal((await context.queryStock(product.id)).stock, 3);
  await context.store.update(product.id, { stock: 7 });
  assert.equal((await context.queryStock(product.id)).stock, 7);
  assert.equal(context.calls.tool, 2);
});

test('SQLite新表与两次迁移保留金额、记录及未知库存语义', () => {
  const db = new DatabaseSync(':memory:');
  try {
    const sql = name => fs.readFileSync(path.join(__dirname, '../schema', name), 'utf8');
    db.exec(sql('001-products.sql'));
    db.prepare('INSERT INTO products(id,title,condition,price_cents,currency,status,facts_confirmed,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)')
      .run(product.id, product.title, 'used', 12900, 'CNY', 'draft', 1, product.created_at, product.updated_at);
    db.exec(sql('002-stock.sql'));
    assert.equal(db.prepare('SELECT stock FROM products').get().stock, null);
    db.prepare('UPDATE products SET stock=3 WHERE id=?').run(product.id);
    db.exec(sql('003-source.sql'));
    const row = db.prepare('SELECT * FROM products').get();
    assert.equal(row.price_cents, 12900);
    assert.equal(row.stock, 3);
    assert.equal(row.source, 'manual');
    assert.equal(row.schema_version, 3);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM products').get().n, 1);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM schema_migrations').get().n, 3);
    assert.throws(() => db.prepare('UPDATE products SET price_cents=129.5').run());
  } finally { db.close(); }
});

test('本地替身支持正常、坏JSON、失败、空回答及取消超时', async t => {
  const server = createMockServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const health = await (await fetch(base + '/health')).json();
  assert.equal(health.real_model, false);
  const send = question => fetch(base + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: question }] }) });
  assert.equal((await send('普通问题')).status, 200);
  assert.equal((await send('模拟：失败')).status, 500);
  assert.equal((await (await send('模拟：空回答')).json()).choices[0].message.content, '');
  const broken = await fetch(base + '/chat/completions', { method: 'POST', body: '{bad' });
  assert.equal(broken.status, 400);
  await assert.rejects(fetch(base + '/chat/completions', { method: 'POST', body: JSON.stringify({ messages: [{ role: 'user', content: '模拟：超时' }] }), signal: AbortSignal.timeout(60) }));
  assert.equal((await fetch(base + '/health')).status, 200);
});

// 以下adapter仅验证关口检查器的连线与拒绝规则，不是30课参考答案：不含各课输入/失败分支。
function checkpointAdapters({ fakeStock = false, dropKnowledge = false, skipSave = false, skipDedup = false } = {}) {
  const ok = (data, status = 200) => ({ status, body: { code: 0, data } });
  const adapters = {
    L09: async () => ok({ items: ['耳机'], requires_confirmation: true }),
    L11: async (input, context) => {
      const messages = dropKnowledge ? [] : [{ role: 'user', content: JSON.stringify(input) }];
      const copy = await context.model.generate(messages);
      return ok({ product_id: input.product.id, ...copy, source_ids: (input.knowledge_context || []).map(chunk => chunk.id) });
    },
    L12: async (input, context) => ok({ product_id: input.product.id, title: (await context.model.generate([])).xianyu }),
    L13: async (input, context) => ok({ product_id: input.product.id, modules: await context.model.generate([]) }),
    L14: async (input, context) => {
      if (input.action === 'update') return ok({ product: await context.store.update(input.id, input.patch) });
      return ok({ product: skipSave ? { ...input.product, id: 'not-stored' } : await context.store.save(input.product) }, 201);
    },
    L15: async (input, context) => ok({ results: await Promise.all(input.items.map(item => context.services.processItem(item))) }),
    L19: async () => ok({ source_ids: ['demo-flaws-v1'], abstained: false }),
    L20: async (input, context) => {
      const messages = [{ role: 'user', content: input.question }];
      const first = await context.model.complete(messages);
      messages.push(first);
      const tool = first.tool_calls[0];
      const result = await context.queryStock(JSON.parse(tool.function.arguments).product_id);
      messages.push({ role: 'tool', tool_call_id: tool.id, content: JSON.stringify(result) });
      await context.model.complete(messages);
      return ok({ ...result, stock: fakeStock ? 3 : result.stock, source: 'product-store' });
    },
    L28: async (input, context) => {
      if (!skipDedup && context.jobs[input.job_id]) return ok({ state: 'completed' });
      for (let attempt = 1; attempt <= input.attempts; attempt++) {
        try { const result = await context.services.work(); await context.services.saveJobResult(input.job_id, result); return ok({ state: 'completed' }); }
        catch (error) { if (attempt === input.attempts) throw error; }
      }
    },
    L30: async () => ok({ learning_status: 'pending-personal-review', real_delivery: false }),
  };
  return id => adapters[id];
}

test('三个本地关口可串联，但报告仍要求真实应用与本人验收', async () => {
  for (const id of ['L14', 'L20', 'L30']) {
    const report = await runCheckpoint(id, checkpointAdapters());
    assert.equal(report.local_core_checkpoint_passed, true);
    assert.equal(report.application_e2e_verified, false);
    assert.equal(report.storage_migrations_verified, false);
    assert.equal(report.personal_mastery_verified, false);
  }
});

test('关口拒绝假保存、丢检索上下文和硬编码库存', async () => {
  await assert.rejects(runCheckpoint('L14', checkpointAdapters({ skipSave: true })));
  await assert.rejects(runCheckpoint('L20', checkpointAdapters({ dropKnowledge: true })), /MISSING_RETRIEVED_CONTEXT/);
  await assert.rejects(runCheckpoint('L20', checkpointAdapters({ fakeStock: true })), /库存更新/);
  await assert.rejects(runCheckpoint('L30', checkpointAdapters({ skipDedup: true })), /再次提交/);
});
