/** Mobile workspace navigation mirrors existing role-protected destinations.
 * Visibility is a convenience only; route guards and server RLS remain authoritative. */
export function workspaceDestination(roles: readonly string[]): {to:string;label:string} | null {
  if (roles.includes("student") || roles.includes("admin")) return {to:"/dashboard",label:"nav.dashboard"};
  if (roles.includes("teacher")) return {to:"/teacher",label:"nav.teacher"};
  if (roles.includes("parent")) return {to:"/parent",label:"nav.parentPortal"};
  if (roles.includes("reviewer")) return {to:"/admin/questions",label:"nav.content"};
  return null;
}
export function isWorkspacePath(path:string,to:string):boolean {
  return path===to || path.startsWith(to+"/");
}
