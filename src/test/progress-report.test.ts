import {describe,it,expect} from "vitest";
import {buildProgressReport,reportWindow,progressReportCsv,readCompleteReportRows,ReportTooLarge,REPORT_ROW_LIMIT} from "@/lib/progressReport";
import {localDateKey} from "@/lib/studyCalendar";
const now=new Date(2026,11,10,12,0,0);
const w=reportWindow("week",now);
const attempt=(id:string,date:Date,correct=true,user_id="a")=>({id,user_id,created_at:date.toISOString(),correct});
const goal=(date:string,completed_minutes:number,user_id="a")=>({date,user_id,completed_minutes});
describe("account-bound recorded progress report",()=>{
 it("uses seven local calendar days, includes study-only days and does not fabricate accuracy",()=>{
   expect(w.startDate).toBe(localDateKey(new Date(2026,11,4)));
   const r=buildProgressReport("a",w,[attempt("1",now),attempt("2",now,false)],[goal("2026-12-09",25)],null);
   expect(r).toMatchObject({attempts:2,correct:1,accuracy:50,studyMinutes:25,activeDays:2});
   expect(r.days.find(d=>d.date==="2026-12-09")).toEqual({date:"2026-12-09",attempts:0,correct:0,studyMinutes:25});
   const empty=buildProgressReport("a",w,[],[],null);
   expect(empty.accuracy).toBeNull();
   expect(progressReportCsv(empty,"week")).toContain("Recorded accuracy (%),\n");
 });
 it("rejects cross-account, malformed, duplicated and out-of-window records",()=>{
   for(const rows of [[attempt("1",now,true,"b")],[attempt("1",now),attempt("1",now)],[attempt("1",new Date(2026,11,3))],[{...attempt("1",now),correct:null}]])expect(()=>buildProgressReport("a",w,rows,[],null)).toThrow();
   for(const rows of [[goal("2026-12-09",10,"b")],[goal("2026-12-09",-1)],[goal("2026-12-09",1),goal("2026-12-09",2)],[goal("2026-02-30",1)]])expect(()=>buildProgressReport("a",w,[],rows,null)).toThrow();
   expect(()=>buildProgressReport("a",w,[],[],{user_id:"b",xp:1,level:1,streak:0})).toThrow();
 });
 it("reads all counted rows even when the server caps individual page size",async()=>{
   const rows=[1,2,3,4,5];
   expect(await readCompleteReportRows(async first=>({data:rows.slice(first,first+2),count:5,error:null}))).toEqual(rows);
 });
 it("refuses incomplete, failed or oversized reports",async()=>{
   await expect(readCompleteReportRows(async()=>({data:[],count:1,error:null}))).rejects.toThrow();
   await expect(readCompleteReportRows(async()=>({data:[],count:0,error:"denied"}))).rejects.toThrow();
   await expect(readCompleteReportRows(async()=>({data:[],count:REPORT_ROW_LIMIT+1,error:null}))).rejects.toBeInstanceOf(ReportTooLarge);
   await expect(readCompleteReportRows(async first=>({data:[first],count:first?3:2,error:null}))).rejects.toThrow();
 });
});
