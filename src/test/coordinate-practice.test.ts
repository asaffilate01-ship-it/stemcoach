import { describe,it,expect } from "vitest";
import {parsePoint,pointMatches,validGrid} from "@/lib/coordinatePractice";
describe("bounded coordinate answers",()=>{
 const grid={min:-5,max:5};
 it("accepts exact ordered integer pairs",()=>{
  expect(parsePoint(" -2, 3 ",grid)).toEqual([-2,3]);
  expect(pointMatches("0,-0","0,0",grid)).toBe(true);
  expect(pointMatches("3,-2","-2,3",grid)).toBe(false);
 });
 it("rejects malformed and out-of-grid coordinates",()=>{
  for(const value of ["","1","1,2,3","1.2,3","6,0","1e0,2","NaN,0"])expect(parsePoint(value,grid)).toBeNull();
  expect(validGrid({min:-100,max:5})).toBe(false);
  expect(pointMatches("6,0","6,0",grid)).toBe(false);
 });
});

import { emptyResponse, isCorrectResponse, inspectQuestion } from "@/lib/qaEngine";
import type { TutorialCheckpoint } from "@/data/tutorials";
it("grades opt-in coordinate questions with no change to ordinary short answers",()=>{
 const q: TutorialCheckpoint = {question:"Plot the point with x = 2 and y = -3.",options:[],answer:"2,-3",explanation:"Move two units right and three units down.",format:"short-text",coordinateGrid:{min:-5,max:5}};
 expect(inspectQuestion(q)).toEqual([]);
 expect(isCorrectResponse(q,{...emptyResponse(q),freeText:"2, -3"})).toBe(true);
 expect(isCorrectResponse(q,{...emptyResponse(q),freeText:"-3,2"})).toBe(false);
 expect(inspectQuestion({...q,answer:"6,0"})).toContain("invalid coordinate key");
 expect(inspectQuestion({...q,polynomial:true})).toContain("invalid coordinate key");
});
