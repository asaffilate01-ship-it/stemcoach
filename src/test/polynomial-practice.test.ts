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
