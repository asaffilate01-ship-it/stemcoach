import { BookOpen, GraduationCap, Trophy, Bot, LayoutDashboard, Target, Layers, Brain, Flame, FileText, CalendarDays, BarChart3, Award, Medal, ScrollText, Users, BookCheck, MessageSquare, Headphones, FlaskConical, Eye, Building2, Sparkles, Database, Settings, CreditCard, LifeBuoy, Smartphone } from "lucide-react";
import type { Icon3DVariant } from "@/components/ui/icon-3d";
import { canShowNavItem, type NavigationAccessContext } from "@/lib/navAccess";

export interface NavItem {
  to: string;
  label: string;
  labelKey?: string;
  icon: typeof BookOpen;
  roles?: string[];
  group?: string;
  image?: string;
  comingSoon?: boolean;
  keywords?: readonly string[];
  variant?: Icon3DVariant;
}

export const navItems: NavItem[] = [
  { to: "/learning-plan", labelKey: "agenda.tuition", label: "Learning plans", icon: BookOpen, roles: ["student", "teacher", "parent", "admin"], group: "study" },
  { to: "/", labelKey: "nav.home", label: "Home", icon: BookOpen, variant: "primary" },
  { to: "/subjects", labelKey: "nav.subjects", label: "Subjects", icon: GraduationCap, variant: "success" },
  { to: "/mock-exam", keywords: ["test","assessment","exam","prüfung"], labelKey: "nav.exam", label: "Exam", icon: Trophy, variant: "warning" },
  { to: "/ai-tutor", keywords: ["AI tutor","coach","help","explain"], labelKey: "nav.aiTutor", label: "STEMCoach", icon: Bot, image: "/assets/coach-stem.png" },
  { to: "/dashboard", labelKey: "nav.dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["student", "admin"], group: "study", variant: "primary" },
  { to: "/mastery", labelKey: "nav.mastery", label: "Mastery", icon: Target, roles: ["student", "admin"], group: "study", variant: "success" },
  { to: "/flashcards", labelKey: "nav.flashcards", label: "Flashcards", icon: Layers, roles: ["student", "admin"], group: "study", variant: "accent" },
  { to: "/weak-drills", labelKey: "nav.drills", label: "Drills", icon: Brain, group: "study", variant: "warning" },
  { to: "/daily-challenge", labelKey: "nav.dailyChallenge", label: "Daily Challenge", icon: Flame, group: "study", variant: "destructive" },
  { to: "/past-papers", labelKey: "nav.pastPapers", label: "Exam Library", icon: FileText, group: "study", variant: "purple" },
  { to: "/study-agenda", keywords: ["today","revision","plan","lernplan"], labelKey: "nav.studyAgenda", label: "Study agenda", icon: CalendarDays, roles: ["student", "admin"], group: "study", variant: "primary" },
  { to: "/study-planner", labelKey: "nav.planner", label: "Planner", icon: CalendarDays, roles: ["student", "admin"], group: "study", variant: "success" },
  { to: "/analytics", keywords: ["insights","statistics","progress"], labelKey: "nav.analytics", label: "Analytics", icon: BarChart3, roles: ["student", "admin"], group: "study", variant: "primary" },
  { to: "/progress-report", keywords: ["progress","reports","CSV","fortschritt"], labelKey: "nav.report", label: "Report", icon: FileText, roles: ["student", "parent", "admin"], group: "study", variant: "accent" },
  { to: "/badges", labelKey: "nav.badges", label: "Badges", icon: Award, group: "social", variant: "warning" },
  { to: "/leaderboard", labelKey: "nav.leaderboard", label: "Leaderboard", icon: Medal, group: "social", variant: "primary" },
  { to: "/certificates", labelKey: "nav.certificates", label: "Certificates", icon: ScrollText, roles: ["student", "admin"], group: "social", variant: "success" },
  { to: "/study-groups", labelKey: "nav.studyGroups", label: "Study Groups", icon: Users, group: "social", variant: "purple" },
  { to: "/my-classes", labelKey: "nav.myClasses", label: "My Classes", icon: BookCheck, roles: ["student"], group: "classes", variant: "primary" },
  { to: "/live-classroom", labelKey: "classroom.label", label: "Classroom hub", icon: MessageSquare, roles: ["student", "teacher", "admin"], group: "classes", keywords: ["class chat", "messages", "classroom", "live class"], variant: "destructive" },
  { to: "/formulas", labelKey: "nav.formulaSheets", label: "Formula Sheets", icon: ScrollText, group: "resources", variant: "accent" },
  { to: "/language-labs", labelKey: "nav.languageLabs", label: "Language laboratory", icon: Headphones, group: "resources", roles: ["student", "teacher", "admin"], variant: "success" },
  { to: "/virtual-labs", labelKey: "nav.virtualLabs", label: "Virtual laboratories", icon: FlaskConical, group: "resources", roles: ["student", "teacher", "admin"], variant: "primary" },
  { to: "/tutorials", labelKey: "nav.tutorials", label: "Tutorials", icon: BookOpen, group: "resources", variant: "success" },
  { to: "/qa-clinic", keywords: ["questions","answers","Q&A","clinic"], labelKey: "nav.qaClinic", label: "Q&A Clinic", icon: BookCheck, group: "resources", variant: "purple" },
  { to: "/study-skills", labelKey: "nav.studySkills", label: "Study & exam skills", icon: Brain, group: "resources", variant: "success" },
  { to: "/blog", labelKey: "nav.blog", label: "Blog", icon: FileText, group: "resources", variant: "purple" },
  { to: "/parent", labelKey: "nav.parentPortal", label: "Parent Portal", icon: Eye, roles: ["parent"], variant: "success" },
  { to: "/teacher", labelKey: "nav.teacher", label: "Teacher", icon: Users, roles: ["teacher"], variant: "primary" },
  { to: "/institution", labelKey: "nav.myInstitution", label: "My Institution", icon: Building2, group: "classes", variant: "purple", roles: ["student", "teacher", "admin"] },
  { to: "/education-partners", keywords: ["partner","UniPathway","Skillfinch","TrainDirekt","Ilmvero","SchoolDash"], labelKey: "nav.studentAccess", label: "Student access", icon: Building2, group: "resources", variant: "primary" },
  { to: "/integration-centre", keywords: ["API","developer","integrations","connect"], labelKey: "nav.integrationCentre", label: "Integration centre", icon: Building2, group: "resources" },
  { to: "/education-connections", labelKey: "agenda.partners", label: "Education connections", icon: Building2, group: "classes", roles: ["student", "admin"], variant: "primary" },
  { to: "/join-institution", labelKey: "nav.joinInstitution", label: "Join Institution", icon: Building2, group: "classes", variant: "purple", roles: ["student", "teacher", "admin"] },
  { to: "/admin/generate", labelKey: "nav.generate", label: "Generate", icon: Sparkles, roles: ["admin"], variant: "warning" },
  { to: "/admin/questions", labelKey: "nav.content", label: "Content", icon: Database, roles: ["admin", "reviewer"], variant: "accent" },
  { to: "/settings", labelKey: "nav.settings", label: "Settings", icon: Settings, roles: ["student", "teacher", "parent", "admin", "reviewer"], variant: "primary" },
  { to: "/pricing", keywords: ["packs","credits","billing","payment"], labelKey: "nav.pricing", label: "Pricing", icon: CreditCard, variant: "success" },
  { to: "/support", keywords: ["help","contact","problem"], labelKey: "nav.support", label: "Support", icon: LifeBuoy, group: "resources" },
  { to: "/install", labelKey: "nav.installApp", label: "Install app", icon: Smartphone, group: "resources" },
];

export function visibleNavigationGroups(context: NavigationAccessContext) {
  const groups = [{label: "nav.more", group: undefined}, {label: "nav.groupStudy", group: "study"}, {label: "nav.groupResources", group: "resources"}, {label: "nav.groupClasses", group: "classes"}, {label: "nav.groupRewards", group: "social"}];
  return groups.map(group => ({label: group.label, items: navItems.filter(item => item.group === group.group && canShowNavItem(item, context))})).filter(group => group.items.length > 0);
}
