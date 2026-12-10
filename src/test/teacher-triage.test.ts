import { describe, expect, it } from "vitest";
import { buildTeacherTriage, type TriageResult } from "@/lib/teacherTriage";
const now=Date.parse("2026-12-06T12:00:00Z");
const classes=[{id:"c1",teacher_id:"teacher",name:"Physics"},{id:"c2",teacher_id:"other",name:"Private"}];
const assignments=[{id:"a1",class_id:"c1",teacher_id:"teacher",title:"Forces",due_date:"2026-12-05T12:00:00Z"},{id:"a2",class_id:"c1",teacher_id:"teacher",title:"Motion",due_date:null},{id:"a3",class_id:"c2",teacher_id:"other",title:"Private",due_date:null},{id:"a4",class_id:"c1",teacher_id:"teacher",title:"No evidence",due_date:"2026-12-01T12:00:00Z"}];
const row=(patch:Partial<TriageResult>={}):TriageResult=>({assignment_id:"a1",class_id:"c1",student_id:"s1",completed_at:null,score:0,total:10,answered_count:4,...patch});
describe("teacher follow-up triage",()=>{
 it("prioritises past-deadline incomplete results and separately flags valid low scores",()=>{
   const items=buildTeacherTriage("teacher",classes,assignments,[row(),row({assignment_id:"a2",completed_at:"2026-12-05T10:00:00Z",score:3,answered_count:10})],now);
   expect(items.map(x=>[x.assignmentId,x.reason])).toEqual([["a1","overdue"],["a2","review"]]);
   expect(items[1]).toMatchObject({lowScores:1,scored:1,incomplete:0});
   expect(items[0]).not.toHaveProperty("student_id");
 });
 it("does not infer noncompletion from absent rows or accept foreign-class results",()=>{
   expect(buildTeacherTriage("teacher",classes,assignments,[row({assignment_id:"a3",class_id:"c2"}),row({class_id:"c2"})],now)).toEqual([]);
   expect(buildTeacherTriage("teacher",classes,assignments,[row()],now,"c2")).toEqual([]);
 });
 it("does not turn duplicate or malformed results into low marks",()=>{
   const items=buildTeacherTriage("teacher",classes,assignments,[row(),row({completed_at:"2026-12-05T10:00:00Z",score:0}),row({student_id:"s2",completed_at:"invalid",score:0}),row({student_id:"s3",total:0})],now);
   expect(items[0]).toMatchObject({reason:"check",returned:3,unverified:3,scored:0,lowScores:0,incomplete:0});
 });
 it("recognises an actual zero score and uses a strict deadline boundary",()=>{
   const atDeadline=Date.parse(assignments[0].due_date!);
   expect(buildTeacherTriage("teacher",classes,assignments,[row()],atDeadline)).toEqual([]);
   const items=buildTeacherTriage("teacher",classes,assignments,[row({completed_at:"2026-12-05T10:00:00Z",score:0,answered_count:10})],now);
   expect(items[0]).toMatchObject({reason:"review",lowScores:1,scored:1});
 });
});
