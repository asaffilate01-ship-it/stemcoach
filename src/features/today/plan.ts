import type { Tutorial } from "@/data/tutorials";

type Priority = { subject: string; topic: string };
export type Marker = {
  tutorial_id: string;
  completed_at: string | null;
  last_opened_at: string;
};
export function nextLesson(
  pool: Tutorial[],
  history: Marker[],
  priorities: Priority[],
  day: string,
) {
  if (!pool.length) return null;
  const done = new Set(
    history.filter((row) => row.completed_at).map((row) => row.tutorial_id),
  );
  const open = history.find(
    (row) =>
      !row.completed_at && pool.some((item) => item.id === row.tutorial_id),
  );
  if (open)
    return {
      lesson: pool.find((item) => item.id === open.tutorial_id)!,
      reason: "resume" as const,
    };
  const unseen = pool.filter((item) => !done.has(item.id));
  const options = unseen.length ? unseen : pool;
  const rotation = Number(day.replaceAll("-", "")) || 0;
  for (const priority of priorities) {
    const same = options.filter((item) => item.subject === priority.subject);
    if (!same.length) continue;
    const words = priority.topic.toLowerCase().match(/[a-z]{4,}/g) ?? [];
    const closest = same.find((item) =>
      words.some((word) => item.title.toLowerCase().includes(word)),
    );
    return {
      lesson: closest ?? same[rotation % same.length],
      reason: "revision" as const,
    };
  }
  return {
    lesson: options[rotation % options.length],
    reason: unseen.length ? ("daily" as const) : ("recall" as const),
  };
}
export function checkpointOrder(lesson: Tutorial) {
  const questions = [lesson.checkpoint, ...(lesson.practice ?? [])];
  const extra = questions
    .slice(1)
    .find((q) => q.format !== questions[0].format);
  return extra
    ? [questions[0], extra, ...questions.slice(1).filter((q) => q !== extra)]
    : questions;
}
