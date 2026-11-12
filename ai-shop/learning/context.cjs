'use strict';

const product = require('./fixtures/product.json');
const responses = require('./fixtures/model-responses.json');
const knowledge = require('./fixtures/knowledge.json');
const { copy, ExerciseTodo, createProductStore } = require('./contracts.cjs');

function createContext(lessonId, options = {}, store) {
  const events = [];
  const products = store || createProductStore(options.products === undefined ? [product] : options.products);
  const notes = [];
  const records = [];
  const calls = { model: 0, facts: 0, asr: 0, vision: 0, tool: 0, item: 0, max_active: 0, upload: 0, work: 0, write: 0 };
  const jobs = Object.create(null);
  let active = 0;
  const modelKeys = { L01: 'answer', L03: 'product_report', L04: 'summary', L05: 'summary', L06: 'translation', L08: 'tags', L11: 'copy', L12: 'titles', L13: 'detail', L16: 'price', L18: 'customer', L22: 'answer', L25: 'answer' };

  function observe(fields) {
    const allowed = ['event', 'status', 'duration_ms', 'error_type', 'product_id'];
    const entry = { request_id: options.request_id || 'course-request-001', lesson_id: lessonId };
    for (const key of allowed) if (Object.hasOwn(fields, key)) entry[key] = copy(fields[key]);
    events.push(entry);
    return copy(entry);
  }

  async function fault() {
    if (options.failure === 'upstream') throw new Error('SIMULATED_UPSTREAM_FAILURE');
    if (options.failure === 'timeout') {
      await new Promise(resolve => setTimeout(resolve, 20));
      const error = new Error('SIMULATED_TIMEOUT');
      error.name = 'TimeoutError';
      throw error;
    }
  }

  const context = {
    lessonId, fixture: copy(product), responses: copy(responses), knowledge: copy(knowledge),
    store: products, notes, records, calls, events, jobs,
    now: () => '2026-11-12T01:00:00.000Z',
    todo: message => new ExerciseTodo(message),
    observe,
    async delay(ms) { await new Promise(resolve => setTimeout(resolve, ms)); },
    model: {
      async generate(messages) {
        calls.model++;
        observe({ event: 'model.start' });
        await fault();
        for (const fragment of options.required_prompt_fragments || []) {
          if (!JSON.stringify(messages).includes(fragment)) throw new Error('MISSING_RETRIEVED_CONTEXT');
        }
        const result = Object.hasOwn(options, 'model_output') ? options.model_output : responses[modelKeys[lessonId]];
        observe({ event: 'model.end', status: 'fixture-response' });
        return copy(result);
      },
      async complete(messages) {
        calls.model++;
        await fault();
        const toolResult = messages.filter(message => message.role === 'tool').at(-1);
        if (!toolResult || options.repeat_tools) {
          const name = options.unknown_tool ? 'delete_everything' : 'check_stock';
          const argumentsText = options.bad_arguments ? '{bad' : JSON.stringify({ product_id: options.product_id || product.id });
          return { role: 'assistant', content: null, tool_calls: [{ id: `call-${calls.model}`, type: 'function', function: { name, arguments: argumentsText } }] };
        }
        const assistant = messages.filter(message => message.role === 'assistant' && message.tool_calls).at(-1);
        if (!assistant?.tool_calls.some(call => call.id === toolResult.tool_call_id)) throw new Error('TOOL_CALL_ID_MISMATCH');
        const data = JSON.parse(toolResult.content);
        return { role: 'assistant', content: `工具结果：${JSON.stringify(data)}`, tool_calls: [] };
      },
    },
    services: {
      async facts(id) { calls.facts++; await fault(); return products.get(id); },
      async transcribe() { calls.asr++; await fault(); return responses.transcript; },
      async vision() { calls.vision++; await fault(); return copy(responses.vision); },
      async processItem(item) {
        calls.item++; active++; calls.max_active = Math.max(calls.max_active, active);
        try {
          await new Promise(resolve => setTimeout(resolve, 10));
          if (item.fail) throw new Error('SIMULATED_ITEM_FAILURE');
          return { id: item.id, status: 'fulfilled' };
        } finally { active--; }
      },
      async upload(assetId) {
        calls.upload++; await fault();
        if (assetId !== 'headphones-front') throw new Error('UNKNOWN_LOCAL_ASSET');
        return copy(product.images[0]);
      },
      async work() {
        calls.work++;
        if (calls.work <= (options.failure_count || 0)) throw new Error('SIMULATED_JOB_FAILURE');
        return { product_id: options.product_id || product.id, generated: true };
      },
      async saveJobResult(id, result) {
        calls.write++; jobs[id] = copy(result); return copy(result);
      },
    },
    async queryStock(id) {
      calls.tool++;
      const row = await products.get(id);
      return row ? { product_id: row.id, stock: row.stock } : null;
    },
  };
  return context;
}

module.exports = { createContext };
