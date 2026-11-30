import { parsePoint, pointMatches } from "./coordinatePractice";
import { polynomialEquivalent, parsePolynomial } from "./polynomialPractice";
import type { FillBlank, TutorialCheckpoint, TutorialQuestionFormat } from "@/data/tutorials";
import { numericalAnswerMatches, parseNumericalLiteral, quantityAnswerMatches, isStudyUnit } from "./numericalPractice";

export interface QuestionResponse {
  choice: string;
  choices: string[];
  freeText: string;
  order: string[];
  /** Do not count the untouched, initially displayed sequence as a submitted answer. */
  orderTouched: boolean;
  matches: Record<string, string>;
}

export const getQuestionFormat = (question: TutorialCheckpoint): TutorialQuestionFormat =>
  question.format || "single";

export function normaliseWrittenAnswer(value: string): string {
  // Arabic optional vowel marks and elongation should not make a correct
  // unvowelled spelling fail. Keep meaningful Arabic letters and Latin accents.
  const withoutOptionalMarks = Array.from(value.normalize("NFKC")).filter((character) => {
    const code = character.codePointAt(0) ?? 0;
    return code !== 0x0640 && code !== 0x0670 && (code < 0x064b || code > 0x065f);
  }).join("");
  return withoutOptionalMarks.trim().replace(/\s+/g, " ").replace(/[.!?]+$/, "").toLocaleLowerCase();
}

/** Each authored step is checked independently; only complete, correct sets pass. */
export function gradeBlank(blank: FillBlank, value: string): boolean {
  if (!value.trim()) return false;
  const rule = blank.grading;
  if (rule?.kind === "numeric") return rule.unit === undefined
    ? numericalAnswerMatches(value, blank.answer, rule.tolerance ?? 0)
    : quantityAnswerMatches(value, blank.answer, rule.unit, rule.tolerance ?? 0);
  if (rule?.kind === "polynomial") return polynomialEquivalent(value, blank.answer);
  if (rule !== undefined) return false;
  return [blank.answer, ...(blank.acceptedAnswers || [])]
    .some(answer => normaliseWrittenAnswer(answer) === normaliseWrittenAnswer(value));
}

export function validBlankGrading(blank: FillBlank): boolean {
  const rule = blank.grading;
  if (rule === undefined) return true;
  if (blank.acceptedAnswers?.length) return false;
  if (rule.kind === "polynomial") return parsePolynomial(blank.answer) !== null;
  return rule.kind === "numeric" && parseNumericalLiteral(blank.answer) !== null &&
    Number.isFinite(rule.tolerance ?? 0) && (rule.tolerance ?? 0) >= 0 &&
    (rule.unit === undefined || isStudyUnit(rule.unit));
}

export function blankDisplayAnswer(blank: FillBlank): string {
  return blank.grading?.kind === "numeric" && blank.grading.unit
    ? blank.answer + " " + blank.grading.unit : blank.answer;
}

export function hasResponse(question: TutorialCheckpoint, response: QuestionResponse): boolean {
  switch (getQuestionFormat(question)) {
    case "multiple":
      return response.choices.length > 0;
    case "numeric":
    case "short-text":
      return Boolean(response.freeText.trim());
    case "ordering":
      return response.orderTouched && response.order.length === question.options.length &&
        response.order.every((value) => question.options.includes(value)) &&
        new Set(response.order).size === response.order.length;
    case "matching":
      return Boolean(question.pairs?.length) && question.pairs.every((pair) => Boolean(response.matches[pair.left]));
    case "fill-blanks":
      return Boolean(question.blanks?.length) && question.blanks.every((blank) => Boolean(response.matches[blank.id]?.trim()));
    case "diagram-label":
      return Boolean(question.diagram?.markers.length) && question.diagram.markers.every((marker) => Boolean(response.matches[marker.id]));
    default:
      return Boolean(response.choice);
  }
}

export function isCorrectResponse(question: TutorialCheckpoint, response: QuestionResponse): boolean {
  if (!hasResponse(question, response)) return false;
  switch (getQuestionFormat(question)) {
    case "multiple": {
      const expected = question.answers || [];
      return response.choices.length === expected.length
        && new Set(response.choices).size === expected.length
        && expected.every((option) => response.choices.includes(option));
    }
    case "numeric":
      return question.unit === undefined
        ? numericalAnswerMatches(response.freeText, question.answer, question.tolerance ?? 0)
        : quantityAnswerMatches(response.freeText, question.answer, question.unit, question.tolerance ?? 0);
    case "short-text":
      if (question.coordinateGrid) return pointMatches(response.freeText, question.answer, question.coordinateGrid);
      if (question.polynomial) return polynomialEquivalent(response.freeText, question.answer);
      return [question.answer, ...(question.acceptedAnswers || [])]
        .map(normaliseWrittenAnswer)
        .includes(normaliseWrittenAnswer(response.freeText));
    case "ordering":
      return response.order.join("\u0001") === (question.answers || []).join("\u0001");
    case "matching":
      return Boolean(question.pairs?.every((pair) => response.matches[pair.left] === pair.right));
    case "fill-blanks":
      return Boolean(question.blanks?.every(blank => validBlankGrading(blank) && gradeBlank(blank, response.matches[blank.id] || "")));
    case "diagram-label":
      return Boolean(question.diagram?.markers.every((marker) => response.matches[marker.id] === marker.answer));
    default:
      return response.choice === question.answer;
  }
}

export function displayAnswer(question: TutorialCheckpoint): string {
  switch (getQuestionFormat(question)) {
    case "numeric":
      return question.unit === undefined ? question.answer : question.answer + " " + question.unit;
    case "multiple":
      return (question.answers || []).join("; ");
    case "ordering":
      return (question.answers || []).join(" → ");
    case "matching":
      return (question.pairs || []).map((pair) => pair.left + " → " + pair.right).join("; ");
    case "fill-blanks":
      return (question.blanks || []).map((blank) => blank.prompt + ": " + blankDisplayAnswer(blank)).join("; ");
    case "diagram-label":
      return (question.diagram?.markers || []).map((marker) => marker.id + ": " + marker.answer).join("; ");
    default:
      return question.answer;
  }
}

export function inspectQuestion(question: TutorialCheckpoint): string[] {
  const issues: string[] = [];
  const format = getQuestionFormat(question);
  if (question.question.trim().length < 12) issues.push("question too short");
  if (question.explanation.trim().length < 18) issues.push("explanation too short");
  if (format === "single" || format === "true-false") {
    if (question.options.length < 2 || new Set(question.options).size !== question.options.length) issues.push("invalid options");
    if (!question.options.includes(question.answer)) issues.push("answer not in options");
  }
  if (format === "true-false" &&
      (!question.options.includes("True") || !question.options.includes("False") || question.options.length !== 2))
    issues.push("true-false options invalid");
  if (format === "multiple") {
    const answers = question.answers || [];
    if (question.options.length < 3 || answers.length < 2 || answers.length >= question.options.length ||
        new Set(question.options).size !== question.options.length ||
        new Set(answers).size !== answers.length || answers.some((answer) => !question.options.includes(answer)))
      issues.push("multiple-answer key invalid");
  }
  if (format === "numeric" && (!parseNumericalLiteral(question.answer) || !Number.isFinite(question.tolerance ?? 0) || (question.tolerance ?? 0) < 0))
    issues.push("numeric answer invalid");
  if (question.unit !== undefined && (format !== "numeric" || !isStudyUnit(question.unit))) issues.push("invalid unit");
  if (question.coordinateGrid && (format !== "short-text" || question.polynomial || !parsePoint(question.answer, question.coordinateGrid))) issues.push("invalid coordinate key");
  if (question.polynomial && (format !== "short-text" || !parsePolynomial(question.answer))) issues.push("invalid polynomial key");
  if (format === "short-text" && !question.polynomial && question.answer.trim().length < 2) issues.push("short answer empty");
  if (format === "ordering") {
    const answer = question.answers || [];
    if (answer.length < 3 || answer.length !== question.options.length ||
      new Set(answer).size !== answer.length || answer.some((value) => !question.options.includes(value)) ||
      question.options.every((option, index) => option === answer[index])) issues.push("ordering key invalid");
  }
  if (format === "matching") {
    const pairs = question.pairs || [];
    if (pairs.length < 2 || question.options.length < pairs.length ||
      new Set(pairs.map((pair) => pair.left)).size !== pairs.length ||
      new Set(pairs.map((pair) => pair.right)).size !== pairs.length ||
      pairs.some((pair) => !question.options.includes(pair.right))) issues.push("matching key invalid");
  }
  if (format === "fill-blanks") {
    const blanks = question.blanks || [];
    if (blanks.length < 2 || blanks.length > 5 || question.options.length !== 0 ||
      new Set(blanks.map((blank) => blank.id)).size !== blanks.length ||
      blanks.some((blank) => !/^[a-z0-9-]{1,24}$/.test(blank.id) ||
        blank.prompt.trim().length < 5 || !blank.answer.trim() || !validBlankGrading(blank)))
      issues.push("fill-in answer key invalid");
  }
  if (format === "diagram-label") {
    const markers = question.diagram?.markers || [];
    if (!question.diagram || !["right-triangle", "cell", "water-cycle", "circuit"].includes(question.diagram.kind) ||
      markers.length < 2 || markers.length > 5 ||
      new Set(markers.map((marker) => marker.id)).size !== markers.length ||
      question.options.length < markers.length ||
      new Set(question.options).size !== question.options.length ||
      markers.some((marker) => !/^[A-E]$/.test(marker.id) ||
        !Number.isFinite(marker.x) || !Number.isFinite(marker.y) ||
        marker.x < 10 || marker.x > 390 || marker.y < 10 || marker.y > 210 ||
        !question.options.includes(marker.answer)))
      issues.push("diagram label key invalid");
  }
  return issues;
}

export function emptyResponse(question: TutorialCheckpoint): QuestionResponse {
  return { choice: "", choices: [], freeText: "", order: [...question.options], orderTouched: false, matches: {} };
}
