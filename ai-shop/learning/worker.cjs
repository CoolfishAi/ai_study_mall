'use strict';

const { parentPort, workerData } = require('node:worker_threads');
const { createContext } = require('./context.cjs');

(async () => {
  const context = createContext(workerData.lessonId, workerData.case.options);
  try {
    const { execute } = require(workerData.modulePath);
    const output = await execute(workerData.case.input, context);
    parentPort.postMessage({ kind: 'result', output, calls: context.calls, events: context.events,
      products: await context.store.list(), notes: context.notes, records: context.records });
  } catch (error) {
    parentPort.postMessage({ kind: error.code === 'EXERCISE_TODO' ? 'todo' : 'error', message: error.message });
  }
})().catch(error => parentPort.postMessage({ kind: 'error', message: error.message }));
