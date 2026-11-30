import { describe, expect, it } from "vitest";
import type { TutorialCheckpoint } from "@/data/tutorials";
import { emptyResponse, isCorrectResponse, hasResponse, inspectQuestion, displayAnswer, gradeBlank } from "@/lib/qaEngine";
const q: TutorialCheckpoint = {
 question:"Calculate the distance and expand the expression.",format:"fill-blanks",options:[],answer:"1 m; x^2+2*x+1",explanation:"Convert the distance and multiply the two brackets.",
 blanks:[
  {id:"distance",prompt:"Distance in metres",answer:"1",grading:{kind:"numeric",unit:"m"}},
  {id:"expansion",prompt:"Expanded polynomial",answer:"x^2+2*x+1",grading:{kind:"polynomial"}},
  {id:"term",prompt:"Name the operation",answer:"multiplication",acceptedAnswers:["multiply"]}
 ]
};
describe("mixed multi-step formative assessments",()=>{
 it("checks exact values and equivalent expressions independently",()=>{
  expect(inspectQuestion(q)).toEqual([]);
  const response={...emptyResponse(q),matches:{distance:"100 cm",expansion:"(x+1)^2",term:"Multiply"}};
  expect(hasResponse(q,response)).toBe(true);
  expect(isCorrectResponse(q,response)).toBe(true);
  expect(isCorrectResponse(q,{...response,matches:{...response.matches,distance:"1 kg"}})).toBe(false);
  expect(isCorrectResponse(q,{...response,matches:{...response.matches,expansion:""}})).toBe(false);
  expect(displayAnswer(q)).toContain("Distance in metres: 1 m");
 });
 it("rejects invalid authoring and preserves ordinary blanks",()=>{
  const blanks=q.blanks!;
  expect(gradeBlank(blanks[2],"MULTIPLY")).toBe(true);
  expect(inspectQuestion({...q,blanks:[{...blanks[0],grading:{kind:"numeric",tolerance:-1}},blanks[1]]})).toContain("fill-in answer key invalid");
  expect(inspectQuestion({...q,blanks:[{...blanks[0],acceptedAnswers:["anything"]},blanks[1]]})).toContain("fill-in answer key invalid");
 });
});
