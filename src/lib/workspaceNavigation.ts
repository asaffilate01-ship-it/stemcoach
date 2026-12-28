/** Navigation only: route guards and server RLS remain authoritative. */
export type WorkspaceDestination = {to:string;label:string};

export function workspaceDestinations(roles: readonly string[]): WorkspaceDestination[] {
  const destinations: WorkspaceDestination[] = [];
  if (roles.includes("student") || roles.includes("admin")) destinations.push({to:"/dashboard",label:"nav.dashboard"});
  if (roles.includes("teacher")) destinations.push({to:"/teacher",label:"nav.teacher"});
  if (roles.includes("parent")) destinations.push({to:"/parent",label:"nav.parentPortal"});
  if (roles.includes("admin") || roles.includes("reviewer")) destinations.push({to:"/admin/questions",label:"nav.content"});
  if (roles.includes("admin")) destinations.push({to:"/admin/generate",label:"nav.generate"});
  return destinations;
}

export function workspaceDestination(roles: readonly string[]): WorkspaceDestination | null {
  return workspaceDestinations(roles)[0] ?? null;
}

export function isWorkspacePath(path:string,to:string):boolean {
  return path===to || path.startsWith(to+"/");
}

/** A multi-role account's mobile workspace follows the currently open role. */
export function currentWorkspaceDestination(roles: readonly string[], path: string): WorkspaceDestination | null {
  return workspaceDestinations(roles).find(item => isWorkspacePath(path,item.to)) ?? workspaceDestination(roles);
}

/** UI eligibility only; the destination also has an explicit role guard. */
export function canUseStudyAgenda(roles: readonly string[]): boolean {
  return roles.includes("student") || roles.includes("admin");
}

/** Canonical, non-authorising return destination; no arbitrary queries or redirects. */
export function safeStudyAgendaReturn(value: unknown): string | null {
  return value === "/study-agenda" || value === "/today" ? value : null;
}
