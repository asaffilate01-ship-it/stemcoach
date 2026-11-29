import { describe,it,expect } from "vitest";
import { polynomialEquivalent,parsePolynomial } from "@/lib/polynomialPractice";
describe("exact polynomial equivalence",()=>{
  it("compares coefficients rather than sampled values",()=>{
    expect(polynomialEquivalent("(x+2)*(x-2)","x^2-4")).toBe(true);
    expect(polynomialEquivalent("(x+1)^2","x^2+2*x+1")).toBe(true);
    expect(polynomialEquivalent("-x^2","-(x*x)")).toBe(true);
    expect(polynomialEquivalent("x-x","0")).toBe(true);
    expect(polynomialEquivalent("x^2","x")).toBe(false);
    expect(polynomialEquivalent("x^2+1","x^2-1")).toBe(false);
  });
  it("rejects unsupported and excessive input",()=>{
    for(const s of ["","x/2","x^9","x^-1","x^2^3","2x","x=1","alert(1)","x x","(x+1","1".repeat(161)]) expect(parsePolynomial(s)).toBeNull();
    expect(polynomialEquivalent("bad","bad")).toBe(false);
    expect(parsePolynomial("(x^8)*x")).toBeNull();
  });
});

import { emptyResponse, isCorrectResponse, inspectQuestion } from "@/lib/qaEngine";
import type { TutorialCheckpoint } from "@/data/tutorials";
it("opts in explicitly without changing ordinary written answers",()=>{
  const q: TutorialCheckpoint = {question:"Expand the polynomial (x+1) squared.",options:[],answer:"x^2+2*x+1",explanation:"Multiply the two brackets and combine like terms.",format:"short-text",polynomial:true};
  expect(inspectQuestion(q)).toEqual([]);
  expect(isCorrectResponse(q,{...emptyResponse(q),freeText:"(x+1)^2"})).toBe(true);
  expect(isCorrectResponse(q,{...emptyResponse(q),freeText:"x^2+1"})).toBe(false);
  const ordinary={...q,polynomial:false};
  expect(isCorrectResponse(ordinary,{...emptyResponse(ordinary),freeText:"(x+1)^2"})).toBe(false);
});
