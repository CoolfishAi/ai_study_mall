import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {lessons} from '../src/data/catalog';
import {poolAt,taskSchedule} from '../src/data/pool';
const require=createRequire(import.meta.url);
const {derive,hash}=require('./facts.cjs');
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=(p:string)=>fs.readFileSync(path.join(base,p),'utf8').replace(/\r\n/g,'\n');
const root=read('src/Root.tsx');
const font=JSON.parse(read('public/fonts/metadata.json'));
assert.equal(hash(fs.readFileSync(path.join(base,'public/fonts/CourseSans.woff2'))),font.subset_sha256,'local font changed');
const cmap=new Set<number>(font.codepoints);
function files(dir:string):string[]{return fs.readdirSync(path.join(base,dir),{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(`${dir}/${e.name}`):[`${dir}/${e.name}`]);}
for(const p of [...files('src'),'lessons/timeline.json']){
 for(const char of read(p)) if(char.codePointAt(0)!>127) assert.ok(cmap.has(char.codePointAt(0)!),`${p}: missing local font glyph U+${char.codePointAt(0)!.toString(16)}`);
}
for(const [id,lesson] of Object.entries(lessons)){
 let end=0;
 for(const s of lesson.sections){assert.equal(s.start,end,`${id}: timeline gap/overlap`);assert.ok(s.end>s.start);assert.ok(s.title&&s.explain&&s.insight);end=s.end;}
 assert.equal(end,lesson.duration);
 assert.ok(root.includes(`id="${id}"`)&&root.includes(`durationInFrames={${lesson.duration*30}}`),`${id}: composition timing`);
 assert.deepEqual(JSON.parse(read(`lessons/${id}/facts.json`)),derive(id),`${id}: referenced source/cases drifted`);
 for(const doc of ['brief.md','script.md','storyboard.md']) assert.ok(read(`lessons/${id}/${doc}`).includes(`${lesson.duration}秒`),`${id}: stale script duration`);
}
// Check every animation frame, not only a final screenshot: no oversubscription or slot collision.
const facts15=derive('L15').cases[0];
let maximum=0;
for(let frame=0;frame<84*30;frame++){
 const {active}=poolAt(frame/30);maximum=Math.max(maximum,active.length);
 assert.ok(active.length<=facts15.input.limit,'pool exceeds limit');
 assert.equal(new Set(active.map(t=>t.slot)).size,active.length,'tasks overlap in one slot');
}
assert.equal(maximum,facts15.calls.max_active);
assert.deepEqual(poolAt(60).finished.map(({id,status})=>({id,status})),facts15.expected.body.data.results);
assert.ok(taskSchedule[2].start>=taskSchedule[1].end && taskSchedule[2].start<taskSchedule[0].end,'c must reuse b slot while a still runs');
const facts01=derive('L01').cases;
assert.deepEqual(facts01.map((c:any)=>[c.expected.status,c.calls.model]),[[200,1],[400,0],[502,1]]);
const facts20=derive('L20').cases;
assert.deepEqual(facts20.map((c:any)=>[c.expected.status,c.calls.model,c.calls.tool]),[[200,2,1],[200,2,1],[422,1,0]]);
assert.deepEqual(facts20.slice(0,2).map((c:any)=>c.expected.body.data.stock),[3,7]);
console.log('PASS: 3 source contracts, continuous timelines, local font coverage, all 2520 pool frames and failure counts.');
