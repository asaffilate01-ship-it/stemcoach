import {describe,it,expect} from "vitest";
import {workspaceDestination,workspaceDestinations,currentWorkspaceDestination,isWorkspacePath} from "@/lib/workspaceNavigation";
describe("role-aware mobile workspace navigation",()=>{
 it("uses existing permitted workspaces without inventing access",()=>{
  expect(workspaceDestination(["teacher"])?.to).toBe("/teacher");
  expect(workspaceDestination(["parent"])?.to).toBe("/parent");
  expect(workspaceDestination(["reviewer"])?.to).toBe("/admin/questions");
  expect(workspaceDestination(["student"])?.to).toBe("/dashboard");
  expect(workspaceDestination(["admin"])?.to).toBe("/dashboard");
  expect(workspaceDestination([])).toBeNull();
  expect(workspaceDestination(["unknown"])).toBeNull();
 });
 it("matches complete path segments",()=>{
  expect(isWorkspacePath("/teacher","/teacher")).toBe(true);
  expect(isWorkspacePath("/teacher/classes","/teacher")).toBe(true);
  expect(isWorkspacePath("/teacher-invitation","/teacher")).toBe(false);
 });
});

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
it("keeps header and mobile account destinations on the shared role-aware resolver",()=>{
 const header=readFileSync(resolve(process.cwd(),"src/components/layout/AppHeader.tsx"),"utf8");
 const mobile=readFileSync(resolve(process.cwd(),"src/components/layout/MobileBottomNav.tsx"),"utf8");
 for(const source of [header,mobile]) expect(source).toContain("workspaceDestination(roles)");
 expect(header).toContain("navigate(workspace.to)");
 expect(header).not.toContain('onClick={() => navigate("/dashboard")}');
});

it("lists each eligible workspace once and follows the current role",()=>{
 expect(workspaceDestinations(["teacher","parent","student","reviewer"]).map(item=>item.to)).toEqual(["/dashboard","/teacher","/parent","/admin/questions"]);
 expect(workspaceDestinations(["admin","reviewer"]).map(item=>item.to)).toEqual(["/dashboard","/admin/questions","/admin/generate"]);
 expect(currentWorkspaceDestination(["student","teacher"],"/teacher/classes")?.to).toBe("/teacher");
 expect(currentWorkspaceDestination(["student","teacher"],"/teacher-invitation")?.to).toBe("/dashboard");
 expect(currentWorkspaceDestination(["parent"],"/admin/questions")?.to).toBe("/parent");
 expect(currentWorkspaceDestination([],"/teacher")).toBeNull();
});
