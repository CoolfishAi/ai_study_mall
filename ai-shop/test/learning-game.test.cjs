'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {once} = require('node:events');
const app = require('../learning/game/server.cjs');

test('闯关页的每道题关联真实单元、讲义和练习锚点', async t => {
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const units = await (await fetch(base + '/api/units')).json();
  assert.equal(new Set(units.map(u => u.unit)).size, 42);
  assert.deepEqual([1, 2, 3].map(stage => units.filter(u => u.stage === stage).length), [10, 14, 18]);
  const pages = new Map();
  for (const unit of units) {
    const {question, options, correct, explanation} = unit.quiz;
    assert.ok(question && explanation && unit.task && unit.criterion && unit.hours, unit.unit);
    assert.equal(new Set(options).size, 2);
    assert.ok(options.includes(correct));
    for (const target of [unit.lecture, unit.practice]) {
      const [file, anchor] = target.split('#');
      if (!pages.has(file)) {
        const response = await fetch(base + file);
        assert.equal(response.status, 200, file);
        pages.set(file, await response.text());
      }
      if (anchor) assert.ok(pages.get(file).includes('id="' + anchor + '"'), target);
    }
  }
});
