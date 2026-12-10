import { describe, expect, it } from "vitest";
import { mobilePrimaryDestinations } from "@/lib/mobileNavigation";
import { currentWorkspaceDestination } from "@/lib/workspaceNavigation";
import { visibleNavigationGroups } from "@/lib/navigationCatalog";

const paths = (roles: string[], path: string) => mobilePrimaryDestinations(roles, currentWorkspaceDestination(roles,path)).map(item => item.to);
describe("role-specific mobile tools", () => {
  it("prioritises the learner's agenda, learning, coach and progress", () => {
    expect(paths(["student"],"/dashboard")).toEqual(["/study-agenda","/subjects","/ai-tutor","/dashboard"]);
  });
  it("offers genuine teacher, guardian and editorial destinations", () => {
    expect(paths(["teacher"],"/teacher")).toEqual(["/teacher","/learning-plan","/institution","/settings"]);
    expect(paths(["parent"],"/parent")).toEqual(["/parent","/learning-plan","/settings","/support"]);
    expect(paths(["reviewer"],"/admin/questions")).not.toContain("/admin/generate");
    expect(paths(["admin"],"/admin/generate")).toContain("/admin/generate");
    expect(paths(["student","teacher"],"/teacher")).toContain("/teacher");
  });
  it("does not derive privileged links from an untrusted workspace destination", () => {
    expect(mobilePrimaryDestinations([], {to:"/admin/generate",label:"fake"}).map(item=>item.to)).toEqual(paths([],"/home"));
  });
  it("shares the full catalogue with guests and verified roles without duplicates", () => {
    const all = (signedIn: boolean, rolesLoading: boolean, roles: string[]) => visibleNavigationGroups({signedIn,rolesLoading,roles}).flatMap(group=>group.items.map(item=>item.to));
    const guest = all(false,false,["admin"]);
    expect(guest).toContain("/qa-clinic");
    expect(guest).toContain("/education-partners");
    expect(guest).not.toContain("/admin/questions");
    expect(all(true,true,["admin"])).not.toContain("/admin/generate");
    const teacher = all(true,false,["teacher"]);
    expect(teacher).toContain("/teacher");
    expect(teacher).toContain("/learning-plan");
    expect(teacher).not.toContain("/study-agenda");
    const admin = all(true,false,["admin","reviewer"]);
    expect(admin).toContain("/admin/generate");
    expect(new Set(admin).size).toBe(admin.length);
  });
});
