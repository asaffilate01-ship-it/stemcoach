// Private formative pack. Each distinct prompt occurs once regardless of presentation.
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const questions = [],
  seen = new Set();
function add(
  subject,
  topic,
  question,
  answer,
  explanation,
  format,
  options = [],
) {
  const key = question.normalize("NFKC").trim().toLowerCase();
  assert(!seen.has(key) && answer !== "" && explanation.length > 10);
  seen.add(key);
  if (options.length)
    assert(
      options.includes(answer) && new Set(options).size === options.length,
    );
  questions.push({
    subject,
    topic,
    question,
    answer: String(answer),
    explanation,
    format,
    options,
    status: "draft",
    countsTowardApprovedTarget: false,
  });
}
for (let scale = 1; scale <= 40; scale++)
  for (let cm = 1; cm <= 25; cm++) {
    const metres = scale * 100 * cm;
    assert.equal((metres * 100) / cm, scale * 10000);
    add(
      "geography",
      "Map scale",
      "On a 1:" +
        scale * 10000 +
        " map, a straight path measures " +
        cm +
        " cm. Find its ground length in metres.",
      metres,
      "Multiply the map length by " +
        scale * 10000 +
        " and divide by 100 to convert centimetres to metres.",
      "numeric",
    );
    const area = scale * 12,
      people = area * cm * 10;
    assert.equal(people / (cm * 10), area);
    add(
      "geography",
      "Settlement",
      "A district of " +
        area +
        " km² has " +
        people +
        " residents. What is its mean density in people per km²?",
      10 * cm,
      "Divide the number of residents by the area in square kilometres.",
      "numeric",
    );
    const seconds = cm * 4;
    assert.equal((scale * seconds * 8) / (8 * scale), seconds);
    add(
      "computer-science",
      "Technology · networks",
      "An ideal link runs at " +
        8 * scale +
        " Mbit/s. How many seconds does a " +
        scale * seconds +
        " MB file take at full speed? Use decimal units and ignore overheads.",
      seconds,
      "Convert megabytes to megabits by multiplying by eight, then divide by the link speed.",
      "numeric",
    );
  }
const vocabulary = {
  french: [
    "lundi",
    "mardi",
    "mercredi",
    "jeudi",
    "vendredi",
    "samedi",
    "dimanche",
  ],
  german: [
    "Montag",
    "Dienstag",
    "Mittwoch",
    "Donnerstag",
    "Freitag",
    "Samstag",
    "Sonntag",
  ],
  spanish: [
    "lunes",
    "martes",
    "miércoles",
    "jueves",
    "viernes",
    "sábado",
    "domingo",
  ],
  italian: [
    "lunedì",
    "martedì",
    "mercoledì",
    "giovedì",
    "venerdì",
    "sabato",
    "domenica",
  ],
  welsh: [
    "dydd Llun",
    "dydd Mawrth",
    "dydd Mercher",
    "dydd Iau",
    "dydd Gwener",
    "dydd Sadwrn",
    "dydd Sul",
  ],
  urdu: ["پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ", "اتوار"],
  arabic: [
    "الاثنين",
    "الثلاثاء",
    "الأربعاء",
    "الخميس",
    "الجمعة",
    "السبت",
    "الأحد",
  ],
  turkish: [
    "pazartesi",
    "salı",
    "çarşamba",
    "perşembe",
    "cuma",
    "cumartesi",
    "pazar",
  ],
};
const days = "Monday Tuesday Wednesday Thursday Friday Saturday Sunday".split(
  " ",
);
for (const [lang, words] of Object.entries(vocabulary)) {
  assert.equal(new Set(words).size, 7);
  days.forEach((day, i) => {
    const title = lang[0].toUpperCase() + lang.slice(1);
    const opts = [0, 1, 2, 3].map((j) => words[(i + (i % 4) + 7 - j) % 7]);
    add(
      lang,
      "Days of the week",
      "Which " + title + " expression means " + day + "?",
      words[i],
      day + " corresponds to " + words[i] + " in " + title + ".",
      "single",
      opts,
    );
    add(
      lang,
      "Calendar comprehension",
      "Write the English day immediately after " +
        words[i] +
        " (" +
        title +
        ").",
      days[(i + 1) % 7],
      "First translate " +
        words[i] +
        " as " +
        day +
        ", then move one day forwards.",
      "short-text",
    );
  });
}
await mkdir("content/generated", { recursive: true, mode: 0o700 });
await writeFile(
  "content/generated/fieldwork.json",
  JSON.stringify({ status: "draft", count: questions.length, questions }),
  { flag: "wx", mode: 0o600 },
);
console.log(questions.length);
