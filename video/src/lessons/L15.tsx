import React from 'react';
import {Sequence,useVideoConfig} from 'remotion';
import {Cover,Evidence,Prediction,TeachingFrame,at,tween,useClock} from '../components/Teaching';
import {C} from '../theme/course';
import {sectionAt} from '../data/catalog';
import facts from '../../lessons/L15/facts.json';
import {taskSchedule,poolAt} from '../data/pool';

// Times are an explicit teaching schedule, not measured service latency.
type State='waiting'|'running'|'fulfilled'|'rejected';
const TaskCard:React.FC<{id:string;state:State;progress:number;style?:React.CSSProperties}>=({id,state,progress,style})=>{
 const failed=state==='rejected',running=state==='running',done=state==='fulfilled';
 const color=failed?C.error:running||done?C.accent:C.muted;
 return <div style={{position:'absolute',width:366,height:100,boxSizing:'border-box',border:`${running?4:2}px solid ${running?C.accent:failed?C.error:C.line}`,borderRadius:14,background:failed?C.errorTint:running||done?C.tint:C.panel,padding:'14px 22px',...style}}>
  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><b style={{fontSize:38,lineHeight:1.2,color}}>{id}</b><span data-qa-text style={{fontSize:25,color}}>{{waiting:'等待',running:'处理中',fulfilled:'fulfilled · 成功',rejected:'rejected · 失败'}[state]}</span></div>
  <div style={{height:5,background:C.line,marginTop:12}}><div style={{height:5,width:`${progress*100}%`,background:color}}/></div>
 </div>;
};

export const L15Pool:React.FC=()=>{
 const {time}=useClock();const {section}=sectionAt('L15',time);
 const input=facts.cases[0].input;
 const state=poolAt(time);const finished=state.finished;const active=state.active.length;
 const success=finished.filter(t=>t.status==='fulfilled').length;const failure=finished.length-success;
 return <TeachingFrame id="L15">
  <div style={{...at(80,350,430,385),borderTop:`3px solid ${C.line}`,paddingTop:18}}><b style={{fontSize:30}}>等待区 · 原始a/b/c顺序</b></div>
  <div style={{...at(655,350,450,385),borderTop:`3px solid ${C.accent}`,paddingTop:18}}><b style={{fontSize:30}}>工作位 · limit = {input.limit}</b></div>
  <div style={{...at(1260,350,580,385),borderTop:`3px solid ${C.line}`,paddingTop:18}}><b style={{fontSize:30}}>结果区 · 按原始索引归位</b></div>
  {[0,1].map(slot=><div key={slot} style={{...at(655,435+slot*145,450,120),border:`2px dashed ${C.line}`,borderRadius:16,padding:'35px 28px',boxSizing:'border-box',fontSize:25,color:C.muted}}>{state.active.some(task=>task.slot===slot)?null:<>工作位 {slot+1} · 空闲</>}</div>)}
  {taskSchedule.map((task,index)=>{
   const state:State=time<task.start?'waiting':time<task.end?'running':task.status;
   let x=100,y=430+index*110;
   const workY=441+task.slot*145;
   if(time>=task.start&&time<task.end){const p=tween(time,task.start,task.start+1);x=100+(697-100)*p;y=y+(workY-y)*p;}
   if(time>=task.end){const p=tween(time,task.end,task.end+1);x=697+(1310-697)*p;y=workY+(430+index*110-workY)*p;}
   const progress=time<task.start?0:Math.min(1,(time-task.start)/(task.end-task.start));
   return <TaskCard key={task.id} id={task.id} state={state} progress={progress} style={{left:x,top:y}}/>;
  })}
  <div style={{...at(660,705,580,45),fontSize:27,color:C.accent,fontWeight:700}}>当前处理中 {active} 项 · 最大同时处理 2 项</div>
  <Evidence title="本批次观察 · 完成先后示意为b、a、c" lines={[
   `已结束 ${finished.length}/3    成功 ${success} 项    失败 ${failure} 项`,
   `结果顺序：${time>=52?'a: fulfilled, b: rejected, c: fulfilled':'原始a/b/c位置保持不变'}`,
   'max_active = 2 · 仅在前项结束后，空位才取后项',
  ]} insight={section.insight}/>
 </TeachingFrame>;
};
export const L15:React.FC=()=>{
 const {time}=useClock();const {fps}=useVideoConfig();const {section}=sectionAt('L15',time);
 if(section.key==='intro')return <Cover id="L15"/>;
 if(section.key==='predict')return <TeachingFrame id="L15"><Prediction id="L15" prompts={['b先失败，c是否必须等a也结束？','结果数组应按完成先后，还是原始输入位置？','已结束3/3时，为什么仍有一项失败？']} command="pnpm learn:step L15 1"/></TeachingFrame>;
 return <Sequence name="L15 task pool" from={0} premountFor={fps}><L15Pool/></Sequence>;
};
export const L15Poster=()=> <Cover id="L15"/>;
