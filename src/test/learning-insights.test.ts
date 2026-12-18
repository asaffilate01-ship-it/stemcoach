import {describe,it,expect} from "vitest";
import {validateInsightAttempts,buildLearningInsights,insightWindow} from "@/lib/learningInsights";
const now=new Date(2026,11,11,12),date=now.toISOString();
const attempt=(id:string,question_id:string,correct:boolean,time_taken_seconds:number|null=null)=>({id,question_id,correct,time_taken_seconds,user_id:"a",created_at:date});
describe("recent learning insights",()=>{
 it("separates identical topics by curriculum and excludes missing timing from averages",()=>{
   const attempts=validateInsightAttempts([attempt("1","q1",true,20),attempt("2","q1",false),attempt("3","q2",false,40),attempt("4","missing",true)],"a",now,4);
   const report=buildLearningInsights(attempts,[{id:"q1",curriculum:"uk-gcse",subject:"mathematics",topic:"Algebra"},{id:"q2",curriculum:"uk-alevel",subject:"mathematics",topic:"Algebra"}],4,now);
   expect(report).toMatchObject({sample:4,total:4,correct:2,accuracy:50,missing:1});
   expect(report.topics).toHaveLength(2);
   expect(report.topics.find(r=>r.curriculum==="uk-gcse")).toMatchObject({attempts:2,accuracy:50,averageSeconds:20});
   expect(report.weeks.slice(0,3).every(w=>w.accuracy===null)).toBe(true);
   expect(report.weeks[3]).toMatchObject({attempts:4,accuracy:50});
   expect(insightWindow(now).startDate).toBe("2026-11-14");
 });
 it("rejects cross-account, missing, duplicate, incomplete and out-of-window rows",()=>{
   const row=attempt("1","q1",true);
   for(const rows of [[{...row,user_id:"b"}],[{...row,created_at:"2026-01-01"}],[{...row,time_taken_seconds:-1}],[row,row]])expect(()=>validateInsightAttempts(rows,"a",now,rows.length)).toThrow();
   expect(()=>validateInsightAttempts([row],"a",now,2)).toThrow();
   expect(()=>validateInsightAttempts(null,"a",now,0)).toThrow();
 });
 it("does not attach ambiguous or foreign question metadata",()=>{
   const rows=validateInsightAttempts([attempt("1","q1",true)],"a",now,1);
   const q={id:"q1",curriculum:"uk-gcse",subject:"mathematics",topic:"Algebra"};
   expect(buildLearningInsights(rows,[q,{...q,curriculum:"uk-alevel"},{...q,id:"other"}],1,now)).toMatchObject({missing:1,topics:[],accuracy:100});
   expect(buildLearningInsights([],[],0,now).accuracy).toBeNull();
 });
});
