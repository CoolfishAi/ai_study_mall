// A deterministic teaching schedule, not measured request latency.
export const taskSchedule = [
 {id:'a',slot:0,start:12,end:42,status:'fulfilled'},
 {id:'b',slot:1,start:13,end:33,status:'rejected'},
 {id:'c',slot:1,start:36,end:52,status:'fulfilled'},
] as const;
export const poolAt=(time:number)=>({
 active:taskSchedule.filter(t=>time>=t.start&&time<t.end),
 finished:taskSchedule.filter(t=>time>=t.end),
});
