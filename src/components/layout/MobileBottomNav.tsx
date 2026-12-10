import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { Home, BookOpen, Bot, GraduationCap, LayoutDashboard, CalendarDays } from "lucide-react";
import { workspaceDestination, currentWorkspaceDestination, isWorkspacePath, canUseStudyAgenda } from "@/lib/workspaceNavigation";

export function MobileBottomNav() {
  const { pathname } = useLocation();
  const { user, loading } = useAuth();
  const { roles, loading: rolesLoading, error: rolesError } = useUserRole();
  const { t } = useTranslation();
  const defaultWorkspace = !loading && user && !rolesLoading && !rolesError ? workspaceDestination(roles) : null;
  const workspace = defaultWorkspace ? currentWorkspaceDestination(roles, pathname) : null;
  const learning = [
    ...(workspace?.to === "/dashboard" && canUseStudyAgenda(roles)
      ? [{ to: "/study-agenda", label: "nav.studyAgendaShort", icon: CalendarDays }]
      : [{ to: "/home", label: "nav.home", icon: Home }]),
    { to: "/subjects", label: "nav.subjects", icon: BookOpen },
    { to: "/ai-tutor", label: "nav.aiTutor", icon: Bot },
    { to: "/mock-exam", label: "nav.mockExam", icon: GraduationCap },
  ];
  const visible = workspace ? [{ ...workspace, icon: LayoutDashboard }, ...learning] : learning;
  if (pathname === "/") return null;
  return (
    <nav aria-label={t("nav.mobileNavigation")} className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card lg:hidden safe-area-bottom">
      <div className="mx-auto flex max-w-2xl items-stretch justify-around gap-1 px-2 py-1.5">
        {visible.map(({to,label,icon:Icon}) => {
          const active = isWorkspacePath(pathname,to) || (to === "/home" && pathname === "/");
          return <Link key={to} to={to} aria-current={active ? "page" : undefined}
            className={`relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 text-[11px] font-semibold leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
            <Icon aria-hidden="true" className="h-5 w-5 shrink-0" strokeWidth={active?2.4:1.7}/>
            <span className="max-w-full break-words text-center">{t(label)}</span>
          </Link>;
        })}
      </div>
    </nav>
  );
}
