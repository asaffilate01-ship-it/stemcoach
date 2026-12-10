import { isCoachSubject } from "@/lib/coachStudyActions";
import { isLaunchCurriculum, launchCurricula } from "@/lib/launchDiscovery";
import { validPracticeTopic } from "@/lib/launchPractice";

/** This is a local, editable draft, not an agent execution or an entitlement.
 * Bind it to the signed-in account and current verified curriculum. */
export interface RevisionCoachHandoff {
  accountId: string;
  subject: string;
  curriculum: string;
  topic: string;
}
export function buildRevisionCoachHandoff(accountId: unknown, subject: unknown, curriculum: unknown, topic: unknown, verifiedCurriculum: unknown) {
  if (typeof accountId !== "string" || !accountId || accountId.length > 128 ||
      !isCoachSubject(subject) || typeof curriculum !== "string" ||
      !isLaunchCurriculum(curriculum) || curriculum !== verifiedCurriculum || !validPracticeTopic(topic)) return null;
  const handoff: RevisionCoachHandoff = { accountId, subject, curriculum, topic };
  return { path: "/ai-tutor?" + new URLSearchParams({ subject }).toString(), state: { revisionHandoff: handoff } };
}

export function readRevisionCoachDraft(value: unknown, accountId: unknown, subject: unknown, curriculum: unknown, language: string): string | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Partial<RevisionCoachHandoff>;
  if (row.accountId !== accountId || row.subject !== subject ||
      !buildRevisionCoachHandoff(row.accountId, row.subject, row.curriculum, row.topic, curriculum)) return null;
  const label = launchCurricula.find(item => item.id === curriculum)?.label;
  if (!label) return null;
  const topic = JSON.stringify(row.topic);
  return language.startsWith("de")
    ? `Hilf mir bei der Wiederholung von ${topic} (${label}). Stelle zuerst eine kurze Verständnisfrage, gib bei Bedarf einen Hinweis und erkläre erst nach meinem Versuch die Lösung.`
    : `Help me revise ${topic} (${label}). Start with one short understanding check, give a hint if needed, and explain the answer after I attempt it.`;
}
