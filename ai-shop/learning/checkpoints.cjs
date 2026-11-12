'use strict';

const path = require('node:path');
const assert = require('node:assert/strict');
const { Worker } = require('node:worker_threads');
const { copy, createProductStore, validateProduct } = require('./contracts.cjs');
const { createContext } = require('./context.cjs');
const fixture = require('./fixtures/product.json');

const prerequisites = {
  L14: ['L09', 'L11', 'L12', 'L13', 'L14'],
  L20: ['L09', 'L11', 'L12', 'L13', 'L14', 'L19', 'L20'],
  L30: ['L09', 'L11', 'L12', 'L13', 'L14', 'L15', 'L19', 'L20', 'L28', 'L30'],
};

function defaultLoad(id) { return require(path.join(__dirname, 'starters', id, 'exercise.cjs')).execute; }

async function runCheckpoint(id, load = defaultLoad) {
  assert.ok(prerequisites[id], '整合关口必须是L14、L20或L30');
  const store = createProductStore([]);
  const results = [];
  async function invoke(lesson, input, options = {}, configure) {
    const context = createContext(lesson, options, store);
    if (configure) configure(context);
    let result;
    try { result = await load(lesson)(copy(input), context); }
    catch (error) { error.message = `${lesson}：${error.message}`; throw error; }
    assert.ok(result && result.status >= 200 && result.status < 300 && result.body?.code === 0, `${lesson}未返回成功结果`);
    results.push({ lesson, calls: copy(context.calls) });
    return { data: result.body.data, context };
  }

  const vision = await invoke('L09', { image_id: 'headphones-front' });
  assert.ok(vision.data.items.includes('耳机') && vision.data.requires_confirmation === true, '识别候选必须经过事实确认');
  // 固定fixture代表本地模拟的确认动作；真实页面仍须本人点击确认。
  const facts = copy(fixture);
  const generated = await invoke('L11', { product: facts });
  assert.equal(generated.data.product_id, facts.id);
  assert.ok(Array.isArray(generated.data.tags) && generated.data.title);
  const titles = await invoke('L12', { product: facts, platform: 'xianyu' });
  const detail = await invoke('L13', { product: facts });
  assert.equal(titles.data.product_id, facts.id);
  assert.equal(detail.data.product_id, facts.id);
  const draft = { ...facts, title: titles.data.title, tags: generated.data.tags,
    description: Object.values(detail.data.modules).join('\n'), status: 'draft' };
  delete draft.id; // 创建接口分配ID；不能用旧商品ID假装新增。
  const created = await invoke('L14', { action: 'create', product: draft });
  const product = validateProduct(created.data.product);
  assert.equal((await store.list()).length, 1, '必须真的写入store');
  assert.deepEqual(await store.get(product.id), product, '必须可用返回ID读回保存内容');
  assert.equal(product.price_cents, 12900);
  assert.equal(product.status, 'draft');
  assert.equal(product.title, titles.data.title);
  const report = { checkpoint: id, product_id: product.id, local_core_checkpoint_passed: false,
    application_e2e_verified: false, storage_migrations_verified: false, personal_mastery_verified: false };
  if (id !== 'L14') {
    const retrieved = await invoke('L19', { query_vector: [1, 0, 0, 0], threshold: 0.7 });
    assert.ok(retrieved.data.source_ids.includes('demo-flaws-v1') && !retrieved.data.abstained);
    const knowledge = createContext('L19').knowledge;
    const chunks = knowledge.chunks.filter(chunk => retrieved.data.source_ids.includes(chunk.id));
    const grounded = await invoke('L11', { product, knowledge_context: chunks }, {
      required_prompt_fragments: chunks.flatMap(chunk => [chunk.id, chunk.text]),
    });
    assert.ok(grounded.data.source_ids?.includes('demo-flaws-v1'), 'L11必须把使用的依据ID返回给调用方');
    for (const stock of [3, 7]) {
      await store.update(product.id, { stock });
      const answer = await invoke('L20', { question: '查这件商品的库存', product_id: product.id }, { product_id: product.id });
      assert.equal(answer.data.product_id, product.id);
      assert.equal(answer.data.stock, stock, '库存更新后不能继续返回固定3件');
      assert.equal(answer.data.source, 'product-store');
      assert.equal(answer.context.calls.tool, 1, '必须实际执行一次只读工具');
      assert.equal(answer.context.calls.model, 2, '完整回传工具结果后再请求模型');
    }
    report.source_ids = retrieved.data.source_ids;
    report.stock_change_verified = true;
  }
  if (id === 'L30') {
    const before = await store.get(product.id);
    const updated = await invoke('L14', { action: 'update', id: product.id, patch: { source: 'manual' } });
    assert.equal(updated.data.product.source, 'manual');
    assert.equal(updated.data.product.price_cents, before.price_cents);
    assert.equal(updated.data.product.stock, 7);
    // 同一个批量生成器由任务重试层调用；生成不再次创建商品。
    const queued = await invoke('L28', { job_id: `copy-${product.id}`, product_id: product.id, attempts: 3, repeat: 2 }, {}, context => {
      context.services.work = async () => {
        context.calls.work++;
        if (context.calls.work === 1) throw new Error('ONE_SIMULATED_RETRY');
        const batch = await invoke('L15', { items: [{ id: 'item-1', product_id: product.id }], limit: 2 }, {}, batchContext => {
          batchContext.services.processItem = async item => {
            batchContext.calls.item++;
            const current = await store.get(item.product_id);
            await invoke('L11', { product: current });
            return { id: item.id, status: 'fulfilled' };
          };
        });
        assert.equal(batch.data.results[0].status, 'fulfilled');
        return { product_id: product.id, generated: true };
      };
    });
    assert.equal(queued.data.state, 'completed');
    assert.equal(queued.context.calls.work, 2);
    assert.equal(queued.context.calls.write, 1, '重复提交不能重复保存任务结果');
    const again = await load('L28')({ job_id: `copy-${product.id}`, product_id: product.id, attempts: 3, repeat: 1 }, queued.context);
    assert.equal(again.body?.data?.state, 'completed');
    assert.equal(queued.context.calls.work, 2, '同一job_id再次提交应复用成功结果');
    assert.equal(queued.context.calls.write, 1, '同一job_id再次提交不得再次写入');
    assert.equal((await store.list()).length, 1, '重试不能创建重复商品');
    const final = await invoke('L30', { scope: 'local', mainline_passed: true,
      change_evidence: 'source-field-local-check', fault_evidence: 'one-retry-local-check' });
    assert.equal(final.data.learning_status, 'pending-personal-review');
    assert.equal(final.data.real_delivery, false);
    report.retry_and_dedup_verified = true;
  }
  report.local_core_checkpoint_passed = true;
  report.steps = results;
  return report;
}

async function main(args) {
  const id = args[0];
  assert.ok(prerequisites[id], '用法：pnpm learn:checkpoint L14|L20|L30 [--show]');
  if (args.includes('--show')) {
    console.log(JSON.stringify({ checkpoint: id, required: prerequisites[id],
      scope: '本地核心函数串联；实际页面、持久化数据库、迁移与本人掌握另行验收' }, null, 2));
    return 0;
  }
  // 用Worker隔离本人循环错误，不能让验收工具无限卡住。
  const result = await new Promise(resolve => {
    const worker = new Worker(path.join(__dirname, 'checkpoint-worker.cjs'), { workerData: { id } });
    let done = false;
    const finish = async value => {
      if (done) return; done = true; clearTimeout(timer); await worker.terminate(); resolve(value);
    };
    const timer = setTimeout(() => finish({ kind: 'error', message: '整合练习超时，请检查循环与等待' }), 10000);
    worker.once('message', finish);
    worker.once('error', error => finish({ kind: 'error', message: error.message }));
    worker.once('exit', code => { if (!done) finish({ kind: 'error', message: `未返回整合结果，退出码${code}` }); });
  });
  if (result.kind !== 'result') {
    console.log(`${result.kind === 'todo' ? '待实现' : '未通过'}：${result.message}`);
    return result.kind === 'todo' ? 2 : 1;
  }
  console.log(JSON.stringify(result.report, null, 2));
  console.log('本地核心串联通过；请继续做实际应用、持久化、失败定位和费曼验收。');
  return 0;
}

if (require.main === module) main(process.argv.slice(2)).then(code => { process.exitCode = code; }).catch(error => {
  console.error(error.message); process.exitCode = 1;
});
module.exports = { runCheckpoint, prerequisites, main };
