import { MascotAvatar } from "@/components/ui/mascot-avatar";
import { useState, useEffect } from "react";
import { Link,useLocation,useNavigate } from "react-router-dom";
import { safeEducationReturn } from "@/lib/partnerLearning";
import { AppHeader } from "@/components/layout/AppHeader";
import { PageTransition } from "@/components/layout/PageTransition";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { GraduationCap, BookOpen, ChevronRight, Loader2, Sparkles, Layers, CreditCard } from "lucide-react";
import { launchSubjects as subjects, launchCurricula as curricula, isLaunchSubject } from "@/lib/launchDiscovery";
import { getSquadMembers, getCoachStem } from "@/lib/mascots";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

type Step = "welcome" | "meet-squad" | "curriculum" | "preview" | "go-pay";

const LEVELS = [
  { id: "year-9", label: "Year 9", description: "Foundation level" },
  { id: "gcse", label: "GCSE", description: "Key Stage 4" },
  { id: "igcse", label: "IGCSE", description: "International GCSE" },
  { id: "a-level", label: "A-Level", description: "Advanced Level" },
  { id: "ib-sl", label: "IB SL", description: "Standard Level" },
  { id: "ib-hl", label: "IB HL", description: "Higher Level" },
  { id: "ap", label: "AP", description: "Advanced Placement" },
  { id: "university", label: "University", description: "Undergraduate" },
];

export default function Onboarding() {
  useDocumentTitle("Get Started");
  const { user } = useAuth();
  const navigate = useNavigate();
  const location=useLocation();
  const incoming=location.state as {accountId?:unknown;educationReturn?:unknown}|null;
  const partnerReturn=incoming?.accountId===user?.id?safeEducationReturn(incoming?.educationReturn):null;
  const { toast } = useToast();
  const [step, setStep] = useState<Step>("welcome");
  const [selectedCurriculum, setSelectedCurriculum] = useState("");
  const [squadIndex, setSquadIndex] = useState(0);
  const [savingCurriculum, setSavingCurriculum] = useState(false);
  const [curriculumError, setCurriculumError] = useState("");

  const squadMembers = getSquadMembers().filter(m => isLaunchSubject(m.subjectId) && (m.name !== "Lexi" || m.subjectId === "ielts"));
  const coach = getCoachStem();

  useEffect(() => {
    if (!user) return;
    let active=true;
    supabase
      .from("user_quotas")
      .select("total_questions, subjects")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data,error }) => {
        if(!active||error)return;
        if (data?.total_questions > 0 && data?.subjects?.length > 0) {
          navigate("/dashboard", { replace: true });
        } else if (data?.total_questions > 0) {
          navigate("/select-subjects", { replace: true });
        }
      });
    return()=>{active=false;};
  }, [user, navigate]);

  const saveCurriculumAndContinue = async () => {
    if (!user || !selectedCurriculum || savingCurriculum) return;
    setCurriculumError("");
    setSavingCurriculum(true);
    try {
      const { error } = await supabase.from("user_preferences").upsert({
        user_id: user.id,
        curriculum: selectedCurriculum,
        onboarding_complete: false,
      } as any, { onConflict: "user_id" });
      if (error) throw error;
      setStep("preview");
    } catch {
      setCurriculumError("We could not save your curriculum. Your selection is still here; please try again.");
      toast({ title: "Curriculum not saved", description: "Please retry; no purchase has been started.", variant: "destructive" });
    } finally {
      setSavingCurriculum(false);
    }
  };

  const currentMascot = squadMembers[squadIndex];

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <PageTransition>
        <main className="container mx-auto flex max-w-3xl flex-col items-center px-4 py-8 sm:py-12">
          {/* Progress dots */}
          <div className="mb-8 flex items-center gap-2">
            {["welcome", "meet-squad", "curriculum", "preview"].map((s, i) => (
              <div
                key={s}
                className={`h-2 rounded-full transition-all duration-300 ${
                  step === s ? "w-8 bg-primary" : i < ["welcome", "meet-squad", "curriculum", "preview"].indexOf(step) ? "w-2 bg-primary/50" : "w-2 bg-muted"
                }`}
              />
            ))}
          </div>

          <AnimatePresence mode="wait">
            {step === "welcome" && (
              <motion.div key="welcome" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="text-center">
                <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 shadow-lg">
                  <MascotAvatar mascot={coach} decorative className="h-full w-full" />
                </div>
                <h1 className="mb-3 text-3xl font-bold">Welcome to STEMCoach!</h1>
                <p className="mb-2 text-muted-foreground">
                  I'm <strong className="text-foreground">{coach.name}</strong>, and I lead the STEM Squad.
                </p>
                <p className="mb-8 text-sm text-muted-foreground">
                  Let me introduce you to my team — they'll be your personal tutors!
                </p>
                <Button size="lg" onClick={() => setStep("meet-squad")} className="gap-2 rounded-xl">
                  Meet the Squad <ChevronRight className="h-4 w-4" />
                </Button>
                <Button variant="ghost" className="mt-3" onClick={() => setStep("curriculum")}>
                  Choose my curriculum now
                </Button>
              </motion.div>
            )}

            {step === "meet-squad" && currentMascot && (
              <motion.div
                key={`squad-${squadIndex}`}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                className="w-full text-center"
              >
                <div className="mx-auto mb-6 flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 shadow-lg">
                  <MascotAvatar mascot={currentMascot} decorative className="h-full w-full" />
                </div>
                <div className="mb-1 text-xs font-bold uppercase tracking-widest text-primary">
                  {squadIndex + 1} of {squadMembers.length}
                </div>
                <h2 className="mb-1 text-2xl font-bold">
                  Hi, I'm {currentMascot.name}! {currentMascot.emoji}
                </h2>
                <p className="mb-2 text-sm italic text-muted-foreground">"{currentMascot.personality}"</p>
                <p className="mb-6 text-sm text-muted-foreground leading-relaxed">{currentMascot.bio}</p>

                {/* Tip bubble */}
                <div className="mx-auto mb-6 max-w-sm rounded-xl border bg-primary/5 px-4 py-3 text-left">
                  <div className="mb-1 text-[10px] font-bold uppercase tracking-widest text-primary">💡 My top tip</div>
                  <p className="text-xs text-foreground">{currentMascot.tips[0]}</p>
                </div>

                <div className="flex justify-center gap-3">
                  {squadIndex > 0 && (
                    <Button variant="outline" onClick={() => setSquadIndex(i => i - 1)} className="rounded-xl">
                      Back
                    </Button>
                  )}
                  <Button
                    onClick={() => {
                      if (squadIndex < squadMembers.length - 1) {
                        setSquadIndex(i => i + 1);
                      } else {
                        setStep("curriculum");
                      }
                    }}
                    className="gap-2 rounded-xl"
                  >
                    {squadIndex < squadMembers.length - 1 ? (
                      <>Next Mascot <ChevronRight className="h-4 w-4" /></>
                    ) : (
                      <>Let's Go! <Sparkles className="h-4 w-4" /></>
                    )}
                  </Button>
                </div>
                <Button variant="ghost" className="mt-4" onClick={() => setStep("curriculum")}>
                  Skip introductions
                </Button>
              </motion.div>
            )}

            {step === "curriculum" && (
              <motion.div key="curriculum" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="w-full">
                <h2 className="mb-2 text-2xl font-bold">Choose your curriculum</h2>
                <p className="mb-6 text-sm text-muted-foreground">Select your qualification in the UK, Germany or Pakistan.</p>
                <div className="grid gap-2 sm:grid-cols-2 max-h-[60dvh] overflow-y-auto pr-1">
                  {curricula.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => { setSelectedCurriculum(c.id); setCurriculumError(""); }}
                      aria-pressed={selectedCurriculum === c.id}
                      className={`flex w-full items-center gap-3 rounded-xl border-2 p-4 text-left transition-all ${
                        selectedCurriculum === c.id ? "border-primary bg-primary/5" : "border-transparent hover:border-primary/20"
                      }`}
                    >
                      <GraduationCap className="h-5 w-5 shrink-0 text-primary" />
                      <div>
                        <div className="font-medium">{c.label}</div>
                        <div className="text-xs text-muted-foreground">{c.country}</div>
                      </div>
                    </button>
                  ))}
                </div>
                <Button
                  onClick={saveCurriculumAndContinue}
                  disabled={!selectedCurriculum || savingCurriculum}
                  className="mt-6 w-full gap-2 rounded-xl"
                >
                  {savingCurriculum ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : <>Continue <ChevronRight className="h-4 w-4" /></>}
                </Button>
                {curriculumError && <p role="alert" className="mt-3 text-sm text-destructive">{curriculumError}</p>}
              </motion.div>
            )}

            {step === "preview" && (
              <motion.div key="preview" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="w-full">
                <h2 className="mb-2 text-2xl font-bold">Here's what you'll get</h2>
                <p className="mb-6 text-sm text-muted-foreground">
                  Browse available learning resources, check access through your education provider, or choose a paid question pack. Purchased packs require subject and level selection.
                </p>

                <div className="mb-4">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                    <BookOpen className="h-4 w-4" /> Available Subjects
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {subjects.map((s) => {
                      const mascot = squadMembers.find(m => m.subjectId === s.id);
                      return (
                        <div key={s.id} className="flex items-center gap-2 rounded-lg border p-2.5 text-sm">
                          {mascot ? (
                            <MascotAvatar mascot={mascot} decorative className="h-6 w-6" />
                          ) : (
                            <BookOpen className="h-3.5 w-3.5 text-primary" />
                          )}
                          {s.name}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mb-6">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                    <Layers className="h-4 w-4" /> Available Levels
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {LEVELS.map((l) => (
                      <div key={l.id} className="flex items-center gap-2 rounded-lg border p-2.5 text-sm">
                        <Layers className="h-3.5 w-3.5 text-primary" />
                        {l.label}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-center">
                  <Sparkles className="mx-auto mb-2 h-5 w-5 text-primary" />
                  <p className="text-sm font-semibold text-primary">5,000 questions + 20 mock exams per pack</p>
                  <p className="text-xs text-muted-foreground">Split across your chosen subjects & levels · STEMCoach coaching included</p>
                </div>

                <Button
                  size="lg"
                  onClick={() => navigate("/pricing")}
                  className="mt-6 w-full gap-2 rounded-xl"
                >
                  <CreditCard className="h-4 w-4" /> View Plans & Purchase
                </Button>
                <div className="mt-3 grid gap-2 sm:grid-cols-2"><Button variant="outline" asChild className="min-h-11 whitespace-normal"><Link to={partnerReturn??"/education-partners"}>Check education partner access</Link></Button><Button variant="outline" asChild className="min-h-11"><Link to="/subjects">Browse learning resources</Link></Button></div>
                <p className="mt-3 text-xs leading-5 text-muted-foreground">Checking partner access or browsing does not start a purchase, grant a seat or change your existing credits.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </PageTransition>
    </div>
  );
}
