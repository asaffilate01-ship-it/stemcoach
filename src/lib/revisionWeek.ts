import { rankRevisionEvidence, revisionIdentity, type MasteryEvidence, type RevisionPriority, type RevisionScope } from "./educationBridge";

export interface ScheduledRevision {
  id: string;
  curriculum: string;
  subject: string;
  topic: string;
  mastery: number;
  practicePath: string;
  reason: "due" | "focus" | "follow-up";
  estimatedMinutes: number;
}
export interface RevisionDay {
  date: string;
  tasks: ScheduledRevision[];
  minutes: number;
}
export interface RevisionWeek {
  dates: RevisionDay[];
  totalTopics: number;
  remainingTopics: number;
  estimatedMinutes: number;
}

/** Deterministic local suggestions; no grade, completion or record mutation. */
export function buildRevisionWeek(rows: MasteryEvidence[], now: Date, maxDaily = 3, scope: RevisionScope = {}): RevisionWeek {
  if (!Number.isFinite(now.getTime())) throw new Error("A valid date is required");
  const max = Number.isSafeInteger(maxDaily) ? Math.min(4, Math.max(1,maxDaily)) : 3;
  const start = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dates: RevisionDay[] = Array.from({length:7},(_,offset)=>{
    const day = new Date(start);
    day.setUTCDate(start.getUTCDate()+offset);
    return {date:day.toISOString().slice(0,10),tasks:[],minutes:0};
  });
  const priorities = rankRevisionEvidence(rows,now,scope);
  const firstDay = new Map<string,number>();
  const makeTask=(p:RevisionPriority,reason:ScheduledRevision["reason"],offset:number):ScheduledRevision=>({
    id:JSON.stringify([p.curriculum,p.subject,p.topic,offset]),
    curriculum:p.curriculum,subject:p.subject,topic:p.topic,mastery:p.mastery,
    practicePath:p.practicePath,reason,estimatedMinutes:15,
  });
  // First cover at most ten distinct priorities, earliest available day first.
  for(const p of priorities.slice(0,10)){
    const destination=dates.findIndex(d=>d.tasks.length<max);
    if(destination<0)break;
    dates[destination].tasks.push(makeTask(p,p.due?"due":"focus",destination));
    firstDay.set(revisionIdentity(p),destination);
  }
  // Repeat a due or weak skill after at least three days, only if capacity remains.
  for(const p of priorities.slice(0,10)){
    if(!p.due&&p.mastery>=65)continue;
    const original=firstDay.get(revisionIdentity(p));
    if(original===undefined)continue;
    const followUp=dates.findIndex((d,i)=>i>=original+3&&d.tasks.length<max&&
      !d.tasks.some(task=>revisionIdentity(task)===revisionIdentity(p)));
    if(followUp>=0)dates[followUp].tasks.push(makeTask(p,"follow-up",followUp));
  }
  for(const d of dates)d.minutes=d.tasks.reduce((sum,t)=>sum+t.estimatedMinutes,0);
  return {dates,totalTopics:firstDay.size,remainingTopics:priorities.length-firstDay.size,
    estimatedMinutes:dates.reduce((sum,d)=>sum+d.minutes,0)};
}
