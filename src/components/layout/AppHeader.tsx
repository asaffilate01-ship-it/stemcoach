import { MascotAvatar } from "@/components/ui/mascot-avatar";
import { getCoachStem } from "@/lib/mascots";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { LayoutDashboard, LogOut, CreditCard, Settings, ChevronDown, Moon, Sun, Globe, Menu } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Icon3D } from "@/components/ui/icon-3d";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { useTenantBranding } from "@/hooks/useTenantBranding";
import { NotificationBell } from "./NotificationBell";
import { WorkspaceTools } from "./WorkspaceTools";
import { useTheme } from "@/hooks/useTheme";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { launchStudyLanguages } from "@/lib/launchDiscovery";
import { normalizeLanguage } from "@/i18n/language";
import type { SupportedLanguage } from "@/i18n/language";
import { supabase } from "@/integrations/supabase/client";
import { canShowNavItem } from "@/lib/navAccess";
import { navItems, type NavItem } from "@/lib/navigationCatalog";
import { workspaceDestination, workspaceDestinations, currentWorkspaceDestination, isWorkspacePath } from "@/lib/workspaceNavigation";



const LANGUAGES = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
] as const;

function LanguageSelector() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const currentCode = normalizeLanguage(i18n.resolvedLanguage || i18n.language);
  const current = LANGUAGES.find(l => l.code === currentCode) || LANGUAGES[0];

  useEffect(() => {
    if (!user) return;

    let active = true;
    supabase
      .from("user_preferences")
      .select("preferred_language")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!active || !data?.preferred_language) return;
        const preferredLanguage = normalizeLanguage(data.preferred_language);
        if (preferredLanguage !== normalizeLanguage(i18n.resolvedLanguage || i18n.language)) {
          void i18n.changeLanguage(preferredLanguage);
        }
      });

    return () => {
      active = false;
    };
  }, [i18n, user]);

  const handleLanguageChange = async (language: SupportedLanguage) => {
    await i18n.changeLanguage(language);
    if (!user) return;

    await supabase.from("user_preferences").upsert(
      { user_id: user.id, preferred_language: language },
      { onConflict: "user_id" },
    );
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors sm:p-2 flex items-center gap-1" aria-label={t("common.language")}>
          <span className="text-sm">{current.flag}</span>
          <Globe className="h-3.5 w-3.5 hidden sm:block" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(19rem,calc(100vw-1rem))]">
        <DropdownMenuLabel className="text-xs">Interface · {t("common.language")}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {LANGUAGES.map(lang => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => void handleLanguageChange(lang.code)}
            className={`gap-2 ${currentCode === lang.code ? "bg-primary/10 text-primary" : ""}`}
            aria-current={currentCode === lang.code ? "true" : undefined}
          >
            <span>{lang.flag}</span>
            <span className="text-sm">{lang.label}</span>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Study languages</DropdownMenuLabel>
        {launchStudyLanguages.map(lang => <DropdownMenuItem key={lang.id} className="min-h-11 gap-2" onClick={() => navigate(lang.available ? "/qa-clinic?subject=" + lang.subject : "/subjects#study-languages")}>
          <span className="flex-1">{lang.name}</span><span dir="auto" className="text-xs text-muted-foreground">{lang.native}</span>
        </DropdownMenuItem>)}
        <p className="px-2 py-1 text-xs text-muted-foreground">Arabic, Urdu and Welsh interface translations are not yet available.</p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}



export function AppHeader() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut, loading: authLoading } = useAuth();
  const { roles, loading: rolesLoading, error: rolesError } = useUserRole();
  const verified = Boolean(user && !authLoading && !rolesLoading && !rolesError);
  const context = { signedIn: Boolean(user) && !authLoading, rolesLoading: !verified, roles: verified ? roles : [] };
  const { theme, toggleTheme } = useTheme();
  const tenant = useTenantBranding();

  const handleSignOut = async () => {
    await signOut();
    navigate("/home");
  };

  const filterVisible = (items: NavItem[]) =>
    items.filter(item => canShowNavItem(item, context));

  const topNav = filterVisible(navItems.filter(i => !i.group));
  const studyItems = filterVisible(navItems.filter(i => i.group === "study"));
  const socialItems = filterVisible(navItems.filter(i => i.group === "social"));
  const classItems = filterVisible(navItems.filter(i => i.group === "classes"));
  const resourceItems = filterVisible(navItems.filter(i => i.group === "resources"));
  const overflowTopNav = topNav.slice(4);
  const mobileMenuGroups = [
    { label: t("nav.more"), items: topNav },
    { label: t("nav.groupStudy"), items: studyItems },
    { label: t("nav.groupResources"), items: resourceItems },
    { label: t("nav.groupClasses"), items: classItems },
    { label: t("nav.groupRewards"), items: socialItems },
  ].filter(group => group.items.length > 0);

  const workspace = verified ? workspaceDestination(roles) : null;
  const currentWorkspace = verified ? currentWorkspaceDestination(roles, location.pathname) : null;
  const additionalWorkspaces = workspace ? workspaceDestinations(roles).filter(item => item.to !== workspace.to) : [];
  const isActive = (path: string) => path === "/" ? location.pathname === "/" || location.pathname === "/home" : isWorkspacePath(location.pathname, path);

  const NavLink = ({ item }: { item: NavItem }) => (
    <Link
      to={item.to}
      aria-current={isActive(item.to) ? "page" : undefined}
      className={`group flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
        isActive(item.to)
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      {item.image ? (
        <MascotAvatar mascot={getCoachStem()} decorative className="h-6 w-6" />
      ) : (
        <item.icon className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
      )}
      {item.labelKey ? t(item.labelKey) : item.label}
    </Link>
  );

  const GroupDropdown = ({ label, items }: { label: string; items: NavItem[] }) => {
    if (items.length === 0) return null;
    const active = items.some(i => isActive(i.to));
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}>
            {label} <ChevronDown className="h-3 w-3 opacity-50" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-[200px]">
          {items.map(item => (
            <DropdownMenuItem key={item.to} onClick={() => navigate(item.to)} className="gap-2.5 py-2">
              <item.icon className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
              {item.labelKey ? t(item.labelKey) : item.label}
              {item.comingSoon && <span className="ml-auto rounded-full bg-warning/15 px-1.5 py-0.5 text-[9px] font-bold text-warning">{t("nav.soon")}</span>}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card">
      <div className="mx-auto flex min-h-16 max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-5">
        {/* Logo */}
        <Link to="/home" className="group flex min-w-0 items-center gap-2">
          <img
            src={tenant.logoUrl || "/assets/coach-stem.png"}
            alt={tenant.name || "STEMCoach"}
            className="h-7 w-7 rounded-lg shadow-sm shadow-primary/20 transition-transform duration-300 group-hover:scale-105 sm:h-8 sm:w-8 sm:rounded-xl object-cover"
          />
          <span className="truncate font-bold tracking-tight text-foreground text-sm sm:text-base">
            {tenant.name ? (
              <>{tenant.name}</>
            ) : (
              <>STEM<span className="text-primary">Coach</span></>
            )}
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden shrink-0 items-center gap-0.5 2xl:flex" aria-label={t("nav.groupStudy")}>
          {topNav.slice(0, 4).map(item => <NavLink key={item.to} item={item} />)}
          {overflowTopNav.length > 0 && <GroupDropdown label={t("nav.more")} items={overflowTopNav} />}
          <GroupDropdown label={t("nav.groupStudy")} items={studyItems} />
          <GroupDropdown label={t("nav.groupRewards")} items={socialItems} />
          {classItems.length > 0 && <GroupDropdown label={t("nav.groupClasses")} items={classItems} />}
          <GroupDropdown label={t("nav.groupResources")} items={resourceItems} />
        </nav>

        {/* Right actions: all role-eligible destinations remain discoverable on mobile. */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className="2xl:hidden flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                aria-label={t("nav.more")}>
                <Menu className="h-5 w-5" aria-hidden="true" />
                <span className="sr-only">{t("nav.more")}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-h-[70vh] w-[min(19rem,calc(100vw-1rem))] overflow-y-auto 2xl:hidden">
              {mobileMenuGroups.map((group, index) => (
                <div key={group.label} role="group" aria-label={group.label}>
                  {index > 0 && <DropdownMenuSeparator />}
                  <DropdownMenuLabel>{group.label}</DropdownMenuLabel>
                  {group.items.map(item => (
                    <DropdownMenuItem key={item.to} onClick={() => navigate(item.to)}
                      aria-current={isActive(item.to) ? "page" : undefined}
                      className="flex min-h-10 items-center gap-2.5">
                      <item.icon className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                      <span className="min-w-0 flex-1 whitespace-normal">{item.labelKey ? t(item.labelKey) : item.label}</span>
                      {item.comingSoon && <span className="text-xs text-muted-foreground">{t("nav.soon")}</span>}
                    </DropdownMenuItem>
                  ))}
                </div>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <WorkspaceTools key={JSON.stringify([user?.id || null,verified,context.roles])} context={context} pathname={location.pathname} placement="header"/>
          {/* Language selector */}
          <LanguageSelector />
          <button
            onClick={toggleTheme}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors sm:p-2"
            aria-label={t("nav.toggleTheme")}
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          {user && <NotificationBell />}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="ghost" className="min-h-11 gap-1.5 rounded-lg px-2 text-xs sm:px-3" aria-label={t("nav.settings")}>
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                    {user.email?.charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden sm:inline max-w-[100px] truncate">{user.email?.split("@")[0]}</span>
                  <ChevronDown className="h-3 w-3 opacity-50" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[200px]">
                <DropdownMenuLabel className="text-xs truncate max-w-[200px]">{user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {workspace && <DropdownMenuItem onClick={() => navigate(workspace.to)} aria-current={currentWorkspace?.to === workspace.to && isActive(workspace.to) ? "page" : undefined} className="min-h-11 gap-2.5 py-2">
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> {t(workspace.label)}
                </DropdownMenuItem>}
                {additionalWorkspaces.map(item => <DropdownMenuItem key={item.to} onClick={() => navigate(item.to)} aria-current={isActive(item.to) ? "page" : undefined} className="min-h-11 gap-2.5 py-2">
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> {t(item.label)}
                </DropdownMenuItem>)}
                <DropdownMenuItem onClick={() => navigate("/settings")} className="gap-2.5 py-2">
                  <Icon3D icon={Settings} variant="accent" size="xs" /> {t("nav.settings")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/pricing")} className="gap-2.5 py-2">
                  <Icon3D icon={CreditCard} variant="success" size="xs" /> {t("nav.pricing")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="gap-2.5 py-2 text-destructive">
                  <Icon3D icon={LogOut} variant="destructive" size="xs" /> {t("nav.logout")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button size="sm" onClick={() => navigate("/auth")} className="rounded-lg shadow-sm h-8 px-3 text-xs sm:h-9 sm:px-4 sm:text-sm">
              {t("nav.login")}
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
