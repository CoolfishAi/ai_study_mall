'use strict';
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const assets=path.resolve(__dirname,'../../电商AI工作台学习计划/动画/assets');
function createServer(directory=assets){return http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname==='/'){res.writeHead(302,{Location:'/L01.mp4'});res.end();return;}
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});res.end();return;}
 if(!/^\/L(01|15|20)\.(mp4|webp)$/.test(pathname)){res.writeHead(404);res.end();return;}
 const file=path.join(directory,pathname.slice(1));
 fs.stat(file,(error,stat)=>{
  if(error||!stat.isFile()){res.writeHead(404);res.end();return;}
  let start=0,end=stat.size-1,status=200;
  const headers={'Content-Type':file.endsWith('.mp4')?'video/mp4':'image/webp','Accept-Ranges':'bytes','Cache-Control':'no-cache'};
  if(req.headers.range){
   const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
   if(!m||(!m[1]&&!m[2])){res.writeHead(416,{'Content-Range':`bytes */${stat.size}`});res.end();return;}
   start=m[1]?Number(m[1]):Math.max(0,stat.size-Number(m[2]));
   end=m[1]?(m[2]?Math.min(Number(m[2]),end):end):end;
   if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=stat.size){res.writeHead(416,{'Content-Range':`bytes */${stat.size}`});res.end();return;}
   status=206;headers['Content-Range']=`bytes ${start}-${end}/${stat.size}`;
  }
  headers['Content-Length']=end-start+1;res.writeHead(status,headers);
  if(req.method==='HEAD'){res.end();return;}
  const stream=fs.createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
 });
});}
if(require.main===module){const server=createServer();server.on('error',e=>{console.error(e.message);process.exitCode=1;});server.listen(3301,'127.0.0.1',()=>console.log('Native video player: http://127.0.0.1:3301/L01.mp4 (also L15.mp4, L20.mp4)'));}
module.exports={createServer};
