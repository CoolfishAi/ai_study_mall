'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { validateProduct } = require('./contracts.cjs');
const { getLesson } = require('./run.cjs');

function verifyMaterials() {
  const product = require('./fixtures/product.json');
  validateProduct(product);
  const manifest = require('./manifest.json');
  assert.equal(manifest.length, 30);
  assert.equal(new Set(manifest.map(lesson => lesson.id)).size, 30);
  let cases = 0;
  for (const item of manifest) {
    const lesson = getLesson(item.id);
    assert.ok(lesson.cases.length >= 3, `${item.id}至少3个场景`);
    assert.ok(lesson.focus && lesson.contexts);
    const source = fs.readFileSync(path.join(lesson.folder, 'exercise.cjs'), 'utf8');
    new vm.Script(source, { filename: item.id });
    assert.ok(fs.existsSync(path.join(lesson.folder, 'README.md')));
    for (const scenario of lesson.cases) {
      assert.ok(scenario.name && scenario.input);
      assert.ok(Number.isInteger(scenario.expected.status));
      assert.ok([0, 1].includes(scenario.expected.body.code));
      cases++;
    }
    for (const key of ['migration', 'misconception', 'correction']) assert.ok(item[key], `${item.id}缺${key}`);
  }
  const kb = require('./fixtures/knowledge.json');
  const ids = new Set(kb.chunks.map(chunk => chunk.id));
  for (const row of kb.evaluation) {
    for (const id of row.expected_source_ids) assert.ok(ids.has(id));
    assert.equal(row.query_vector.length, 4);
  }
  return { lessons: 30, scenarios: cases, environment_ready: true, learner_completion_verified: false };
}

if (require.main === module) {
  try { console.log(JSON.stringify(verifyMaterials(), null, 2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { verifyMaterials };
