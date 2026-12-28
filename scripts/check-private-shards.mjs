// Run on offline, generated data only. No questions or answers in the report.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const dir = process.argv[2];
const manifest = JSON.parse(await readFile(join(dir, "manifest.json"), "utf8"));
assert.equal(manifest.status, "draft");
const hashes = new Set(),
  counts = new Map(),
  families = new Map();
let independent = 0;
for (const [n, part] of manifest.shards.entries()) {
  assert.equal(part.name, "part-" + String(n + 1).padStart(6, "0") + ".json");
  const file = await readFile(join(dir, part.name));
  assert.equal(createHash("sha256").update(file).digest("hex"), part.sha256);
  const pack = JSON.parse(file);
  assert.equal(pack.status, "draft");
  assert.equal(pack.count, part.count);
  assert.equal(pack.items.length, part.count);
  for (const q of pack.items) {
    const canonical = q.text
      .normalize("NFKC")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
    const digest = createHash("sha256").update(canonical).digest("hex");
    assert.equal(q.fingerprint, digest);
    assert(!hashes.has(digest));
    hashes.add(digest);
    assert(
      q.status === "draft" &&
        q.countsTowardApprovedTarget === false &&
        q.explanation.trim() &&
        canonical,
    );
    assert.equal(q.options.length, 4);
    assert.equal(
      new Set(q.options.map((v) => v.normalize("NFKC").trim().toLowerCase()))
        .size,
      4,
    );
    assert(
      q.options.includes(q.correctAnswer) && q.options.every((v) => v.trim()),
    );
    counts.set(q.track, 1 + (counts.get(q.track) || 0));
    families.set(q.family, 1 + (families.get(q.family) || 0));
    const numbers = q.text.match(/\d+/g)?.map(Number) ?? [];
    const [a, b, c] = numbers,
      answer = Number(q.correctAnswer);
    switch (q.family) {
      case "linear-equation":
        assert.equal(a * answer + b, c);
        break;
      case "integer-division":
        assert(answer * b <= a && (answer + 1) * b > a);
        break;
      case "integer-remainder":
        assert(answer >= 0 && answer < b && Number.isInteger((a - answer) / b));
        break;
      case "force":
        assert.equal(answer / a, b);
        break;
      case "gross-profit":
        assert.equal(answer + b, a);
        break;
      case "mass-number":
        assert.equal(answer - b, a);
        break;
      case "rectangle-area":
        assert.equal(answer / a, b);
        break;
      case "average-power":
        assert.equal(answer * b, a);
        break;
      case "population-density":
        assert.equal(answer * b, a);
        break;
      default:
        continue;
    }
    independent++;
  }
}
assert.equal(manifest.count, hashes.size);
console.log(
  JSON.stringify(
    {
      draftVariants: hashes.size,
      shards: manifest.shards.length,
      families: families.size,
      additionalNumericalChecks: independent,
      approved: 0,
      published: 0,
      byTrack: Object.fromEntries(counts),
    },
    null,
    2,
  ),
);
