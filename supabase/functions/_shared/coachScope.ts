import type { CoachTurn } from "./coachProviders.ts";

export const MAX_CONTEXT_TURNS = 10;
export const MAX_CURRENT_QUESTION_CHARS = 2000;
const MAX_HISTORY_CHARS = 4000;

/** Never reinterpret tool/system messages as learner requests. The latest
 * question must be complete and within the actual browser input limit. */
export function scopedCoachTurns(value: unknown): CoachTurn[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const tail = value.slice(-MAX_CONTEXT_TURNS);
  const result: CoachTurn[] = [];
  for (const [index, raw] of tail.entries()) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw) ||
        (raw.role !== "user" && raw.role !== "assistant") || typeof raw.content !== "string") return null;
    const text = raw.content.trim();
    const current = index === tail.length - 1;
    if (current && (raw.role !== "user" || !text || raw.content.length > MAX_CURRENT_QUESTION_CHARS)) return null;
    if (text) result.push({role:raw.role,content:current?text:text.slice(0,MAX_HISTORY_CHARS)});
  }
  return result.length ? result : null;
}

export type CurriculumScope = { verified: string | null; teaching: string };
const validId = (value: unknown): value is string => typeof value === "string" && /^[a-z0-9-]{2,80}$/.test(value);
/** Browser hints never select a different student's saved evidence scope. */
export function resolveCurriculumScope(stored: unknown, requested: unknown): CurriculumScope | null {
  if (stored != null && stored !== "" && !validId(stored)) return null;
  const verified = validId(stored) ? stored : null;
  if (requested != null && requested !== verified) return null;
  return {verified,teaching:verified ?? "international"};
}

export function coachWeakTopics(rows: unknown, subject: string, curriculum: string | null): string[] {
  if (!curriculum || !Array.isArray(rows)) return [];
  const counts = new Map<string,number>();
  const safeText = (value:unknown) => typeof value === "string" ? value.replace(/\s+/g," ").trim().slice(0,100) : "";
  for (const row of rows.slice(0,40)) {
    const question = Array.isArray(row?.questions) ? row.questions[0] : row?.questions;
    if (!question || question.subject !== subject || question.curriculum !== curriculum) continue;
    const topic = safeText(question.topic), subtopic = safeText(question.subtopic);
    if (!topic) continue;
    const label = subtopic && subtopic !== topic ? topic + " — " + subtopic : topic;
    counts.set(label,(counts.get(label) || 0) + 1);
  }
  return [...counts].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([topic,count])=>topic+" ("+count+" recent miss"+(count===1?"":"es")+")");
}
