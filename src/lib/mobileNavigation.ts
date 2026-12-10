import { type WorkspaceDestination } from "@/lib/workspaceNavigation";

export type MobileDestination = WorkspaceDestination & { icon: "home" | "study" | "learn" | "coach" | "exam" | "progress" | "people" | "tuition" | "institution" | "settings" | "content" | "generate" | "support" };
const item = (to: string, label: string, icon: MobileDestination["icon"]): MobileDestination => ({to, label, icon});
const guest = [item("/home","nav.home","home"), item("/subjects","nav.subjects","learn"), item("/ai-tutor","nav.aiTutor","coach"), item("/mock-exam","nav.mockExam","exam")];

export function mobilePrimaryDestinations(roles: readonly string[], workspace: WorkspaceDestination | null): MobileDestination[] {
  const to = workspace?.to;
  if (to === "/dashboard" && (roles.includes("student") || roles.includes("admin"))) {
    return [item("/study-agenda","nav.studyAgendaShort","study"), item("/subjects","nav.learnShort","learn"), item("/ai-tutor","nav.coachShort","coach"), item("/dashboard","nav.progressShort","progress")];
  }
  if (to === "/teacher" && roles.includes("teacher")) {
    return [item("/teacher","nav.teacher","people"), item("/learning-plan","agenda.tuition","tuition"), item("/institution","nav.myInstitution","institution"), item("/settings","nav.settings","settings")];
  }
  if (to === "/parent" && roles.includes("parent")) {
    return [item("/parent","nav.parentPortal","people"), item("/learning-plan","agenda.tuition","tuition"), item("/settings","nav.settings","settings"), item("/support","nav.support","support")];
  }
  if ((to === "/admin/questions" || to === "/admin/generate") && (roles.includes("reviewer") || roles.includes("admin"))) {
    return [item("/admin/questions","nav.content","content"), ...(roles.includes("admin") ? [item("/admin/generate","nav.generate","generate")] : [item("/tutorials","nav.tutorials","learn")]), item("/settings","nav.settings","settings"), item("/support","nav.support","support")];
  }
  return guest;
}
