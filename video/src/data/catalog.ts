import timeline from '../../lessons/timeline.json';
export type LessonId = 'L01'|'L15'|'L20';
export type Section = {key:string;start:number;end:number;title:string;explain:string;insight:string};
export type Lesson = {duration:number;title:string;thesis:string;sections:Section[]};
export const lessons:Record<LessonId,Lesson> = timeline;
export const sectionAt = (id:LessonId,time:number) => {
  const lesson = lessons[id];
  const index = lesson.sections.findIndex(s=>time>=s.start && time<s.end);
  const selected = index<0 ? lesson.sections.length-1 : index;
  return {section:lesson.sections[selected],index:selected,lesson};
};
