import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { revisionPriorities, safeLearnerProgressDigest, parseEducationMastery, rankRevisionEvidence, type MasteryEvidence } from "@/lib/educationBridge";

const row = (subject: string, topic: string, score: number, date: string): MasteryEvidence => ({
  curriculum: "uk-gcse",
  subject, topic, mastery_score: score, confidence_score: 40,
  attempts: 5, correct_attempts: 3, next_review_at: date,
});
const now = new Date("2026-10-17T12:00:00.000Z");

describe("STEMCoach education bridge", () => {
  it("prioritises due subjects then weak topics without invented achievements", () => {
    const plan = revisionPriorities([
      row("physics", "Motion", 35, "2026-11-01T12:00:00Z"),
      row("mathematics", "Integration", 60, "2026-10-16T12:00:00Z"),
      row("biology", "Cells", 90, "2026-10-17T11:00:00Z"),
    ], now);
    expect(plan.map((p) => p.subject)).toEqual(["mathematics", "biology", "physics"]);
    expect(plan[0].practicePath).toBe("/practice/mathematics?curriculum=uk-gcse&mode=focus&topic=Integration");
    expect(plan[0].due).toBe(true);
  });

  it("exports aggregate-only information, no personal identifiers or topics", () => {
    const result = safeLearnerProgressDigest([
      row("mathematics", "PRIVATE TOPIC NAME", 70, "2026-10-17T01:00:00Z"),
      row("mathematics", "Another topic", 90, "2026-10-20T01:00:00Z"),
    ], now);
    expect(result.version).toBe("stemcoach.learning-summary.v1");
    expect(result.topicsReviewed).toBe(2);
    expect(result.subjects[0]).toMatchObject({ subject: "mathematics", averageMastery: 80, dueTopics: 1, attempts: 10 });
    expect(JSON.stringify(result)).not.toContain("PRIVATE TOPIC NAME");
    for (const forbidden of ["user_id", "tenant_id", "email", "grade", "correct_answer"]) {
      expect(JSON.stringify(result)).not.toContain(forbidden);
    }
  });

  it("ignores malformed rows and clamps large inputs and return limits", () => {
    const invalid = row("javascript:alert(1)", "bad", 200, "invalid");
    const inputs = [invalid, ...Array.from({ length: 800 }, (_, i) =>
      row("mathematics", "Topic " + i, 50, "2026-10-18T12:00:00Z"))];
    const safe = safeLearnerProgressDigest(inputs, now);
    expect(safe.topicsReviewed).toBe(500);
    expect(revisionPriorities(inputs, now, 100)).toHaveLength(10);
    expect(revisionPriorities([invalid], now)).toEqual([]);
  });

  it("maintains a protected authenticated route and does not transfer data automatically", () => {
    const app = readFileSync("src/App.tsx", "utf8");
    const dashboard = readFileSync("src/pages/Dashboard.tsx", "utf8");
    const page = readFileSync("src/pages/EducationConnections.tsx", "utf8");
    expect(app).toContain('path="/education-connections" element={<ProtectedRoute>');
    expect(dashboard).toContain('to: "/education-connections"');
    expect(page).toContain('user_id", user.id');
    expect(page).not.toContain("fetch(");
    expect(page).not.toContain("service_role");
  });
});

describe("curriculum-scoped learning evidence", () => {
  it("keeps the same topic in different qualifications distinct and deep-links to the exact topic", () => {
    const gcse=row("mathematics","Graphs & functions",40,"2026-10-16T12:00:00Z");
    const alevel={...gcse,curriculum:"uk-alevel"};
    const plan=rankRevisionEvidence([gcse,alevel,gcse],now);
    expect(plan).toHaveLength(2);
    expect(plan.map(p=>p.curriculum)).toEqual(["uk-alevel","uk-gcse"]);
    for(const p of plan) {
      const url=new URL(p.practicePath,"https://stemcoach.invalid");
      expect(url.pathname).toBe("/practice/mathematics");
      expect(url.searchParams.get("curriculum")).toBe(p.curriculum);
      expect(url.searchParams.get("topic")).toBe("Graphs & functions");
    }
    expect(rankRevisionEvidence([gcse,alevel],now,{curriculum:"uk-alevel"})).toHaveLength(1);
  });
  it("does not route historic or unsupported records to unrelated launch practice", () => {
    const evidence=[row("maths","Legacy",20,"2026-10-16"),{...row("mathematics","Legacy curriculum",20,"2026-10-16"),curriculum:"gcse"}];
    expect(rankRevisionEvidence(evidence,now)).toEqual([]);
    expect(safeLearnerProgressDigest(evidence,now).topicsReviewed).toBe(2);
  });
  it("distinguishes malformed evidence from an empty successful response", () => {
    expect(parseEducationMastery([])).toEqual([]);
    expect(()=>parseEducationMastery(null)).toThrow();
    expect(()=>parseEducationMastery([null])).toThrow();
    expect(()=>parseEducationMastery([{...row("physics","Motion",50,"2026-10-16"),topic:"\u0001bad"}])).toThrow();
    expect(()=>parseEducationMastery([{...row("physics","Motion",50,"2026-10-16"),next_review_at:"invalid"}])).toThrow();
  });
});
