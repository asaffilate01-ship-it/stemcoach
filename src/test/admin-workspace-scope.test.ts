import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
const source=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");
describe("administrative workspace boundaries",()=>{
 it("isolates institution forms and cached members by account",()=>{
  const page=source("src/pages/TenantAdmin.tsx");
  expect(page).toContain("<InstitutionWorkspace key={user.id}");
  expect(page).toContain('queryKey: ["tenant-members", user?.id, tenant?.id]');
  expect(page).toContain("membersLoading || membersError");
  expect(page).toContain('maxStudents ?? "Unavailable"');
 });
 it("isolates editorial drafts and scoped review metrics",()=>{
  const page=source("src/pages/AdminQuestions.tsx");
  expect(page).toContain("<EditorialWorkspace key={user.id}");
  for(const key of ["review-queue-metrics","content-quality-matrix","content-release-readiness","reviewer-workload"]) expect(page).toContain('queryKey: ["'+key+'", user?.id]');
  expect(page).toContain("Readiness unavailable");
 });
});
