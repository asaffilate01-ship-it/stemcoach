import {describe,it,expect} from "vitest";
import {workspaceDestination,isWorkspacePath} from "@/lib/workspaceNavigation";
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
