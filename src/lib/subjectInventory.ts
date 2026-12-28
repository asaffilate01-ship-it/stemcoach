import { subjects } from "@/data/questions";
export const perSubject = 150_000;
export const tracks = {
  "computer-science": [
    "computer-science",
    "coding",
    "programming",
    "artificial-intelligence",
    "cloud-computing",
    "cyber-security",
    "networking",
    "technology",
  ],
  german: ["german", "german-visa-preparation"],
};
export const scope = [
  ...new Set([
    ...subjects.map((s) => s.id),
    "english-language",
    "urdu",
    "welsh",
    "turkish",
    "accounting",
    "commerce",
    "general-science",
  ]),
];
export type InventoryRow = {
  subject: string;
  published: number;
  eligible: number;
  incomplete: number;
};
export function inventory(rows: InventoryRow[]) {
  const seen = new Set<string>();
  for (const r of rows) {
    if (
      typeof r.subject !== "string" ||
      seen.has(r.subject) ||
      ![r.published, r.eligible, r.incomplete].every(
        (n) => Number.isSafeInteger(n) && n >= 0,
      ) ||
      r.eligible + r.incomplete > r.published
    )
      throw Error("Inventory mismatch");
    seen.add(r.subject);
  }
  return scope.map((id) => {
    const keys = tracks[id as keyof typeof tracks] ?? [id];
    const records = rows.filter((r) => keys.includes(r.subject));
    const sum = (field: keyof Omit<InventoryRow, "subject">) =>
      records.reduce((s, r) => s + r[field], 0);
    const eligible = sum("eligible");
    return {
      id,
      label:
        id === "computer-science"
          ? "Computer Science & Technology"
          : (subjects.find((s) => s.id === id)?.name ??
            id.replaceAll("-", " ")),
      published: sum("published"),
      eligible,
      incomplete: sum("incomplete"),
      remaining: Math.max(0, perSubject - eligible),
    };
  });
}
