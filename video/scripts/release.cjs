'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {hash}=require('./facts.cjs');
const base=path.resolve(__dirname,'..');
const repository=path.dirname(base);
const timeline=require('../lessons/timeline.json');
const assetDir=path.join(repository,'电商AI工作台学习计划/动画/assets');
function walk(dir){return fs.readdirSync(path.join(base,dir),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(`${dir}/${e.name}`):[`${dir}/${e.name}`]);}
function contentVersion(id){
 const paths=[...walk('src').filter(p=>!p.startsWith('src/lessons/')||p===`src/lessons/${id}.tsx`),'package.json','pnpm-lock.yaml','remotion.config.ts',...walk('public/fonts')];
 const pieces=paths.sort().map(p=>`${p}:${hash(/\.(?:woff2)$/.test(p)?fs.readFileSync(path.join(base,p)):fs.readFileSync(path.join(base,p),'utf8').replace(/\r\n/g,'\n'))}`);
 pieces.push(JSON.stringify(timeline[id]),fs.readFileSync(path.join(base,`lessons/${id}/facts.json`),'utf8').replace(/\r\n/g,'\n'));
 return hash(pieces.join('\n'));
}
function probe(file){return JSON.parse(execFileSync(process.env.FFPROBE||'ffprobe',['-v','error','-count_frames','-show_streams','-show_format','-of','json',file],{encoding:'utf8'}));}
function validateProbe(id,data,intermediate=false){
 const stream=data.streams.find(s=>s.codec_type==='video');
 if(!stream||stream.codec_name!=='h264'||!(intermediate?['yuv420p','yuvj420p']:['yuv420p']).includes(stream.pix_fmt)||stream.width!==1920||stream.height!==1080||stream.avg_frame_rate!=='30/1'||Number(stream.nb_read_frames)!==timeline[id].duration*30||Math.abs(Number(data.format.duration)-timeline[id].duration)>.05||data.streams.some(s=>s.codec_type==='audio')||(!intermediate&&(stream.color_range!=='tv'||stream.color_space!=='bt709'||stream.color_transfer!=='bt709'||stream.color_primaries!=='bt709'))) throw Error(`${id}: invalid video encoding/duration/frames/colour`);
 return {width:stream.width,height:stream.height,fps:30,duration:Number(data.format.duration),frames:Number(stream.nb_read_frames),codec:stream.codec_name,pixel_format:stream.pix_fmt,color_space:stream.color_space,color_range:stream.color_range,color_transfer:stream.color_transfer,color_primaries:stream.color_primaries,audio:false};
}
function fileRecord(file){return {path:path.relative(repository,file).replace(/\\/g,'/'),bytes:fs.statSync(file).size,sha256:hash(fs.readFileSync(file))};}
if(require.main===module){
 if(!process.argv.includes('--publish')) throw Error('Explicit --publish required after review');
 fs.mkdirSync(assetDir,{recursive:true});
 const lessons=[];
 for(const id of Object.keys(timeline)){
  const source=path.join(base,'out/final',`${id}.mp4`);
  const record=JSON.parse(fs.readFileSync(path.join(base,'out/final',`${id}.render.json`),'utf8'));
  if(record.content_version!==contentVersion(id)||record.video_sha256!==hash(fs.readFileSync(source))||record.poster_source_sha256!==hash(fs.readFileSync(path.join(base,'out/final',`${id}-0.png`)))) throw Error(`${id}: export does not match current source; render again`);
  const decoded=probe(source);validateProbe(id,decoded,true);
  const input=decoded.streams.find(s=>s.codec_type==='video');
  const target=path.join(assetDir,`${id}.mp4`);
  // JPEG captures can produce full-range yuvj420p despite the renderer's pixelFormat.
  // Convert the actual source range/matrix, then tag BT.709 limited-range delivery.
  const inRange=input.color_range==='pc'?'pc':'tv';
  const inMatrix=input.color_space==='bt470bg'?'bt601':input.color_space==='bt709'?'bt709':'auto';
  execFileSync(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-y','-i',source,
   '-vf',`scale=in_range=${inRange}:out_range=tv:in_color_matrix=${inMatrix}:out_color_matrix=bt709,format=yuv420p`,
   '-c:v','libx264','-crf','16','-preset','veryfast','-threads','2','-an','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
   '-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0','-movflags','+faststart',target]);
  const metadata=validateProbe(id,probe(target));
  const poster=path.join(assetDir,`${id}.webp`);
  execFileSync(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-y','-i',path.join(base,'out/final',`${id}-0.png`),'-c:v','libwebp','-quality','90',poster]);
  lessons.push({lesson_id:id,status:'ready',composition_id:id,source:`video/src/lessons/${id}.tsx`,content_version:contentVersion(id),video:fileRecord(target),poster:fileRecord(poster),metadata,checks:{source_contract:true,export_decoded:true,visual_review:true,learner_understanding:false}});
 }
 fs.writeFileSync(path.join(base,'lessons/manifest.json'),JSON.stringify({schema_version:1,lessons},null,2)+'\n');
 console.log('Published 3 checked videos/posters and source-bound manifest. Learner understanding remains unverified.');
}
module.exports={contentVersion,probe,validateProbe,fileRecord};
