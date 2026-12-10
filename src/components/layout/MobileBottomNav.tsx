import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { Home, BookOpen, Bot, GraduationCap, BarChart3, CalendarDays, Users, Building2, Settings, Database, Sparkles, LifeBuoy, Menu } from "lucide-react";
import { workspaceDestination, currentWorkspaceDestination, isWorkspacePath } from "@/lib/workspaceNavigation";
import { mobilePrimaryDestinations } from "@/lib/mobileNavigation";
import { visibleNavigationGroups } from "@/lib/navigationCatalog";
import { Sheet, SheetTrigger, SheetContent, SheetTitle, SheetDescription, SheetClose } from "@/components/ui/sheet";

const icons = { home: Home, study: CalendarDays, learn: BookOpen, coach: Bot, exam: GraduationCap, progress: BarChart3, people: Users, tuition: BookOpen, institution: Building2, settings: Settings, content: Database, generate: Sparkles, support: LifeBuoy };
const tabClass = "relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 text-[11px] font-semibold leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary";

function MobileTools({ groups, pathname }: { groups: ReturnType<typeof visibleNavigationGroups>; pathname: string }) {
  const { t } = useTranslation();
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button type="button" aria-label={t("nav.allTools")} className={tabClass + " text-muted-foreground hover:bg-muted hover:text-foreground"}>
          <Menu className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{t("nav.more")}</span>
        </button>
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-2xl p-4 safe-area-bottom motion-reduce:transition-none lg:hidden">
        <SheetTitle>{t("nav.allTools")}</SheetTitle>
        <SheetDescription>{t("nav.allToolsDescription")}</SheetDescription>
        <div className="mt-4 space-y-4">
          {groups.map(group => (
            <section key={group.label} aria-label={t(group.label)}>
              <h3 className="mb-2 text-sm font-semibold text-muted-foreground">{t(group.label)}</h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {group.items.map(item => {
                  const active = item.to === "/" ? pathname === "/" || pathname === "/home" : isWorkspacePath(pathname,item.to);
                  return <SheetClose asChild key={item.to}>
                    <Link to={item.to} aria-current={active ? "page" : undefined} className={"flex min-h-12 min-w-0 items-center gap-2 rounded-lg border border-border p-2 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary " + (active ? "bg-primary/10 text-primary" : "hover:bg-muted")}>
                      <item.icon aria-hidden="true" className="h-4 w-4 shrink-0"/>
                      <span className="min-w-0 break-words">{item.labelKey ? t(item.labelKey) : item.label}{item.comingSoon && <span className="block text-xs text-muted-foreground">{t("nav.soon")}</span>}</span>
                    </Link>
                  </SheetClose>;
                })}
              </div>
            </section>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function MobileBottomNav() {
  const { pathname } = useLocation();
  const { user, loading } = useAuth();
  const { roles, loading: rolesLoading, error: rolesError } = useUserRole();
  const { t } = useTranslation();
  const verified = Boolean(!loading && user && !rolesLoading && !rolesError);
  const defaultWorkspace = verified ? workspaceDestination(roles) : null;
  const workspace = defaultWorkspace ? currentWorkspaceDestination(roles, pathname) : null;
  const visible = mobilePrimaryDestinations(verified ? roles : [], workspace);
  const groups = visibleNavigationGroups({signedIn: Boolean(user) && !loading, rolesLoading: !verified, roles: verified ? roles : []});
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
        <MobileTools key={JSON.stringify([user?.id || null, verified, verified ? roles : []])} groups={groups} pathname={pathname}/>
      </div>
    </nav>
  );
}
