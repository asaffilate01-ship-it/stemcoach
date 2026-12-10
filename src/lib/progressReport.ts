import { localDateKey } from "./studyCalendar";

export type ReportPeriod = "week" | "month" | "all";
export type ReportWindow = { start: string | null; startDate: string | null; end: string; endDate: string };
export const REPORT_ROW_LIMIT = 5000;
const PAGE_SIZE = 250;
export class ReportTooLarge extends Error {}
export function reportWindow(period: ReportPeriod, now: Date): ReportWindow {
  if (!Number.isFinite(now.getTime())) throw new Error("Invalid report date");
  const start = period === "all" ? null : new Date(now.getFullYear(),now.getMonth(),now.getDate()-(period==="week"?6:29));
  return {start:start?.toISOString()??null,startDate:start?localDateKey(start):null,end:now.toISOString(),endDate:localDateKey(now)};
}

type Page = {data: unknown[] | null; count: number | null; error: unknown};
export async function readCompleteReportRows(fetchPage:(first:number,last:number)=>PromiseLike<Page>): Promise<unknown[]> {
  const rows: unknown[] = [];
  let expected: number | null = null;
  while (true) {
    const page = await fetchPage(rows.length,rows.length+PAGE_SIZE-1);
    if (page.error || !Array.isArray(page.data) || typeof page.count !== "number" || !Number.isSafeInteger(page.count) || page.count < 0) throw new Error("Report data unavailable");
    if (page.count > REPORT_ROW_LIMIT) throw new ReportTooLarge("Choose a shorter reporting period");
    if (expected !== null && page.count !== expected) throw new Error("Report changed while loading");
    expected = page.count;
    if (page.data.length>PAGE_SIZE || rows.length+page.data.length>expected) throw new Error("Invalid report page");
    rows.push(...page.data);
    if(rows.length===expected)return rows;
    if(page.data.length===0)throw new Error("Incomplete report");
  }
}
export type ReportDay = {date:string;attempts:number;correct:number;studyMinutes:number|null};
export type ReportStats = {xp:number;level:number;streak:number};
export type ProgressReport = {days:ReportDay[];attempts:number;correct:number;accuracy:number|null;studyMinutes:number;activeDays:number;stats:ReportStats|null;asOf:string};
const nonnegative = (v:unknown):v is number=>typeof v==="number" && Number.isSafeInteger(v) && v>=0;
function record(v:unknown):Record<string,unknown> {
  if (!v || typeof v!=="object" || Array.isArray(v)) throw new Error("Invalid report record");
  return v as Record<string,unknown>;
}
function dateKey(v:unknown):v is string {
  if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
  const parsed=new Date(v+"T00:00:00Z");
  return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===v;
}
export function buildProgressReport(accountId:string,window:ReportWindow,attempts:unknown[],goals:unknown[],rawStats:unknown):ProgressReport {
  const days=new Map<string,ReportDay>(),seen=new Set<string>(),goalDates=new Set<string>();
  const day=(date:string)=>{let d=days.get(date);if(!d){d={date,attempts:0,correct:0,studyMinutes:null};days.set(date,d);}return d;};
  const inWindow=(date:string)=>date<=window.endDate&&(!window.startDate||date>=window.startDate);
  for(const value of attempts){
    const row=record(value);
    if(row.user_id!==accountId||typeof row.id!=="string"||!row.id||seen.has(row.id)||typeof row.correct!=="boolean"||typeof row.created_at!=="string")throw new Error("Invalid or duplicate attempt");
    const time=Date.parse(row.created_at);
    if(!Number.isFinite(time)||time>Date.parse(window.end)||(window.start&&time<Date.parse(window.start)))throw new Error("Attempt outside report");
    const date=localDateKey(new Date(time));
    if(!inWindow(date))throw new Error("Attempt outside report day");
    seen.add(row.id);const d=day(date);d.attempts++;if(row.correct)d.correct++;
  }
  for(const value of goals){
    const row=record(value);
    if(row.user_id!==accountId||!dateKey(row.date)||!inWindow(row.date)||goalDates.has(row.date)||!nonnegative(row.completed_minutes))throw new Error("Invalid study log");
    goalDates.add(row.date);day(row.date).studyMinutes=row.completed_minutes;
  }
  let stats:ReportStats|null=null;
  if(rawStats!=null){
    const row=record(rawStats);
    if(row.user_id!==accountId||!nonnegative(row.xp)||!nonnegative(row.streak)||!nonnegative(row.level)||row.level<1)throw new Error("Invalid account statistics");
    stats={xp:row.xp,streak:row.streak,level:row.level};
  }
  const ordered=[...days.values()].sort((a,b)=>b.date.localeCompare(a.date));
  const total=ordered.reduce((n,d)=>n+d.attempts,0),correct=ordered.reduce((n,d)=>n+d.correct,0);
  return {days:ordered,attempts:total,correct,accuracy:total?Math.round(correct/total*100):null,studyMinutes:ordered.reduce((n,d)=>n+(d.studyMinutes??0),0),activeDays:ordered.filter(d=>d.attempts>0||(d.studyMinutes??0)>0).length,stats,asOf:window.end};
}
export function progressReportCsv(report:ProgressReport,period:ReportPeriod):string {
  return ["STEMCoach recorded learning activity (formative; not official grades)","Period,"+period,"Checked at,"+report.asOf,"Recorded attempts,"+report.attempts,"Recorded accuracy (%),"+(report.accuracy??""),"Logged study minutes,"+report.studyMinutes,"Active days,"+report.activeDays,"","Date,Recorded attempts,Correct,Accuracy (%),Logged minutes",...report.days.map(d=>[d.date,d.attempts,d.correct,d.attempts?Math.round(d.correct/d.attempts*100):"",d.studyMinutes??""].join(","))].join("\n");
}
