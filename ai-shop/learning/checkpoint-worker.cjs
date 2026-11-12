'use strict';
const { parentPort, workerData } = require('node:worker_threads');
const { runCheckpoint } = require('./checkpoints.cjs');
runCheckpoint(workerData.id).then(report => parentPort.postMessage({ kind: 'result', report })).catch(error => {
  parentPort.postMessage({ kind: error.code === 'EXERCISE_TODO' ? 'todo' : 'error', message: error.message });
});
