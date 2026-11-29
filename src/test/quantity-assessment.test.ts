import { describe, expect, it } from "vitest";
import { quantityAnswerMatches, numericalAnswerMatches, isStudyUnit } from "@/lib/numericalPractice";
describe("explicit unit-aware formative assessment", () => {
  it("converts compatible quantities exactly", () => {
    expect(quantityAnswerMatches("100 cm", "1", "m")).toBe(true);
    expect(quantityAnswerMatches("36 km/h", "10", "m/s")).toBe(true);
    expect(quantityAnswerMatches("1/2 kg", "500", "g")).toBe(true);
    expect(quantityAnswerMatches("1e3 mL", "1", "L")).toBe(true);
    expect(quantityAnswerMatches("99 cm", "1", "m", 0.01)).toBe(true);
    expect(quantityAnswerMatches("99 cm", "1", "m")).toBe(false);
  });
  it("rejects incompatible, missing, malformed and inherited units", () => {
    for (const answer of ["1", "1 kg", "1 M", "1 m junk", "1/0 m", "NaN m", "1 constructor", "1e999 m"])
      expect(quantityAnswerMatches(answer, "1", "m")).toBe(false);
    expect(isStudyUnit("constructor")).toBe(false);
    expect(quantityAnswerMatches("1 m", "1", "m", -1)).toBe(false);
    expect(numericalAnswerMatches("1 m", "1")).toBe(false);
  });
});

import { emptyResponse, isCorrectResponse, displayAnswer, inspectQuestion } from "@/lib/qaEngine";
import type { TutorialCheckpoint } from "@/data/tutorials";
it("grades an opted-in question without changing legacy numeric grading", () => {
  const q: TutorialCheckpoint = {question: "What is the length in metres?", options: [], answer: "1", explanation: "One metre equals one hundred centimetres.", format: "numeric", unit: "m"};
  expect(inspectQuestion(q)).toEqual([]);
  expect(displayAnswer(q)).toBe("1 m");
  expect(isCorrectResponse(q, {...emptyResponse(q), freeText: "100 cm"})).toBe(true);
  expect(isCorrectResponse(q, {...emptyResponse(q), freeText: "1"})).toBe(false);
  const legacy = {...q, unit: undefined};
  expect(isCorrectResponse(legacy, {...emptyResponse(legacy), freeText: "1"})).toBe(true);
});
