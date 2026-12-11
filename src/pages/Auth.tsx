import { safePracticeReturn } from "@/lib/launchPractice";
import { safeEducationReturn } from "@/lib/partnerLearning";
import { safeCheckoutReturn } from "@/lib/purchaseRecovery";
import { safeStudyAgendaReturn, canUseStudyAgenda } from "@/lib/workspaceNavigation";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, Mail, Lock, User, ArrowRight, Sparkles, GraduationCap, Users, Eye } from "lucide-react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useTranslation } from "react-i18next";

type Role = "student" | "teacher" | "parent";

const roleOptions: { key: Role; labelKey: string; icon: typeof GraduationCap; descKey: string }[] = [
  { key: "student", labelKey: "auth.student", icon: GraduationCap, descKey: "auth.practiceLearn" },
  { key: "teacher", labelKey: "auth.teacher", icon: Users, descKey: "auth.manageClasses" },
  { key: "parent", labelKey: "auth.parent", icon: Eye, descKey: "auth.monitorProgress" },
];

export default function Auth() {
  const { t } = useTranslation();
  useDocumentTitle(t("auth.signIn"));
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<Role>("student");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const requestedReturn = (location.state as { returnTo?: unknown } | null)?.returnTo;
  const safeInvitationReturn = typeof requestedReturn === "string" && /^\/teacher-invitation\?token=[a-f0-9]{64}$/.test(requestedReturn)
    ? requestedReturn : null;

  const practiceReturn = safePracticeReturn(requestedReturn);
  const educationReturn = safeEducationReturn(requestedReturn);
  const agendaReturn = safeStudyAgendaReturn(requestedReturn);
  const checkoutReturn = safeCheckoutReturn(requestedReturn);
  const signUpMode = isSignUp && !checkoutReturn;

  const authErrorMessage = (error: { code?: string }) => {
    if (error.code === "invalid_credentials") return t("auth.errors.invalidCredentials");
    if (error.code === "email_not_confirmed") return t("auth.errors.emailNotConfirmed");
    if (error.code === "user_already_exists" || error.code === "email_exists") return t("auth.errors.userExists");
    if (error.code === "weak_password") return t("auth.errors.weakPassword");
    return t("auth.errors.generic");
  };

  const seedUserData = async (userId: string, name: string) => {
    // Only create profile and student role — admin must manually assign teacher/parent/admin roles
    await supabase.from("profiles").upsert({ user_id: userId, display_name: name || email }, { onConflict: "user_id" });
    await supabase.from("user_roles").upsert({ user_id: userId, role: "student" }, { onConflict: "user_id,role" });
    await supabase.from("user_stats").upsert({ user_id: userId }, { onConflict: "user_id" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (signUpMode) {
        const { data: signUpData, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: displayName, requested_role: role },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;

        if (signUpData?.user && signUpData.session) {
          await seedUserData(signUpData.user.id, displayName);
          if (safeInvitationReturn) { navigate(safeInvitationReturn); return; }
          navigate("/onboarding", {state:educationReturn?{educationReturn,accountId:signUpData.user.id}:undefined});
          return;
        }

        toast({
          title: t("auth.checkEmail"),
          description: t("auth.checkEmailDesc"),
        });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error(t("auth.loginFailed"));
        // The original purchase account must authenticate before its session is reconciled.
        // The verifier still independently checks payment ownership and account quota.
        if (checkoutReturn) { navigate(checkoutReturn, { replace: true }); return; }

        const { data: existingProfile } = await supabase
          .from("profiles")
          .select("id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (!existingProfile) {
          const meta = user.user_metadata || {};
          await seedUserData(user.id, meta.display_name || user.email || "");
        }

        if (safeInvitationReturn) { navigate(safeInvitationReturn); return; }

        const { data: prefs } = await supabase
          .from("user_preferences")
          .select("onboarding_complete")
          .eq("user_id", user.id)
          .maybeSingle();

        if (!prefs?.onboarding_complete) {
          navigate("/onboarding", {state:educationReturn?{educationReturn,accountId:user.id}:undefined});
          return;
        }

        const { data: roles } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id);

        const userRole = roles?.[0]?.role;
        if (agendaReturn && canUseStudyAgenda((roles || []).map(row => row.role))) { navigate(agendaReturn); return; }
        if (educationReturn && roles?.some(row => row.role === "student")) { navigate(educationReturn); return; }
        if (practiceReturn && roles?.some(row => row.role === "student")) { navigate(practiceReturn); return; }
        if (userRole === "teacher") navigate("/teacher");
        else if (userRole === "parent") navigate("/parent");
        else navigate("/subjects");
      }
    } catch (error: any) {
      toast({ title: t("common.error"), description: authErrorMessage(error), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* Left panel — branding (hidden on mobile) */}
      <div className="relative hidden w-1/2 items-center justify-center overflow-hidden bg-gradient-to-br from-primary via-primary/90 to-primary/80 lg:flex">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(255,255,255,0.1),transparent_60%)]" />
        <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-t from-primary/40 to-transparent" />
        
        <div className="relative z-10 max-w-md px-12 text-primary-foreground">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <div className="mb-8 flex items-center gap-3">
              <img src="/assets/coach-stem.png" alt="STEMCoach" className="h-12 w-12 rounded-2xl object-cover shadow-lg shadow-black/20 ring-2 ring-white/20" />
              <span className="text-2xl font-bold tracking-tight">
                STEM<span className="opacity-80">Coach</span>
              </span>
            </div>
            
            <h2 className="mb-4 text-3xl font-extrabold leading-tight tracking-tight">
              {t("auth.privateTutor")}
              <br />
              {t("auth.alwaysAvailable")}
            </h2>
            <p className="mb-10 text-base leading-relaxed opacity-80">
              {t("auth.heroDesc")}
            </p>
            
            <div className="space-y-4">
              {[
                 { stat: t("auth.reviewed"), label: t("auth.practiceQuestions") },
                 { stat: t("auth.global"), label: t("auth.curriculumFrameworks") },
                { stat: "14", label: t("auth.subjectCoaches") },
              ].map((item, i) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.1 }}
                  className="flex items-center gap-4"
                >
                  <span className="text-2xl font-extrabold">{item.stat}</span>
                  <span className="text-sm opacity-70">{item.label}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md"
        >
          {/* Mobile logo */}
          <div className="mb-8 text-center lg:hidden">
            <img src="/assets/coach-stem.png" alt="STEMCoach" className="mx-auto mb-4 h-14 w-14 rounded-2xl object-cover shadow-lg shadow-primary/25 ring-2 ring-primary/20" />
            <h1 className="stem-heading text-3xl">STEMCoach</h1>
          </div>

          <div className="mb-6 text-center lg:text-left">
            <h1 className="text-2xl font-bold tracking-tight lg:text-3xl">
              {signUpMode ? t("auth.createAccount") : t("auth.welcomeBack")}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {signUpMode ? t("auth.startJourney") : t("auth.signInContinue")}
            </p>
          </div>

          {checkoutReturn&&<div role="status" className="mb-4 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm leading-6"><p className="font-semibold">{t("auth.checkoutRecoveryTitle")}</p><p className="mt-1 text-muted-foreground">{t("auth.checkoutRecoveryDescription")}</p></div>}
          <div className="stem-card rounded-2xl p-6 md:p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <AnimatePresence mode="wait">
                {signUpMode && (
                  <motion.div
                    key="signup-fields"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-4 overflow-hidden"
                  >
                    <div>
                      <Label htmlFor="name" className="text-sm font-medium">{t("auth.displayName")}</Label>
                      <div className="relative mt-1.5">
                        <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input id="name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder={t("settings.yourName")} className="rounded-xl pl-10" required />
                      </div>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">{t("auth.role")}</Label>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        {roleOptions.map((r) => (
                          <button
                            key={r.key}
                            type="button"
                            onClick={() => setRole(r.key)}
                            className={`group flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 text-center transition-all ${
                              role === r.key
                                ? "border-primary bg-primary/5 shadow-sm shadow-primary/10"
                                : "border-transparent bg-muted/30 hover:border-primary/20"
                            }`}
                          >
                            <r.icon className={`h-5 w-5 transition-colors ${role === r.key ? "text-primary" : "text-muted-foreground group-hover:text-foreground"}`} />
                            <span className="text-xs font-semibold">{t(r.labelKey)}</span>
                            <span className="text-[10px] text-muted-foreground">{t(r.descKey)}</span>
                          </button>
                        ))}
                      </div>
                      {role === "teacher" && (
                        <p className="mt-2 rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-muted-foreground">{t("auth.teacherInviteNotice")}</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div>
                <Label htmlFor="email" className="text-sm font-medium">{t("auth.email")}</Label>
                <div className="relative mt-1.5">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="rounded-xl pl-10" required />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-sm font-medium">{t("auth.password")}</Label>
                  {!signUpMode && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (!email) { toast({ title: t("auth.enterEmailFirst"), variant: "destructive" }); return; }
                        const { error } = await supabase.auth.resetPasswordForEmail(email, {
                          redirectTo: `${window.location.origin}/reset-password`,
                        });
                        if (error) { toast({ title: t("common.error"), description: authErrorMessage(error), variant: "destructive" }); }
                        else { toast({ title: t("auth.checkEmail"), description: t("auth.resetLinkSent") }); }
                      }}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      {t("auth.forgotPassword")}
                    </button>
                  )}
                </div>
                <div className="relative mt-1.5">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="rounded-xl pl-10" minLength={6} required />
                </div>
              </div>

              <Button type="submit" size="lg" className="w-full gap-2 rounded-xl text-base shadow-lg shadow-primary/20" disabled={loading}>
                {loading ? t("auth.pleaseWait") : signUpMode ? (
                  <>{t("auth.createAccountBtn")} <ArrowRight className="h-4 w-4" /></>
                ) : (
                  <>{t("auth.signIn")} <ArrowRight className="h-4 w-4" /></>
                )}
              </Button>
            </form>

            {!checkoutReturn&&<div className="mt-5 text-center text-sm text-muted-foreground">
              {signUpMode ? t("auth.hasAccount") : t("auth.noAccount")}{" "}
              <button onClick={() => setIsSignUp(!signUpMode)} className="font-semibold text-primary hover:underline">
                {signUpMode ? t("auth.signIn") : t("auth.signUp")}
              </button>
            </div>}
          </div>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            {t("auth.agreeTerms")}{" "}
            <a href="/terms" className="underline hover:text-foreground">{t("auth.termsOfService")}</a> {t("auth.and")}{" "}
            <a href="/privacy" className="underline hover:text-foreground">{t("auth.privacyPolicy")}</a>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
