import React from 'react';
import {Sequence,useVideoConfig} from 'remotion';
import {Arrow,Cover,Evidence,ModuleBox,Packet,Prediction,TeachingFrame,at,tween,useClock} from '../components/Teaching';
import {C} from '../theme/course';
import {sectionAt} from '../data/catalog';
import facts from '../../lessons/L20/facts.json';

export const L20Tools:React.FC=()=>{
 const {time}=useClock();const {section}=sectionAt('L20',time);const key=section.key;const rejected=key==='unknown';
 const stock=facts.cases[0].expected.body.data?.stock ?? 3;
 const modelCalls=rejected?1:time>=62?2:time>=8?1:0;
 const toolCalls=rejected?0:time>=36?1:0;
 const requestText=rejected?'delete_everything':'check_stock';
 let title:string,lines:string[];
 if(key==='request'){title='assistant工具申请（节选）';lines=['id: "call-1", type: "function"','name: "check_stock"','arguments: "{\\"product_id\\":\\"demo-headphones-001\\"}"'];}
 else if(key==='guard'){title='代码校验，尚未执行工具';lines=['工具白名单：check_stock','JSON参数解析 → product_id类型与权限校验','通过后才进入queryStock。'];}
 else if(key==='tool'){title='后端整理的工具结果';lines=[`product_id: "demo-headphones-001"`,`stock: ${stock}`,`source: "product-store"（由后端标注来源）`];}
 else if(key==='receipt'){title='tool回执放回消息列表（节选）';lines=['role: "tool", tool_call_id: "call-1"',`content: ${JSON.stringify(JSON.stringify({stock}))}`,'完整content还含product_id；申请与回执都保留。'];}
 else if(rejected){title='独立的未知工具分支';lines=['name: "delete_everything" → 不在白名单','HTTP 422 · 本分支model = 1, tool = 0','请求在执行前被拒绝。'];}
 else {title='本次成功结果';lines=[`{ product_id: "demo-headphones-001", stock: ${stock},`,'  source: "product-store" }','model = 2 · tool = 1'];}
 return <TeachingFrame id="L20">
  <svg style={{position:'absolute',inset:0,width:1920,height:1080}}><line x1={265} y1={345} x2={rejected?765:1725} y2={345} stroke={rejected?C.error:C.line} strokeWidth={2} strokeDasharray="8 8"/></svg>
  <div style={{...at(100,369,700,30),fontSize:21,color:C.muted}}>上方：数据移动示意 · 下方：各模块的职责</div>
  <ModuleBox label="模型" sub="提出工具请求" code="model.complete(messages)" active={key==='request'||key==='final'} style={at(90,405,350,220)}/>
  <ModuleBox label="代码校验" sub="白名单 · JSON · 参数" code="server/services/agent.js（工程目标）" active={key==='guard'} failed={rejected} style={at(590,405,350,220)}/>
  <ModuleBox label="工具函数" sub="queryStock按ID查询" code="由你的代码执行" active={key==='tool'} style={at(1090,405,350,220)}/>
  <ModuleBox label="商品存储" sub={`stock: ${stock}`} code="product-store" active={key==='tool'} style={at(1590,405,270,220)}/>
  <Arrow x1={440} y1={500} x2={590} y2={500} label="申请" active={key==='request'} failed={rejected}/>
  {!rejected&&<Arrow x1={940} y1={500} x2={1090} y2={500} label="获准调用" active={key==='guard'}/>}
  {rejected&&<div style={{...at(955,472,5,56),background:C.error}}/>}
  <Arrow x1={1440} y1={500} x2={1590} y2={500} label="读取" active={key==='tool'}/>
  <Arrow x1={1710} y1={710} x2={270} y2={710} label="tool回执 → 原消息列表 → 再请求模型" active={key==='receipt'||key==='final'}/>
  <div style={{...at(100,667,1670,45),fontSize:24,color:rejected?C.error:C.muted}}>{rejected?'本分支的工具申请被拒绝，没有读取商品存储。':`申请与回执编号 call-1 配对 · 当前分支 model=${modelCalls}，tool=${toolCalls}`}</div>
  <Packet time={time} start={11} end={16} from={[265,345]} to={[765,345]} label={requestText}/>
  <Packet time={time} start={28} end={32} from={[765,345]} to={[1265,345]} label="参数已通过"/>
  <Packet time={time} start={38} end={41} from={[1265,345]} to={[1725,345]} label="product_id"/>
  <Packet time={time} start={51} end={58} from={[1725,710]} to={[265,710]} label="tool · call-1"/>
  <Packet time={time} start={75} end={79} from={[265,345]} to={[765,345]} label={requestText} failed/>
  {rejected&&<div style={{...at(604,635,330,42),fontSize:27,color:C.error,fontWeight:700,textAlign:'center',opacity:tween(time,76,77)}}>在代码校验处停止</div>}
  <Evidence title={title} lines={lines} insight={section.insight} alert={rejected}/>
 </TeachingFrame>;
};
export const L20:React.FC=()=>{
 const {time}=useClock();const {fps}=useVideoConfig();const {section}=sectionAt('L20',time);
 if(section.key==='intro')return <Cover id="L20"/>;
 if(section.key==='predict')return <TeachingFrame id="L20"><Prediction id="L20" prompts={['库存从3变7后，下一次应由谁读取？','为什么申请与回执都要保留call-1编号？','未知工具应在哪里停止，工具调用几次？']} command="pnpm learn:step L20 1"/></TeachingFrame>;
 return <Sequence name="L20 tool protocol" from={0} premountFor={fps}><L20Tools/></Sequence>;
};
export const L20Poster=()=> <Cover id="L20"/>;
