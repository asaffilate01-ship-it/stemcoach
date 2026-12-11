import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AppHeader } from "@/components/layout/AppHeader";
import { PageTransition } from "@/components/layout/PageTransition";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { motion } from "framer-motion";
import { BookOpen, Layers, ChevronRight, Loader2, Sparkles, CheckCircle2, ShieldCheck } from "lucide-react";
import { launchSubjects as subjects } from "@/lib/launchDiscovery";
import { calculateQuestionAllocation } from "@/lib/subscriptionTiers";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { checkoutRequest, verifiedAccountAccess, savedSubjectSelection, type VerifiedAccountAccess } from "@/lib/purchaseRecovery";

const LEVELS = [
  { id: "year-9", label: "Year 9", description: "Foundation level" },
  { id: "gcse", label: "GCSE", description: "Key Stage 4" },
  { id: "igcse", label: "IGCSE", description: "International GCSE" },
  { id: "a-level", label: "A-Level", description: "Advanced Level" },
  { id: "ib-sl", label: "IB SL", description: "Standard Level" },
  { id: "ib-hl", label: "IB HL", description: "Higher Level" },
  { id: "university", label: "University", description: "Undergraduate" },
];

type Step = "verifying" | "unconfirmed" | "existing" | "subjects" | "levels" | "confirm" | "done";

export default function SelectSubjects() {
  useDocumentTitle("Select Your Subjects");
  const { user, loading } = useAuth();
  const { search } = useLocation();
  if (loading || !user) return <div className="min-h-screen bg-background"><AppHeader/><main role="status" className="mx-auto max-w-xl p-5">Checking your account…</main></div>;
  return <SelectionWorkspace key={JSON.stringify([user.id,search])} accountId={user.id} search={search}/>;
}

function SelectionWorkspace({accountId,search}:{accountId:string;search:string}) {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("verifying");
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [selectedLevels, setSelectedLevels] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [quota, setQuota] = useState<VerifiedAccountAccess | null>(null);
  const [verificationAttempt,setVerificationAttempt]=useState(0);
  const [verificationNotice,setVerificationNotice]=useState("");
  const [newGrant,setNewGrant]=useState(false);
  const [selectionUncertain,setSelectionUncertain]=useState(false);
  const sendLock=useRef(false);
  const mounted=useRef(false);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);

  // Verification is read/reconciliation only; it never starts a new checkout.
  // An uncertain response remains here, with the original session and account.
  useEffect(() => {
    let active=true;
    const request=checkoutRequest(search);
    if(request.kind==="invalid"){
      setVerificationNotice("The checkout return link is invalid. Contact support or open your existing account access.");
      setStep("unconfirmed");
      return;
    }
    void (async()=>{
      try{
        const {data,error}=await supabase.functions.invoke("verify-purchase",{body:request.kind==="session"?{sessionId:request.sessionId}:{}});
        if(!active)return;
        if(error)throw error;
        const verified=verifiedAccountAccess(data,accountId);
        if(!verified)throw new Error("Account access not confirmed");
        setQuota(verified.quota);setNewGrant(verified.newGrant);
        setStep(verified.quota.subjects.length>0&&!verified.newGrant?"existing":"subjects");
      }catch{
        if(active){setQuota(null);setVerificationNotice("We could not verify your question access. If you have just paid, do not purchase another pack until your payment has been reconciled.");setStep("unconfirmed");}
      }
    })();
    return()=>{active=false;};
  },[accountId,search,verificationAttempt]);
  const retryVerification=()=>{
    setQuota(null);setVerificationNotice("");setNewGrant(false);setStep("verifying");setVerificationAttempt(n=>n+1);
  };

  const toggleSubject = (id: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const toggleLevel = (id: string) => {
    setSelectedLevels((prev) =>
      prev.includes(id) ? prev.filter((l) => l !== id) : [...prev, id]
    );
  };

  const allocationSummary = () => {
    if (!quota) return "";
    const alloc = calculateQuestionAllocation(quota.total_questions, selectedSubjects, selectedLevels);
    return `${alloc.perSubject.toLocaleString()} questions per subject, ${alloc.perLevel.toLocaleString()} per level`;
  };

  const checkSelection=async()=>{
    const {data,error}=await supabase.from("user_quotas").select("user_id,total_questions,subjects,levels").eq("user_id",accountId).maybeSingle();
    if(error||!savedSubjectSelection(data,accountId,selectedSubjects,selectedLevels))throw new Error("Saved selection not confirmed");
  };
  const confirmSelection = async () => {
    if (!quota || sendLock.current || selectedSubjects.length === 0 || selectedLevels.length === 0) return;
    sendLock.current=true;
    setSaving(true);
    try {
      if(!selectionUncertain){
        // A failed or missing reply does not prove that the write failed.
        // Always reconcile with the saved selection before presenting success.
        try{await supabase.rpc("confirm_subject_selection",{
          _user_id:accountId,_subjects:selectedSubjects,_levels:selectedLevels,
        });}catch{/* Read-back below is still required. */}
      }
      if(!mounted.current)return;
      await checkSelection();
      if(mounted.current){setSelectionUncertain(false);setStep("done");}
    }catch{
      if(mounted.current)setSelectionUncertain(true);
    }finally{
      sendLock.current=false;if(mounted.current)setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <PageTransition>
        <main id="main-content" className="container mx-auto flex max-w-2xl flex-col items-center px-4 py-8 sm:py-12">
          {step === "verifying" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-4 text-center">
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
              <h2 role="status" className="text-xl font-bold">Checking your account access…</h2>
              <p className="text-sm text-muted-foreground">Checking the existing checkout and question balance. No new payment is being started.</p>
            </motion.div>
          )}

          {step === "unconfirmed" && (
            <section className="w-full rounded-2xl border bg-card p-5 sm:p-7">
              <p className="stem-label">Payment recovery</p><h1 role="alert" className="mt-2 text-xl font-semibold">Access not yet verified</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{verificationNotice}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {checkoutRequest(search).kind!=="invalid"&&<Button className="min-h-11" onClick={retryVerification}>Retry verification</Button>}
                <Button variant="outline" asChild className="min-h-11"><Link to="/dashboard">Open my dashboard</Link></Button>
                <Button variant="outline" asChild className="min-h-11"><Link to="/support">Contact support</Link></Button>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">This screen cannot establish the status of an individual payment without a verified receipt. Never share card details or checkout tokens in a support message.</p>
            </section>
          )}
          {step === "existing" && quota && (
            <section className="w-full rounded-2xl border bg-card p-5 sm:p-7">
              <p className="stem-label">Existing learning access</p><h1 className="mt-2 text-xl font-semibold">Your question pack is available</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">Your account has {Math.max(0,quota.total_questions-quota.used_questions).toLocaleString()} recorded questions remaining. No additional grant was confirmed by this check. This does not prove whether a particular payment completed.</p>
              <div className="mt-5 flex flex-wrap gap-2"><Button className="min-h-11" onClick={()=>navigate("/dashboard")}>Continue learning</Button><Button variant="outline" className="min-h-11" onClick={retryVerification}>Check again</Button><Button variant="outline" asChild className="min-h-11"><Link to="/support">Payment support</Link></Button></div>
            </section>
          )}
          {step === "subjects" && quota && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <CheckCircle2 className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">{newGrant?"Question access updated":"Question pack available"}</h2>
                  <p className="text-sm text-muted-foreground">
                    {quota.total_questions.toLocaleString()} questions recorded on your account. Choose your subjects.
                  </p>
                </div>
              </div>

              <p className="mb-4 text-xs leading-5 text-muted-foreground">Your account balance was returned by the verifier; it is not a receipt for an individual payment.</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {subjects.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => toggleSubject(s.id)}
                    aria-pressed={selectedSubjects.includes(s.id)}
                    className={`flex items-center gap-2 rounded-xl border-2 p-3 text-left transition-all ${
                      selectedSubjects.includes(s.id) ? "border-primary bg-primary/5" : "border-transparent hover:border-primary/20"
                    }`}
                  >
                    <BookOpen className="h-4 w-4 shrink-0 text-primary" />
                    <span className="text-sm font-medium">{s.name}</span>
                  </button>
                ))}
              </div>


              <Button
                onClick={() => setStep("levels")}
                disabled={selectedSubjects.length === 0}
                className="mt-6 w-full gap-2 rounded-xl"
              >
                Continue <ChevronRight className="h-4 w-4" />
              </Button>
            </motion.div>
          )}

          {step === "levels" && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full">
              <h2 className="mb-2 text-2xl font-bold">Select your level</h2>
              <p className="mb-6 text-sm text-muted-foreground">Choose which academic level(s) you're studying at.</p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {LEVELS.map((l) => (
                  <button
                    key={l.id}
                    onClick={() => toggleLevel(l.id)}
                    aria-pressed={selectedLevels.includes(l.id)}
                    className={`flex flex-col rounded-xl border-2 p-3 text-left transition-all ${
                      selectedLevels.includes(l.id) ? "border-primary bg-primary/5" : "border-transparent hover:border-primary/20"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Layers className="h-4 w-4 shrink-0 text-primary" />
                      <span className="text-sm font-medium">{l.label}</span>
                    </div>
                    <span className="mt-1 text-xs text-muted-foreground">{l.description}</span>
                  </button>
                ))}
              </div>

              {selectedLevels.length > 0 && (
                <p className="mt-4 rounded-lg bg-primary/5 p-3 text-center text-xs text-primary font-medium">
                  📦 Your allocation: {allocationSummary()}
                </p>
              )}

              <div className="mt-6 flex gap-2">
                <Button variant="outline" onClick={() => setStep("subjects")} className="rounded-xl">
                  Back
                </Button>
                <Button
                  onClick={() => setStep("confirm")}
                  disabled={selectedLevels.length === 0}
                  className="flex-1 gap-2 rounded-xl"
                >
                  Review <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </motion.div>
          )}

          {step === "confirm" && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full">
              <h2 className="mb-6 text-2xl font-bold">Confirm your selection</h2>

              <div className="space-y-4">
                <div className="rounded-xl border p-4">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Subjects</div>
                  <div className="flex flex-wrap gap-2">
                    {selectedSubjects.map((s) => {
                      const sub = subjects.find((x) => x.id === s);
                      return (
                        <span key={s} className="rounded-lg bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                          {sub?.name || s}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border p-4">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Levels</div>
                  <div className="flex flex-wrap gap-2">
                    {selectedLevels.map((l) => {
                      const lev = LEVELS.find((x) => x.id === l);
                      return (
                        <span key={l} className="rounded-lg bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                          {lev?.label || l}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                  <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-primary">Question Allocation</div>
                  <div className="text-lg font-bold">{allocationSummary()}</div>
                </div>

                <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>Your selection is locked after confirmation. Contact support if you need to change subjects later.</span>
                </div>
              </div>

              <div className="mt-6 flex gap-2">
                <Button variant="outline" disabled={saving||selectionUncertain} onClick={() => setStep("levels")} className="rounded-xl">
                  Back
                </Button>
                <Button onClick={confirmSelection} disabled={saving} className="flex-1 gap-2 rounded-xl">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {selectionUncertain?"Check saved selection":"Confirm & Start Learning"}
                </Button>
              </div>
              {selectionUncertain&&<div role="alert" className="mt-4 rounded-xl border bg-card p-4 text-sm"><p className="font-semibold">Your saved selection has not been confirmed.</p><p className="mt-2 text-muted-foreground">The check button reads your existing selection without submitting it again. Contact support if the result remains unclear.</p><Button asChild variant="outline" className="mt-3 min-h-11"><Link to="/support">Contact support</Link></Button></div>}
            </motion.div>
          )}

          {step === "done" && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-[hsl(var(--success)/0.1)]">
                <Sparkles className="h-10 w-10 text-[hsl(var(--success))]" />
              </div>
              <h1 className="mb-3 text-3xl font-bold">You're all set!</h1>
              <p className="mb-2 text-lg text-muted-foreground">
                {selectedSubjects.length} subject{selectedSubjects.length > 1 ? "s" : ""} ·{" "}
                {selectedLevels.length} level{selectedLevels.length > 1 ? "s" : ""} activated
              </p>
              <p className="mb-8 text-muted-foreground">Your personalized study plan is ready.</p>
              <Button size="lg" onClick={() => navigate("/dashboard")} className="gap-2 rounded-xl">
                Go to Dashboard <ChevronRight className="h-4 w-4" />
              </Button>
            </motion.div>
          )}
        </main>
      </PageTransition>
    </div>
  );
}
