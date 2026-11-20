import React from 'react';
import {Sequence,useVideoConfig} from 'remotion';
import {Arrow,Cover,Evidence,ModuleBox,Packet,Prediction,TeachingFrame,at,tween,useClock} from '../components/Teaching';
import {C} from '../theme/course';
import {sectionAt} from '../data/catalog';
import facts from '../../lessons/L01/facts.json';

const normal=facts.cases[0];
export const L01Flow:React.FC=()=>{
 const {time}=useClock();const {section}=sectionAt('L01',time);const k=section.key;
 const empty=k==='empty',fail=k==='failure';
 const step=k==='request'?0:k==='validate'||empty?1:['model','answer'].includes(k)||fail?2:3;
 let lines:string[],title:string;
 if(k==='request'||k==='validate'){title='客户端请求 → 后端收到的对象';lines=['POST /api/chat',JSON.stringify(normal.input),'req.body.question → 校验类型、空白与长度'];}
 else if(k==='model'){title='后端 → 模型的messages（节选）';lines=['[ { role: "system", content: "规则…" },','  { role: "user", content: "什么是HTTP" } ]','await client.chat.completions.create(...)'];}
 else if(k==='answer'){title='ai.js → chat.js：回答字符串（本地固定回答节选）';lines=['answer = "HTTP让客户端与服务端按约定交换请求和响应。"','callLLM(question) → 有效文本','检查空回答与截断，再交给路由。'];}
 else if(empty){title='空白输入分支';lines=['{ question: "  " } → trim后为空','HTTP 400 · body.code = 1','calls.model = 0'];}
 else if(fail){title='上游失败分支';lines=['模型已尝试调用 → 异常被捕获','HTTP 502 · body.code = 1','calls.model = 1 · 不返回上游原始错误'];}
 else {title='后端 → 客户端：统一响应';lines=['HTTP 200','{ "code": 0, "data": { "answer": "…" } }','路由把answer字符串包装成JSON。'];}
 return <TeachingFrame id="L01">
  <div style={{...at(440,330,1040,370),border:`2px solid ${C.line}`,borderRadius:24,background:C.panel}}/>
  <div style={{...at(465,375,1010,36),fontSize:23,color:C.muted}}>你的Node后端 · 下面三块主要通过JavaScript函数连接</div>
  {['request','validate','model'].includes(k)&&<><svg style={{position:'absolute',inset:0,width:1920,height:1080}}><line x1={225} y1={345} x2={1695} y2={345} stroke={C.line} strokeWidth={2} strokeDasharray="8 8"/></svg><div style={{...at(80,373,310,32),fontSize:21,color:C.muted}}>上方：数据移动示意</div></>}
  <ModuleBox label="客户端" sub="Postman发起请求" code="{ question: … }" active={k==='request'||k==='respond'} style={at(80,425,290,195)}/>
  <ModuleBox label="入口" sub="解析JSON、找路由" code="server/app.js" active={step===0} style={at(480,420,272,215)}/>
  <ModuleBox label="路由" sub="校验问题、包装响应" code="server/routes/chat.js" active={step===1||k==='respond'} failed={empty} style={at(826,420,272,215)}/>
  <ModuleBox label="AI服务" sub="组消息、请求模型" code="server/services/ai.js" active={step===2} failed={fail} style={at(1172,420,272,215)}/>
  <ModuleBox label="模型服务" sub="按上下文生成回答" code="远端接口 / 本机替身" active={k==='model'||k==='answer'} style={at(1550,425,290,195)}/>
  <Arrow x1={370} y1={500} x2={480} y2={500} label="HTTP①" active={k==='request'}/>
  <Arrow x1={752} y1={500} x2={826} y2={500} label="调用" dashed active={k==='validate'}/>
  <Arrow x1={1098} y1={500} x2={1172} y2={500} label="调用" dashed active={k==='model'}/>
  <Arrow x1={1444} y1={500} x2={1550} y2={500} label="HTTP②" active={k==='model'}/>
  <Arrow x1={1695} y1={700} x2={1308} y2={700} label="回答返回" active={k==='answer'} failed={fail}/>
  <Arrow x1={960} y1={737} x2={225} y2={737} label={empty?'400':fail?'502':'JSON响应返回'} active={k==='respond'||empty} failed={empty||fail}/>
  <Packet time={time} start={8} end={11} from={[225,345]} to={[616,345]} label="question"/>
  <Packet time={time} start={18} end={20.5} from={[616,345]} to={[962,345]} label="检查问题"/>
  <Packet time={time} start={29} end={32} from={[962,345]} to={[1308,345]} label="messages"/>
  <Packet time={time} start={34} end={38} from={[1308,345]} to={[1695,345]} label="messages"/>
  <Packet time={time} start={44} end={48} from={[1695,700]} to={[1308,700]} label="回答文本"/>
  <Packet time={time} start={57} end={61} from={[962,737]} to={[225,737]} label="JSON响应"/>
  {empty&&<div style={{...at(830,652,260,45),textAlign:'center',fontSize:27,color:C.error,fontWeight:700,opacity:tween(time,66,67)}}>在这里停止</div>}
  <Evidence title={title} lines={lines} insight={section.insight} alert={empty||fail}/>
 </TeachingFrame>;
};
export const L01:React.FC=()=>{
 const {time}=useClock();const {fps}=useVideoConfig();const {section}=sectionAt('L01',time);
 if(section.key==='intro')return <Cover id="L01"/>;
 if(section.key==='predict')return <TeachingFrame id="L01"><Prediction id="L01" prompts={['问题只有空格，应该在哪个文件停止？','返回什么HTTP状态？模型调用几次？','为什么三个后端文件不等于三次网络请求？']} command="pnpm learn:step L01 2"/></TeachingFrame>;
 return <Sequence name="L01 data path" from={0} premountFor={fps}><L01Flow/></Sequence>;
};
export const L01Poster=()=> <Cover id="L01"/>;
