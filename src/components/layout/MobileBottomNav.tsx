import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { Home, BookOpen, Bot, GraduationCap, BarChart3, CalendarDays, Users, Building2, Settings, Database, Sparkles, LifeBuoy } from "lucide-react";
import { workspaceDestination, currentWorkspaceDestination, isWorkspacePath } from "@/lib/workspaceNavigation";
import { mobilePrimaryDestinations } from "@/lib/mobileNavigation";
import { WorkspaceTools } from "./WorkspaceTools";

const icons = { home: Home, study: CalendarDays, learn: BookOpen, coach: Bot, exam: GraduationCap, progress: BarChart3, people: Users, tuition: BookOpen, institution: Building2, settings: Settings, content: Database, generate: Sparkles, support: LifeBuoy };
const tabClass = "relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 text-[11px] font-semibold leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary";

export function MobileBottomNav() {
  const { pathname } = useLocation();
  const { user, loading } = useAuth();
  const { roles, loading: rolesLoading, error: rolesError } = useUserRole();
  const { t } = useTranslation();
  const verified = Boolean(!loading && user && !rolesLoading && !rolesError);
  const defaultWorkspace = verified ? workspaceDestination(roles) : null;
  const workspace = defaultWorkspace ? currentWorkspaceDestination(roles, pathname) : null;
  const visible = mobilePrimaryDestinations(verified ? roles : [], workspace);
  const context = {signedIn: Boolean(user) && !loading, rolesLoading: !verified, roles: verified ? roles : []};
  if (pathname === "/") return null;
  return (
    <nav aria-label={t("nav.mobileNavigation")} className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card lg:hidden safe-area-bottom">
      <div className="mx-auto flex max-w-2xl items-stretch justify-around gap-1 px-2 py-1.5">
        {visible.map(({to,label,icon}) => {
          const Icon = icons[icon];
          const active = isWorkspacePath(pathname,to);
          return <Link key={to} to={to} aria-current={active ? "page" : undefined}
            className={tabClass + (active ? " bg-primary/10 text-primary" : " text-muted-foreground hover:bg-muted hover:text-foreground")}>
            <Icon aria-hidden="true" className="h-5 w-5 shrink-0" strokeWidth={active?2.4:1.7}/>
            <span className="max-w-full break-words text-center">{t(label)}</span>
          </Link>;
        })}
        <WorkspaceTools key={JSON.stringify([user?.id || null, verified, verified ? roles : []])} context={context} pathname={pathname} placement="bottom"/>
      </div>
    </nav>
  );
}
