import { it, expect } from "vitest";
import { tutorials } from "@/data/tutorials";
import { inspectQuestion } from "@/lib/qaEngine";
import { scope, inventory, perSubject } from "@/lib/subjectInventory";
import { nextLesson, checkpointOrder } from "@/features/today/plan";
import { workingRequest } from "../../supabase/functions/_shared/workingHint";
import { safeStudyAgendaReturn } from "@/lib/workspaceNavigation";

it("keeps verified coverage scoped and groups technology without counting it twice", () => {
  const rows = inventory(
    ["coding", "cloud-computing", "computer-science"].map((subject) => ({
      subject,
      published: 90000,
      eligible: 60000,
      incomplete: 0,
    })),
  );
  expect(rows.find((r) => r.id === "computer-science")).toMatchObject({
    eligible: 180000,
    remaining: 0,
  });
  expect(rows.reduce((n, r) => n + r.remaining, 0)).toBe(
    (scope.length - 1) * perSubject,
  );
  expect(scope).toEqual(
    expect.arrayContaining([
      "urdu",
      "welsh",
      "arabic",
      "english-language",
      "geography",
      "computer-science",
    ]),
  );
  expect(() =>
    inventory([{ subject: "x", published: 1, eligible: 1, incomplete: 1 }]),
  ).toThrow();
});
it("resumes in-progress lessons ahead of matching weak subjects and respects subject filters", () => {
  const open = {
    tutorial_id: tutorials[0].id,
    completed_at: null,
    last_opened_at: "2026-12-28",
  };
  const weak = [{ subject: "geography", topic: "population" }];
  expect(nextLesson(tutorials, [open], weak, "2026-12-28")?.lesson.id).toBe(
    open.tutorial_id,
  );
  expect(
    nextLesson(
      tutorials,
      [{ ...open, completed_at: "2026-12-28" }],
      weak,
      "2026-12-28",
    )?.lesson.subject,
  ).toBe("geography");
  expect(nextLesson([], [], weak, "2026-12-28")).toBeNull();
  expect(safeStudyAgendaReturn("/today")).toBe("/today");
  expect(safeStudyAgendaReturn("/today?redirect=x")).toBeNull();
});
it("validates all lesson self-checks and retains every format when ordering the activity", () => {
  const checks = tutorials.flatMap(checkpointOrder);
  expect(checks.length).toBeGreaterThan(1200);
  expect(checks.flatMap(inspectQuestion)).toEqual([]);
  expect(new Set(checks.map((q) => q.format ?? "single")).size).toBe(9);
});
it("requires photo consent and matching account and keeps identity out of upstream request", () => {
  const image = {
    owner: "learner-a",
    consent: true,
    prompt: "Check my steps",
    image: "data:image/jpeg;base64,/9j/AA==",
  };
  expect(workingRequest(image, "learner-b")).toBeNull();
  for (const bad of [
    { consent: false },
    { image: "https://example.org" },
    { prompt: "" },
    { image: "x".repeat(1800001) },
  ])
    expect(workingRequest({ ...image, ...bad }, "learner-a")).toBeNull();
  const request = workingRequest(image, "learner-a");
  expect(request?.messages).toHaveLength(2);
  expect(JSON.stringify(request)).not.toContain("learner-a");
});
