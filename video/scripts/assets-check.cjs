'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {hash}=require('./facts.cjs');
const {contentVersion,probe,validateProbe}=require('./release.cjs');
const video=path.resolve(__dirname,'..'),root=path.dirname(video);
function checkManifest(manifest,repository=root,version=contentVersion,media=false){
 assert.equal(manifest.schema_version,1);
 assert.deepEqual(manifest.lessons.map(x=>x.lesson_id),['L01','L15','L20']);
 for(const lesson of manifest.lessons){
  assert.equal(lesson.status,'ready',`${lesson.lesson_id}: unreleased`);
  assert.equal(lesson.content_version,version(lesson.lesson_id),`${lesson.lesson_id}: source changed, re-render/review before ready`);
  assert.equal(lesson.checks.learner_understanding,false,'publication cannot certify learner mastery');
  assert.ok(lesson.checks.source_contract&&lesson.checks.export_decoded&&lesson.checks.visual_review);
  for(const type of ['video','poster']){
   const file=path.resolve(repository,lesson[type].path);
   assert.ok(file.startsWith(path.join(repository,'电商AI工作台学习计划/动画/assets')+path.sep),'asset outside release directory');
   const data=fs.readFileSync(file);
   assert.equal(data.length,lesson[type].bytes,`${type}: length changed`);
   assert.equal(hash(data),lesson[type].sha256,`${type}: content changed`);
   if(type==='video'){
    assert.equal(data.toString('ascii',4,8),'ftyp','not an MP4');
    const moov=data.indexOf(Buffer.from('moov')),mdat=data.indexOf(Buffer.from('mdat'));
    assert.ok(moov>=0&&mdat>=0&&moov<mdat,'MP4 needs faststart');
   }else{assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');}
  }
  if(media) assert.deepEqual(validateProbe(lesson.lesson_id,probe(path.join(repository,lesson.video.path))),lesson.metadata);
 }
}
if(require.main===module){checkManifest(require('../lessons/manifest.json'),root,contentVersion,process.argv.includes('--media'));console.log('PASS: 3 ready videos/posters, hashes, current content versions'+(process.argv.includes('--media')?', full decoded frame counts':'')+'.');}
module.exports={checkManifest};
