'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {hash}=require('../scripts/facts.cjs');
const {checkManifest}=require('../scripts/assets-check.cjs');
const {createServer}=require('../scripts/serve.cjs');
function temp(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'course-video-test-'));t.after(()=>{assert.ok(path.resolve(dir).startsWith(path.resolve(os.tmpdir())+path.sep+'course-video-test-'));fs.rmSync(dir,{recursive:true,force:true});});return dir;}
test('release rejects missing/tampered media and stale source versions',t=>{
 const root=temp(t),assets=path.join(root,'电商AI工作台学习计划/动画/assets');fs.mkdirSync(assets,{recursive:true});
 const lessons=['L01','L15','L20'].map(id=>{
  const lesson={lesson_id:id,status:'ready',content_version:'current',checks:{source_contract:true,export_decoded:true,visual_review:true,learner_understanding:false}};
  for(const [type,suffix,data]of[['video','mp4',Buffer.from('\0\0\0\0ftyp....moov....mdat')],['poster','webp',Buffer.from('RIFF....WEBP....')]]){
   const file=path.join(assets,`${id}.${suffix}`);fs.writeFileSync(file,data);lesson[type]={path:path.relative(root,file),bytes:data.length,sha256:hash(data)};
  }return lesson;
 });
 const manifest={schema_version:1,lessons},version=()=>'current';
 checkManifest(manifest,root,version);
 assert.throws(()=>checkManifest(manifest,root,()=>'changed'),/source changed/);
 const file=path.join(root,lessons[0].video.path),original=fs.readFileSync(file);
 fs.writeFileSync(file,Buffer.from(original).fill(0,12,13));assert.throws(()=>checkManifest(manifest,root,version),/content changed/);
 fs.unlinkSync(file);assert.throws(()=>checkManifest(manifest,root,version),/ENOENT/);
 fs.writeFileSync(file,original);lessons[0].checks.learner_understanding=true;assert.throws(()=>checkManifest(manifest,root,version),/mastery/);
});
test('local player supports seeking, suffix ranges, HEAD and rejects invalid ranges',async t=>{
 const dir=temp(t);fs.writeFileSync(path.join(dir,'L01.mp4'),'0123456789');
 const server=createServer(dir);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
 const url=`http://127.0.0.1:${server.address().port}`;
 const response=await fetch(`${url}/L01.mp4`,{headers:{Range:'bytes=2-5'}});
 assert.equal(response.status,206);assert.equal(response.headers.get('Content-Range'),'bytes 2-5/10');assert.equal(await response.text(),'2345');
 const suffix=await fetch(`${url}/L01.mp4`,{headers:{Range:'bytes=-3'}});assert.equal(await suffix.text(),'789');
 const head=await fetch(`${url}/L01.mp4`,{method:'HEAD'});assert.equal(head.headers.get('content-length'),'10');assert.equal(await head.text(),'');
 assert.equal((await fetch(`${url}/L01.mp4`,{headers:{Range:'bytes=99-100'}})).status,416);
 assert.equal((await fetch(`${url}/unknown.mp4`)).status,404);
});
