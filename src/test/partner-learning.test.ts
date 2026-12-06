import { describe, expect, it } from "vitest";
import { courseMatchesSource, educationEntryPath, parsePartnerCourses, partnerPracticePath, readEducationSource, safeEducationReturn } from "@/lib/partnerLearning";

const now = Date.parse("2026-12-06T09:00:00Z");
const row = {source_product:"skillfinch", institution_name:"College", curriculum:"uk-gcse",subject:"mathematics",valid_until:"2027-01-06T09:00:00Z"};
describe("education partner discovery boundaries",()=>{
  it("allows canonical entry returns only, never a token or an external redirect",()=>{
    expect(safeEducationReturn(educationEntryPath("skillfinch"))).toBe("/education-partners?source=skillfinch");
    expect(safeEducationReturn("/education-partners?source=unipathway")).not.toBeNull();
    for (const invalid of ["//example.com","https://example.com","/education-partners?source=skillfinch&token=secret","/education-partners?source=skillfinch&source=unipathway","/education-connections?source=skillfinch","/education-partners?source=unknown"]) expect(safeEducationReturn(invalid)).toBeNull();
    expect(readEducationSource("unknown")).toBe("standalone");
  });
  it("uses the server's existing plural UniPathway product identifier",()=>{
    const [skill,uni] = parsePartnerCourses([row,{...row,source_product:"unipathways"}],now);
    expect(courseMatchesSource(skill,"skillfinch")).toBe(true);
    expect(courseMatchesSource(skill,"unipathway")).toBe(false);
    expect(courseMatchesSource(uni,"unipathway")).toBe(true);
    expect(courseMatchesSource(uni,"standalone")).toBe(true);
  });
  it("rejects malformed or unknown response rows and removes expired or duplicate mappings",()=>{
    expect(parsePartnerCourses([row,row,{...row,valid_until:"2026-12-01T00:00:00Z"}],now)).toHaveLength(1);
    for (const invalid of [null,{},[{...row,source_product:"unverified"}],[{...row,valid_until:"bad"}],[{...row,subject:null}]]) expect(()=>parsePartnerCourses(invalid,now)).toThrow();
    expect(parsePartnerCourses([{...row,student_id:"private-id"}],now)[0]).not.toHaveProperty("student_id");
  });
  it("creates exact curriculum practice links and rejects unsupported or expired courses",()=>{
    const [course] = parsePartnerCourses([row],now);
    const url = new URL(partnerPracticePath(course,now)!,"https://stemcoach.invalid");
    expect(url.pathname).toBe("/practice/mathematics");
    expect(url.searchParams.get("curriculum")).toBe("uk-gcse");
    expect(url.searchParams.get("mode")).toBe("focus");
    expect(partnerPracticePath({...course,curriculum:"unsupported"},now)).toBeNull();
    expect(partnerPracticePath({...course,subject:"../../admin"},now)).toBeNull();
    expect(partnerPracticePath(course,Date.parse("2027-02-01"))).toBeNull();
  });
});
