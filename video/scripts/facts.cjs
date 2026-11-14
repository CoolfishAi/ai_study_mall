'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const video = path.resolve(__dirname, '..');
const root = path.dirname(video);
const sources = {
  L01: { indexes: [0, 1, 2], files: ['ai-shop/server/app.js','ai-shop/server/routes/chat.js','ai-shop/server/services/ai.js'] },
  L15: { indexes: [0, 1], files: ['ai-shop/learning/context.cjs'] },
  L20: { indexes: [0, 1, 2], files: ['ai-shop/learning/context.cjs'] },
};
const hash = content => crypto.createHash('sha256').update(content).digest('hex');
function derive(id, repository = root) {
  const selection = sources[id];
  if (!selection) throw Error('unsupported lesson');
  const caseFile = `ai-shop/learning/starters/${id}/cases.json`;
  const data = JSON.parse(fs.readFileSync(path.join(repository,caseFile),'utf8'));
  const cases = selection.indexes.map(index => data.cases[index]);
  return { id, caseFile, selectedCaseHash: hash(JSON.stringify(cases)),
    sourceHashes: Object.fromEntries(selection.files.map(file => [file,hash(fs.readFileSync(path.join(repository,file),'utf8').replace(/\r\n/g,'\n'))])),
    cases };
}
if (require.main === module) {
  for (const id of Object.keys(sources)) {
    const target = path.join(video,'lessons',id,'facts.json');
    const content = JSON.stringify(derive(id),null,2)+'\n';
    if (process.argv.includes('--write')) fs.writeFileSync(target,content);
    else if (!fs.existsSync(target) || fs.readFileSync(target,'utf8').replace(/\r\n/g,'\n')!==content) throw Error(`${id}: teaching facts changed; review and regenerate explicitly`);
    console.log(`${id}: source facts ${process.argv.includes('--write')?'written':'match'}`);
  }
}
module.exports = { derive, sources, hash };
