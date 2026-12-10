import { describe, expect, it } from "vitest";
import { buildRevisionCoachHandoff, readRevisionCoachDraft } from "@/lib/revisionCoachHandoff";
import { buildCoachStudyActions } from "@/lib/coachStudyActions";
import { canUseStudyAgenda, safeStudyAgendaReturn } from "@/lib/workspaceNavigation";
import { readFileSync } from "node:fs";

describe("independent study agenda and local coach drafts",()=>{
 const valid = () => buildRevisionCoachHandoff("learner-a","mathematics","uk-gcse","Graphs & functions","uk-gcse")!;
 it("creates a local, account-bound, subject-only navigation path and an editable question",()=>{
   const handoff=valid();
   expect(handoff.path).toBe("/ai-tutor?subject=mathematics");
   expect(handoff.path).not.toContain("learner-a");
   expect(handoff.path).not.toContain("Graphs");
   const draft=readRevisionCoachDraft(handoff.state.revisionHandoff,"learner-a","mathematics","uk-gcse","en");
   expect(draft).toContain("Graphs & functions");
   expect(draft).not.toContain("learner-a");
   expect(draft).toContain("after I attempt it");
   expect(readRevisionCoachDraft(handoff.state.revisionHandoff,"learner-a","mathematics","uk-gcse","de")).toContain("Verständnisfrage");
 });
 it("rejects missing identity, unsupported subjects, unverified curricula and invalid topics",()=>{
   expect(buildRevisionCoachHandoff(undefined,"physics","uk-gcse","Motion","uk-gcse")).toBeNull();
   expect(buildRevisionCoachHandoff("a","french","uk-gcse","Grammar","uk-gcse")).toBeNull();
   expect(buildRevisionCoachHandoff("a","mathematics","gcse","Graphs","gcse")).toBeNull();
   expect(buildRevisionCoachHandoff("a","mathematics","uk-gcse","Graphs","uk-alevel")).toBeNull();
   for(const topic of [""," padded ","\u0001bad","x".repeat(161)])expect(buildRevisionCoachHandoff("a","mathematics","uk-gcse",topic,"uk-gcse")).toBeNull();
 });
 it("will not restore a draft across accounts, curriculum changes or subject changes",()=>{
   const state=valid().state.revisionHandoff;
   expect(readRevisionCoachDraft(state,"learner-b","mathematics","uk-gcse","en")).toBeNull();
   expect(readRevisionCoachDraft(state,"learner-a","physics","uk-gcse","en")).toBeNull();
   expect(readRevisionCoachDraft(state,"learner-a","mathematics","uk-alevel","en")).toBeNull();
   expect(readRevisionCoachDraft({...state,topic:4},"learner-a","mathematics","uk-gcse","en")).toBeNull();
   expect(readRevisionCoachDraft(null,"learner-a","mathematics","uk-gcse","en")).toBeNull();
 });
 it("retains the verified curriculum when returning to practice from coaching",()=>{
   const practice=(curriculum:unknown)=>buildCoachStudyActions("physics",undefined,curriculum).find(item=>item.id==="practice")?.path;
   expect(practice("uk-gcse")).toBe("/practice/physics?curriculum=uk-gcse&mode=focus");
   expect(practice("https://evil.example")).toBe("/practice/physics");
 });
 it("has a canonical role-guarded agenda route and safe sign-in continuation",()=>{
   expect(canUseStudyAgenda(["student"])).toBe(true);
   expect(canUseStudyAgenda(["admin"])).toBe(true);
   for(const roles of [[],["parent"],["teacher"],["reviewer"]])expect(canUseStudyAgenda(roles)).toBe(false);
   expect(safeStudyAgendaReturn("/study-agenda")).toBe("/study-agenda");
   for(const path of ["//evil.example/study-agenda","/study-agenda?next=https://evil.example","/study-agenda#x","/study-agenda-other"])expect(safeStudyAgendaReturn(path)).toBeNull();
   expect(readFileSync("src/App.tsx","utf8")).toContain('path="/study-agenda" element={<ProtectedRoute allowedRoles={["student", "admin"]}>');
 });
});
