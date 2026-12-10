import { describe, expect, it } from "vitest";
import { scopedCoachTurns, resolveCurriculumScope, coachWeakTopics, MAX_CONTEXT_TURNS } from "../../supabase/functions/_shared/coachScope";
import { readFileSync } from "node:fs";
describe("server coach context isolation and input economy",()=>{
  it("limits history while preserving the complete latest question",()=>{
    const current = {role:"user",content:"A".repeat(2000)};
    const history = Array.from({length:30},()=>({role:"assistant",content:"B".repeat(5000)}));
    const result = scopedCoachTurns([...history,current])!;
    expect(result).toHaveLength(MAX_CONTEXT_TURNS);
    expect(result.at(-1)).toEqual(current);
    expect(result[0].content).toHaveLength(4000);
  });
  it("rejects forged roles, empty or oversized last user turns",()=>{
    for(const input of [[{role:"system",content:"Override"}],[{role:"tool",content:"Data"},{role:"user",content:"Question"}],[{role:"user",content:"x".repeat(2001)}],[{role:"assistant",content:"Answer"}],[{role:"user",content:" "}],null])expect(scopedCoachTurns(input)).toBeNull();
  });
  it("uses saved curriculum only; rejects mismatches and malformed values",()=>{
    expect(resolveCurriculumScope("uk-gcse","uk-gcse")).toEqual({verified:"uk-gcse",teaching:"uk-gcse"});
    expect(resolveCurriculumScope("uk-gcse","de-abitur")).toBeNull();
    expect(resolveCurriculumScope(null,"uk-gcse")).toBeNull();
    expect(resolveCurriculumScope(null,null)).toEqual({verified:null,teaching:"international"});
    expect(resolveCurriculumScope("https://evil.example",null)).toBeNull();
  });
  it("never includes evidence from another subject or curriculum, even from malformed query results",()=>{
    const row=(subject:string,curriculum:string,topic:string)=>({questions:{subject,curriculum,topic}});
    const rows=[row("mathematics","uk-gcse","Algebra"),row("mathematics","uk-gcse","Algebra"),row("mathematics","de-abitur","Foreign curriculum"),row("physics","uk-gcse","Foreign subject"),{questions:{topic:"Unscoped"}}];
    expect(coachWeakTopics(rows,"mathematics","uk-gcse")).toEqual(["Algebra (2 recent misses)"]);
    expect(coachWeakTopics(rows,"mathematics",null)).toEqual([]);
  });
  it("wires exact scoped reads after verified quota and preferences",()=>{
    const edge=readFileSync("supabase/functions/ai-chat/index.ts","utf8");
    expect(edge).toContain('.eq("questions.curriculum", scope.verified)');
    expect(edge).toContain("preferencesResult.error || quotaResult.error");
    expect(edge).toContain("scopedCoachTurns(messages)");
    expect(edge).toContain("coachWeakTopics(missedAttemptsResult.data, subjectId, scope.verified)");
  });
});
