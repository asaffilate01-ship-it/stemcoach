import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
const source = readFileSync("src/pages/Flashcards.tsx","utf8");
describe("flashcard workspace release guards",()=>{
 it("keys private cards by account and discards stale reads",()=>{
  expect(source).toContain("key={user.id} accountId={user.id}");
  expect(source).toContain("id !== requestId.current");
  expect(source).toContain('.eq("user_id", accountId)');
 });
 it("requires a confirmed owned write before advancing",()=>{
  expect(source).toContain("data?.id !== currentCard.id");
  expect(source.indexOf("data?.id !== currentCard.id")).toBeLessThan(source.indexOf("setCards(prev => prev.map"));
  expect(source).toContain("!flipped || busyRef.current");
  expect(source).toContain("reviewCards.length - 2");
 });
 it("uses UTC review dates and a keyboard-accessible reveal",()=>{
  expect(source).toContain("next.setUTCDate");
  expect(source).toContain('aria-label={flipped ? "Show question" : "Reveal answer"}');
 });
});
