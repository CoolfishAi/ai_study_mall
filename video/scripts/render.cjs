'use strict';
// One bundle and one browser, with videos rendered sequentially to bound memory.
const fs = require('node:fs');
const path = require('node:path');
const {bundle} = require('@remotion/bundler');
const {openBrowser,selectComposition,renderStill,renderMedia} = require('@remotion/renderer');
const {contentVersion}=require('./release.cjs');
const {hash}=require('./facts.cjs');
const video = path.resolve(__dirname,'..');
const timeline = require('../lessons/timeline.json');
const mode = process.argv[2] || 'review';
const concurrency=Number(process.env.REMOTION_CONCURRENCY||2);
if(!Number.isSafeInteger(concurrency)||concurrency<1||concurrency>8) throw Error('REMOTION_CONCURRENCY must be 1–8');
if (!['review','final','smoke'].includes(mode)) throw Error('Use review, final or smoke');
const ids = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(timeline);
if(ids.some(id=>!timeline[id])) throw Error('Unknown lesson');
const output = path.join(video,'out',mode);
fs.mkdirSync(output,{recursive:true});
(async()=>{
 const versions=Object.fromEntries(ids.map(id=>[id,contentVersion(id)]));
 console.log('Bundling current source…');
 let lastBundle=-1;
 const serveUrl=await bundle({entryPoint:path.join(video,'src/index.ts'),outDir:path.join(video,'out/bundle'),
  onProgress:p=>{const bucket=Math.floor(p/25);if(bucket!==lastBundle){console.log(`Bundle ${p}%`);lastBundle=bucket;}},
 });
 const browserExecutable=process.env.REMOTION_BROWSER_EXECUTABLE || undefined;
 const chromiumOptions={gl:process.platform==='win32'?'angle':'swangle'};
 const browser=await openBrowser('chrome',{browserExecutable,chromiumOptions,logLevel:'warn'});
 const shared={serveUrl,puppeteerInstance:browser,chromiumOptions,logLevel:'warn'};
 try {
  for(const id of ids){
   const composition=await selectComposition({...shared,id});
   if(composition.durationInFrames!==timeline[id].duration*30 || composition.fps!==30 || composition.width!==1920 || composition.height!==1080) throw Error(`${id}: metadata mismatch`);
   const frames=mode==='smoke'?[0,Math.floor(composition.durationInFrames/2),composition.durationInFrames-1]:
    [...new Set([0,...timeline[id].sections.map(s=>Math.min(composition.durationInFrames-1,Math.round((s.start+Math.min(3,(s.end-s.start)/2))*30))),composition.durationInFrames-1])];
   for(const frame of frames){await renderStill({...shared,composition,frame,output:path.join(output,`${id}-${frame}.png`),imageFormat:'png',scale:mode==='final'?1:.5});}
   console.log(`${id}: ${frames.length} keyframes rendered`);
   if(mode==='smoke') continue;
   let lastPercent=-1;
   await renderMedia({...shared,composition,codec:'h264',pixelFormat:'yuv420p',crf:mode==='final'?18:25,
    scale:mode==='final'?1:.5,imageFormat:'jpeg',jpegQuality:95,concurrency,muted:true,
    outputLocation:path.join(output,`${id}.mp4`),
    onProgress:({progress})=>{const p=Math.floor(progress*10)*10;if(p!==lastPercent){console.log(`${id}: ${p}%`);lastPercent=p;}},
   });
   console.log(`${id}: ${mode} MP4 complete`);
   if(mode==='final'){
    if(contentVersion(id)!==versions[id]) throw Error(`${id}: source changed during render`);
    fs.writeFileSync(path.join(output,`${id}.render.json`),JSON.stringify({content_version:versions[id],video_sha256:hash(fs.readFileSync(path.join(output,`${id}.mp4`))),poster_source_sha256:hash(fs.readFileSync(path.join(output,`${id}-0.png`)))},null,2)+'\n');
   }
  }
 } finally {await browser.close({silent:true});}
})().catch(error=>{console.error(error);process.exitCode=1;});
