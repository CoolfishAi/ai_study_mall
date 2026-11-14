import React from 'react';
import {AbsoluteFill,Easing,Interactive,interpolate,useCurrentFrame,useVideoConfig} from 'remotion';
import {C,ease,family} from '../theme/course';
import {lessons,sectionAt,type LessonId} from '../data/catalog';
import '../theme/course-font';

export const clamp = {extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
export const tween = (time:number,start:number,end:number) => interpolate(time,[start,end],[0,1],{...clamp,easing:Easing.bezier(...ease)});
export const useClock = () => {const frame=useCurrentFrame();const {fps}=useVideoConfig();return {frame,fps,time:frame/fps};};
export const at = (x:number,y:number,width:number,height?:number):React.CSSProperties => ({position:'absolute',left:x,top:y,width,...(height===undefined?{}:{height})});

export const TeachingFrame:React.FC<{id:LessonId;children:React.ReactNode}> = ({id,children}) => {
  const {time}=useClock();const {section,index,lesson}=sectionAt(id,time);
  const enter=tween(time,section.start,section.start+.5);
  return <AbsoluteFill style={{background:C.paper,color:C.ink,fontFamily:family}}>
    <div style={{...at(80,55,1760,74),display:'flex',alignItems:'center',justifyContent:'space-between',borderBottom:`2px solid ${C.line}`,paddingBottom:22}}>
      <div style={{display:'flex',alignItems:'baseline',gap:28}}><b style={{fontSize:52,color:C.accent}}>{id}</b><span style={{fontSize:29}}>电商AI工作台 · 动态过程</span></div>
      <span style={{fontSize:24,color:C.muted}}>教学示意 · 静音阅读 · 可手动暂停</span>
    </div>
    <Interactive.Div name="Current explanation" style={{...at(80,166,1760,150),opacity:.35+.65*enter,translate:`${(1-enter)*28}px 0px`}}>
      <div data-qa-text style={{fontSize:54,lineHeight:1.35,fontWeight:700,letterSpacing:-1}}>{section.title}</div>
      <div data-qa-text style={{fontSize:30,color:C.muted,marginTop:18}}>{section.explain}</div>
    </Interactive.Div>
    {children}
    <div style={{...at(80,1030,1760,5),background:C.line}}><div style={{height:5,width:`${100*time/lesson.duration}%`,background:C.accent}}/></div>
    <div style={{...at(80,1045,1760,28),fontSize:20,color:C.muted,display:'flex',justifyContent:'space-between'}}>
      <span>{index+1} / {lesson.sections.length} · {section.key==='predict'?'请暂停，闭卷解释':'时间轴用于说明先后，不代表实际耗时'}</span><span>{Math.floor(time)}秒 / {lesson.duration}秒</span>
    </div>
  </AbsoluteFill>;
};

type BoxProps={label:string;sub:string;code?:string;active?:boolean;failed?:boolean;style?:React.CSSProperties};
const ModuleInner:React.FC<BoxProps>=({label,sub,code='',active=false,failed=false,style}) => <Interactive.Div name={label} style={{boxSizing:'border-box',border:`${active||failed?4:2}px solid ${failed?C.error:active?C.accent:C.line}`,borderRadius:16,background:failed?C.errorTint:active?C.tint:C.panel,padding:'22px 20px',...style}}>
  <div data-qa-text style={{fontSize:37,fontWeight:700,color:failed?C.error:active?C.accent:C.ink}}>{label}</div>
  <div data-qa-text style={{fontSize:25,marginTop:13,color:C.muted,lineHeight:1.5}}>{sub}</div>
  {code&&<div data-qa-text style={{fontSize:21,marginTop:16,lineHeight:1.35,overflowWrap:'anywhere',color:C.muted}}>{code}</div>}
</Interactive.Div>;
export const ModuleBox=Interactive.withSchema({Component:ModuleInner,componentName:'<ModuleBox>',wrapInSequence:true,schema:{
 label:{type:'text-content',default:'模块',description:'模块名称'},sub:{type:'text-content',default:'职责',description:'职责说明'},
 code:{type:'text-content',default:'',description:'文件位置'},active:{type:'boolean',default:false,description:'当前模块'},failed:{type:'boolean',default:false,description:'失败状态'},
}});

export const Arrow:React.FC<{x1:number;y1:number;x2:number;y2:number;label?:string;active?:boolean;failed?:boolean;dashed?:boolean}> = ({x1,y1,x2,y2,label='',active=false,failed=false,dashed=false})=>{
 const stroke=failed?C.error:active?C.accent:C.line;
 const len=Math.hypot(x2-x1,y2-y1),a=Math.atan2(y2-y1,x2-x1),size=12;
 return <svg style={{position:'absolute',inset:0,width:1920,height:1080,pointerEvents:'none',overflow:'visible'}}>
  <line x1={x1} y1={y1} x2={x2-Math.cos(a)*8} y2={y2-Math.sin(a)*8} stroke={stroke} strokeWidth={active?5:3} strokeDasharray={dashed?'9 8':undefined}/>
  <path d={`M${x2},${y2} L${x2-size*Math.cos(a-.5)},${y2-size*Math.sin(a-.5)} L${x2-size*Math.cos(a+.5)},${y2-size*Math.sin(a+.5)} Z`} fill={stroke}/>
  {label&&len>40&&<text x={(x1+x2)/2} y={(y1+y2)/2-16} textAnchor="middle" fill={active?C.accent:C.muted} fontFamily={family} fontSize={24} fontWeight={600}>{label}</text>}
 </svg>;
};

export const Packet:React.FC<{time:number;start:number;end:number;from:[number,number];to:[number,number];label:string;failed?:boolean}> = ({time,start,end,from,to,label,failed=false})=>{
 const visible=time>=start&&time<end; if(!visible)return null;const p=tween(time,start,end);
 return <div style={{...at(from[0]+(to[0]-from[0])*p-120,from[1]+(to[1]-from[1])*p-22,240,44),borderRadius:10,background:failed?C.error:C.accent,color:C.panel,fontSize:24,fontWeight:600,textAlign:'center',whiteSpace:'nowrap',paddingTop:3,boxSizing:'border-box',boxShadow:`0 8px 22px ${C.line}`}}>{label}</div>;
};

export const Evidence:React.FC<{title:string;lines:string[];insight:string;alert?:boolean}> = ({title,lines,insight,alert=false}) => <>
 <Interactive.Div name="Data snapshot" style={{...at(80,780,1080,222),background:C.panel,border:`2px solid ${C.line}`,borderRadius:14,padding:'20px 28px',boxSizing:'border-box'}}>
  <div style={{fontSize:23,color:C.muted,marginBottom:12}}>{title}</div>
  <div data-qa-text style={{fontSize:28,lineHeight:1.48,whiteSpace:'pre-wrap',overflowWrap:'anywhere',color:alert?C.error:C.ink}}>{lines.join('\n')}</div>
 </Interactive.Div>
 <div style={{...at(1230,790,600,210),borderTop:`4px solid ${alert?C.error:C.accent}`,paddingTop:24,boxSizing:'border-box'}}>
  <div style={{fontSize:23,color:C.muted,marginBottom:15}}>此时要记住</div><div data-qa-text style={{fontSize:34,lineHeight:1.6,fontWeight:600}}>{insight}</div>
 </div>
</>;

export const Cover:React.FC<{id:LessonId}> = ({id})=>{
 const {time}=useClock();const lesson=lessons[id];const p=tween(time,.1,.7);
 const wording={L01:['一句问题','两次HTTP请求'],L15:['两个工作位','三项各自结束'],L20:['一张工具申请','代码校验后执行']}[id];
 return <AbsoluteFill style={{background:C.paper,color:C.ink,fontFamily:family}}>
  <div style={{...at(100,70,1720,90),borderBottom:`2px solid ${C.line}`,display:'flex',alignItems:'center',justifyContent:'space-between'}}><span style={{fontSize:32,color:C.accent,fontWeight:700}}>{id} · 电商AI工作台</span><span style={{fontSize:25,color:C.muted}}>教学示意 · 静音版 · 可暂停</span></div>
  <div style={{...at(100,237,1500,290),fontSize:101,lineHeight:1.36,fontWeight:700,letterSpacing:-3,translate:`${(1-p)*24}px 0px`}}><div>{wording[0]}</div><div style={{color:C.accent}}>{wording[1]}</div></div>
  <div style={{...at(105,575,1450,80),fontSize:34,color:C.muted,lineHeight:1.6}}>{lesson.thesis}</div>
  <div style={{...at(105,755,1710,8),background:C.line}}><div style={{width:900*p,height:8,background:C.accent}}/></div>
  <div style={{...at(105,820,1650,100),fontSize:29,color:C.muted}}>跟随数据移动，看清当前由谁处理。最后关闭动画，用自己的例子再讲一次。</div>
  <div style={{...at(105,985,1600,40),fontSize:23,color:C.muted}}>{lesson.duration}秒 · 1920×1080 · 动画时间用于讲解先后</div>
 </AbsoluteFill>;
};

export const Prediction:React.FC<{id:LessonId;prompts:string[];command:string}> = ({id,prompts,command})=> <>
 <div style={{...at(100,360,1720,358),background:C.tint,borderRadius:20,padding:'40px 50px',boxSizing:'border-box'}}>
  <div style={{fontSize:28,color:C.accent,fontWeight:700,marginBottom:28}}>现在手动暂停，合上资料</div>
  {prompts.map((q,i)=><div key={q} data-qa-text style={{fontSize:40,lineHeight:1.75}}><span style={{color:C.accent,marginRight:25}}>{i+1}.</span>{q}</div>)}
 </div>
 <Evidence title={`${id} · 回到真实练习核对`} lines={[command,'先预测，再执行；尚未填写的TODO仍是待实现。']} insight="口述、独立改动和失败验证，才是本人的学习证据。"/>
</>;
