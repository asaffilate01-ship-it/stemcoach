import { localDateKey } from "./studyCalendar";

export const INSIGHT_LIMIT=500;
type Attempt={id:string;user_id:string;question_id:string;correct:boolean;created_at:string;time_taken_seconds:number|null};
type Metadata={id:string;curriculum:string;subject:string;topic:string};
type Counts={attempts:number;correct:number;timed:number;seconds:number};
export type InsightTopic=Counts&{curriculum:string;subject:string;topic:string;accuracy:number;averageSeconds:number|null};
export type InsightWeek={start:string;end:string;attempts:number;correct:number;accuracy:number|null};
export function insightWindow(now:Date){
  if(!Number.isFinite(now.getTime()))throw new Error("Invalid date");
  const start=new Date(now.getFullYear(),now.getMonth(),now.getDate()-27);
  return {start:start.toISOString(),end:now.toISOString(),startDate:localDateKey(start),endDate:localDateKey(now)};
}
const nonempty=(v:unknown):v is string=>typeof v==="string"&&v.trim().length>0&&v.length<=250;
const obj=(v:unknown):Record<string,unknown>=>{
  if(!v||typeof v!=="object"||Array.isArray(v))throw new Error("Invalid record");
  return v as Record<string,unknown>;
};
export function validateInsightAttempts(raw:unknown,account:string,now:Date,total:unknown):Attempt[]{
  const w=insightWindow(now),seen=new Set<string>();
  if(!Array.isArray(raw)||typeof total!=="number"||!Number.isSafeInteger(total)||total<raw.length||raw.length>INSIGHT_LIMIT||raw.length!==Math.min(total,INSIGHT_LIMIT))throw new Error("Incomplete activity sample");
  return raw.map(value=>{
    const row=obj(value);
    const time=typeof row.created_at==="string"?Date.parse(row.created_at):NaN;
    if(row.user_id!==account||!nonempty(row.id)||seen.has(row.id)||!nonempty(row.question_id)||typeof row.correct!=="boolean"||!Number.isFinite(time)||time<Date.parse(w.start)||time>Date.parse(w.end))throw new Error("Invalid account activity");
    const duration=row.time_taken_seconds;
    if(duration!==null&&(typeof duration!=="number"||!Number.isSafeInteger(duration)||duration<0))throw new Error("Invalid duration");
    seen.add(row.id);
    return {id:row.id,user_id:account,question_id:row.question_id,correct:row.correct,created_at:row.created_at as string,time_taken_seconds:duration as number|null};
  });
}
export function buildLearningInsights(attempts:Attempt[],rawMetadata:unknown[],total:number,now:Date){
  const allowed=new Set(attempts.map(a=>a.question_id)),metadata=new Map<string,Metadata>(),ambiguous=new Set<string>();
  for(const value of rawMetadata){
    const row=obj(value);
    if(!nonempty(row.id)||!allowed.has(row.id)||!nonempty(row.curriculum)||!nonempty(row.subject)||!nonempty(row.topic))continue;
    if(metadata.has(row.id)){ambiguous.add(row.id);continue;}
    metadata.set(row.id,{id:row.id,curriculum:row.curriculum,subject:row.subject,topic:row.topic});
  }
  for(const id of ambiguous)metadata.delete(id);
  const weeks:InsightWeek[]=Array.from({length:4},(_,i)=>{
    const start=new Date(now.getFullYear(),now.getMonth(),now.getDate()-27+i*7);
    const end=new Date(start.getFullYear(),start.getMonth(),start.getDate()+6);
    return {start:localDateKey(start),end:localDateKey(end),attempts:0,correct:0,accuracy:null};
  });
  const topics=new Map<string,Counts&{curriculum:string;subject:string;topic:string}>();
  let missing=0,correct=0;
  for(const a of attempts){
    const date=localDateKey(new Date(a.created_at));
    const week=weeks.find(w=>date>=w.start&&date<=w.end);
    if(!week)throw new Error("Activity outside window");
    week.attempts++;if(a.correct){correct++;week.correct++;}
    const q=metadata.get(a.question_id);
    if(!q){missing++;continue;}
    const key=JSON.stringify([q.curriculum,q.subject,q.topic]);
    const row=topics.get(key)??{curriculum:q.curriculum,subject:q.subject,topic:q.topic,attempts:0,correct:0,timed:0,seconds:0};
    row.attempts++;if(a.correct)row.correct++;
    if(a.time_taken_seconds!==null){row.timed++;row.seconds+=a.time_taken_seconds;}
    topics.set(key,row);
  }
  for(const w of weeks)w.accuracy=w.attempts?Math.round(100*w.correct/w.attempts):null;
  const rows:InsightTopic[]=[...topics.values()].map(r=>({...r,accuracy:Math.round(100*r.correct/r.attempts),averageSeconds:r.timed?Math.round(r.seconds/r.timed):null})).sort((a,b)=>a.accuracy-b.accuracy||b.attempts-a.attempts||a.topic.localeCompare(b.topic));
  return {sample:attempts.length,total,correct,accuracy:attempts.length?Math.round(100*correct/attempts.length):null,missing,weeks,topics:rows,asOf:now.toISOString()};
}
export type LearningInsights=ReturnType<typeof buildLearningInsights>;
