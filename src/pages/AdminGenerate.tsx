import { useState } from "react";
import { AppHeader } from "@/components/layout/AppHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { launchSubjects as subjects, launchCurricula as curricula, isLaunchCurriculum, isLaunchSubject } from "@/lib/launchDiscovery";
import { marketProgramme, questionTarget } from "@/data/threeMarketProgramme";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { motion } from "framer-motion";
import { Loader2, Sparkles, Database, ShieldAlert, Rocket, RefreshCw, Pause, Play, RotateCcw, Ban } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Progress } from "@/components/ui/progress";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { PUBLISHED_BANK_TARGET, summariseBankMetrics } from "@/lib/questionBankProgramme";
import { LaunchBankPlanner } from "@/components/admin/LaunchBankPlanner";
import { SubjectInventory } from "@/components/admin/SubjectInventory";
import { DraftVariantPreview } from "@/components/admin/DraftVariantPreview";

const questionTypes = [
  { id: "mcq", label: "Multiple Choice (single answer)" },
  { id: "multi-select", label: "Multiple Choice (multi-answer)" },
  { id: "essay", label: "Essay / Extended Response" },
  { id: "numerical", label: "Numerical Entry" },
  { id: "multi-step", label: "Multi-step Worked Response" },
  { id: "code", label: "Code Trace" },
  { id: "data-interpretation", label: "Data Interpretation" },
  { id: "assertion-reason", label: "Assertion and Reason" },
  { id: "true-false", label: "True or False" },
  { id: "ordering", label: "Ordering / Sequencing" },
  { id: "short-answer", label: "Short Answer" },
];

const DEFAULT_BANK_TARGET = 2_000_000;
const scopedPlannerAvailable = false;
const MAX_BANK_TARGET = 2_500_000;

export default function AdminGenerate() {
  useDocumentTitle("Generate Questions");
  const { user } = useAuth();
  const { isAdmin, loading: roleLoading } = useUserRole();
  const { toast } = useToast();
  const [generating, setGenerating] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [campaignAction, setCampaignAction] = useState<string | null>(null);
  const [selectedSubject, setSelectedSubject] = useState("physics");
  const [selectedTopic, setSelectedTopic] = useState("");
  const [selectedSubtopic, setSelectedSubtopic] = useState("");
  const [selectedCurriculum, setSelectedCurriculum] = useState("uk-alevel");
  const [selectedBoards, setSelectedBoards] = useState<string[]>(["AQA", "Edexcel", "OCR"]);
  const [selectedDifficulty, setSelectedDifficulty] = useState(3);
  const [selectedType, setSelectedType] = useState("mcq");
  const [count, setCount] = useState(10);
  const [bankTarget, setBankTarget] = useState(DEFAULT_BANK_TARGET);
  const [log, setLog] = useState<string[]>([]);

  const subjectInfo = subjects.find((s) => s.id === selectedSubject);
  const curriculumInfo = curricula.find((c) => c.id === selectedCurriculum);

  const { data: subjectCounts, refetch: refetchCount } = useQuery({
    queryKey: ["subject-counts"],
    queryFn: async () => {
      const counts: Record<string, number> = {};
      const { data, error } = await (supabase.rpc as any)("get_question_bank_subject_counts");
      if (error) throw error;
      for (const row of (data || []) as { subject: string; question_count: number }[]) counts[row.subject] = Number(row.question_count) || 0;
      return counts;
    },
    refetchInterval: 60000,
  });
  const dbCount = Object.values(subjectCounts || {}).reduce((total, subjectCount) => total + subjectCount, 0);
  const { data: bankMetrics } = useQuery({
    queryKey: ["reviewed-bank-metrics"],
    enabled: !!user && isAdmin,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("get_question_bank_metrics");
      if (error) throw error;
      return data as Record<string, unknown> | null;
    },
    refetchInterval: 60_000,
  });
  const bankProgress = summariseBankMetrics(bankMetrics);


  const { data: batchStatus, refetch: refetchBatch } = useQuery({
    queryKey: ["batch-status"],
    queryFn: async () => {
      try {
        const { data, error } = await supabase.functions.invoke("batch-generate", {
          body: { action: "status" },
        });
        if (error) return null;
        return data;
      } catch {
        return null;
      }
    },
    refetchInterval: 10000,
  });

  const addLog = (msg: string) => setLog((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);

  if (!roleLoading && !isAdmin) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />
        <main className="container mx-auto px-4 py-16 text-center">
          <ShieldAlert className="mx-auto mb-4 h-12 w-12 text-destructive/50" />
          <h2 className="text-2xl font-bold mb-2">Access Denied</h2>
          <p className="text-muted-foreground">Only administrators can generate questions.</p>
        </main>
      </div>
    );
  }

  const handleGenerate = async () => {
    if (!isLaunchSubject(selectedSubject) || !isLaunchCurriculum(selectedCurriculum)) {
      toast({ title: "Choose a launch subject and curriculum", variant: "destructive" });
      return;
    }
    if (!selectedTopic) {
      toast({ title: "Select a topic", variant: "destructive" });
      return;
    }
    setGenerating(true);
    addLog(`Generating ${count} ${selectedType} questions for ${selectedSubject} > ${selectedTopic}...`);

    try {
      const { data, error } = await supabase.functions.invoke("generate-questions", {
        body: {
          subject: selectedSubject,
          topic: selectedTopic,
          subtopic: selectedSubtopic || selectedTopic,
          curriculum: selectedCurriculum,
          boards: selectedBoards,
          difficulty: selectedDifficulty,
          question_type: selectedType,
          count,
        },
      });

      if (error) throw error;

      if (data?.error) {
        addLog(`❌ Error: ${data.error}`);
        toast({ title: "Generation failed", description: data.error, variant: "destructive" });
      } else {
        addLog(`✅ Inserted ${data.inserted} questions`);
        toast({ title: "Questions generated!", description: `${data.inserted} questions added.` });
        refetchCount();
      }
    } catch (e: any) {
      addLog(`❌ Error: ${e.message}`);
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  };

  const handleSeedQueue = async () => {
    setSeeding(true);
    addLog(`🌱 Planning a governed ${bankTarget.toLocaleString()}-question draft bank...`);
    try {
      const { data, error } = await supabase.functions.invoke("batch-generate", {
        body: { action: "seed", target_questions: bankTarget, questions_per_job: 20, name: `${bankTarget.toLocaleString()} question curriculum bank` },
      });
      if (error) throw error;
      addLog(`✅ Campaign created: ${data.inserted?.toLocaleString()} jobs in this checkpoint (${data.planned_questions?.toLocaleString()} of ${data.target_questions?.toLocaleString()} drafts planned)`);
      addLog("ℹ️ Queue planning is resumable. Scheduled processing extends it in safe 1,000-job checkpoints.");
      toast({ title: "2M bank campaign started", description: `${data.planned_questions?.toLocaleString()} of ${data.target_questions?.toLocaleString()} drafts planned across ${data.subjects} subjects.` });
      refetchBatch();
    } catch (e: any) {
      addLog(`❌ Seed failed: ${e.message}`);
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSeeding(false);
    }
  };

  const handleContinuePlanning = async () => {
    setSeeding(true);
    addLog("🧭 Extending the campaign queue by one durable planning checkpoint...");
    try {
      const { data, error } = await supabase.functions.invoke("batch-generate", {
        body: { action: "seed-next", campaign_id: batchStatus?.campaign_id },
      });
      if (error) throw error;
      addLog(`✅ ${data.message}: ${(data.planned_questions || 0).toLocaleString()} of ${(data.target_questions || bankTarget).toLocaleString()} questions planned`);
      toast({ title: data.planning_complete ? "Queue planning complete" : "Planning checkpoint saved", description: `${(data.planned_questions || 0).toLocaleString()} questions planned.` });
      refetchBatch();
    } catch (e: any) {
      addLog(`❌ Planning failed: ${e.message}`);
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSeeding(false);
    }
  };

  const handleProcessBatch = async () => {
    setGenerating(true);
    addLog("⚡ Processing next batch from queue...");
    try {
      const { data, error } = await supabase.functions.invoke("batch-generate", {
        body: { action: "process" },
      });
      if (error) throw error;
      addLog(`✅ Batch complete: ${data.inserted} questions inserted from ${data.processed} items`);
      data.results?.forEach((r: any) => {
        if (r.status === "done") addLog(`  ✅ ${r.subject}/${r.topic}: ${r.inserted} questions`);
        else if (r.status === "rate_limited" || r.status?.startsWith("retrying_")) addLog(`  ⏳ ${r.subject || "Queue item"}: ${r.status.replace(/_/g, " ")} — will retry`);
        else addLog(`  ❌ ${r.status}: ${r.error || ""}`);
      });
      toast({ title: "Batch processed!", description: `${data.inserted} questions generated.` });
      refetchCount();
      refetchBatch();
    } catch (e: any) {
      addLog(`❌ Batch error: ${e.message}`);
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  };

  const handleCampaignAction = async (action: "pause" | "resume" | "retry-failed" | "cancel") => {
    if (!batchStatus?.campaign_id) return;
    if (action === "cancel" && !window.confirm("Cancel this generation campaign? Pending work will be stopped and cannot be resumed.")) return;

    const actionLabel = action === "retry-failed" ? "retry failed jobs" : action;
    setCampaignAction(action);
    addLog(`🛠️ Requesting campaign action: ${actionLabel}...`);
    try {
      const { data, error } = await supabase.functions.invoke("batch-generate", {
        body: { action, campaign_id: batchStatus.campaign_id },
      });
      if (error) throw error;
      addLog(`✅ Campaign ${data.campaign_status}. ${data.affected_queue_jobs || 0} queue jobs updated.`);
      toast({ title: `Campaign ${data.campaign_status}`, description: `${data.affected_queue_jobs || 0} queue jobs updated.` });
      await refetchBatch();
    } catch (e: any) {
      addLog(`❌ Campaign action failed: ${e.message}`);
      toast({ title: "Campaign action failed", description: e.message, variant: "destructive" });
    } finally {
      setCampaignAction(null);
    }
  };

  const progressPct = batchStatus?.progress_pct || 0;
  const planningPct = batchStatus?.target > 0
    ? Math.min(100, Math.round(((batchStatus?.planned_questions || 0) / batchStatus.target) * 1000) / 10)
    : 0;
  const campaignStatus = batchStatus?.campaign_status as string | undefined;
  const campaignIsActive = ["planning", "queued", "running"].includes(campaignStatus || "");
  const campaignBlocksNew = ["planning", "queued", "running", "paused", "failed"].includes(campaignStatus || "");
  const campaignCanRun = !["paused", "cancelled", "completed"].includes(campaignStatus || "");

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="stem-label mb-2">Admin Panel</div>
          <h1 className="stem-heading text-3xl">Question Generator</h1>
          <p className="mt-2 text-muted-foreground">
            Generate question drafts for structural validation and expert review before publication.
          </p>
        </div>

        {/* Verified question-bank progress is separate from generated drafts. */}
        <section aria-label="Published question-bank target" className="mb-7 rounded-2xl border bg-card p-5 shadow-sm">
          <h2 className="text-lg font-bold">{questionTarget.toLocaleString()} reviewed-question launch target</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">{marketProgramme.map(market => <div key={market.country} className="rounded-xl border bg-background p-3"><p className="text-xs text-muted-foreground">{{ PK: "Pakistan", GB: "United Kingdom", DE: "Germany" }[market.country]}</p><p className="text-xl font-semibold tabular-nums">{market.target.toLocaleString()}</p></div>)}</div>
          <p className="mt-3 text-xs text-muted-foreground">Planning targets only. Scoped published totals require a server-side inventory breakdown.</p>
          <h3 className="mt-5 text-sm font-semibold">Legacy all-market inventory (separate from launch target)</h3>
          {bankProgress ? (
            <>
              <p className="mt-1 text-sm text-muted-foreground">
                {bankProgress.published.toLocaleString()} marked published of {PUBLISHED_BANK_TARGET.toLocaleString()} planned.
                {bankProgress.awaitingReview.toLocaleString()} awaiting review; drafts do not count as published.
              </p>
              <Progress value={bankProgress.progressPct} className="mt-3 h-3" />
              <p className="mt-2 text-xs font-semibold tabular-nums">
                {bankProgress.progressPct.toFixed(2)}% complete · {bankProgress.remaining.toLocaleString()} remaining in the legacy inventory. Publication alone does not confirm a question was independently reviewed and published.
              </p>
            </>
          ) : <p className="mt-2 text-sm text-muted-foreground">
            Published inventory currently unavailable. Do not treat generated drafts as released questions.
          </p>}
          <p className="mt-3 text-xs text-muted-foreground">
            Monthly paid releases require a separately approved release batch and a server-verified subscription.
            UniPathway, TrainDirekt and Skillfinch access must be verified against current institutional enrolments.
          </p>
        </section>

        <LaunchBankPlanner />
        {user && isAdmin && <SubjectInventory owner={user.id} />}
        <DraftVariantPreview />

        {/* Draft queue progress */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-8 stem-card rounded-xl p-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold flex items-center gap-2">
              <Rocket className="h-4 w-4 text-primary" /> Draft generation progress
            </h3>
            <div className="flex items-center gap-2">
              {campaignStatus && <span className="rounded-full border bg-background px-2 py-1 text-xs font-semibold capitalize">{campaignStatus}</span>}
              <span className="text-sm font-bold text-primary">{progressPct.toFixed(1)}%</span>
            </div>
          </div>
          <Progress value={progressPct} className="h-3 mb-3" />
          {batchStatus?.campaign_id && (
            <p className="mb-3 text-xs text-muted-foreground">
              Queue planning: {(batchStatus.planned_questions || 0).toLocaleString()} / {(batchStatus.target || 0).toLocaleString()} ({planningPct.toFixed(1)}%)
              {batchStatus.planning_complete ? " — complete" : " — safely resumable"}
            </p>
          )}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 text-center text-sm">
            <div>
              <div className="text-xl font-bold">{(batchStatus?.generated || 0).toLocaleString()}</div>
              <div className="stem-label">Drafts Generated</div>
            </div>
            <div>
              <div className="text-xl font-bold">{(batchStatus?.queue_pending || 0).toLocaleString()}</div>
              <div className="stem-label">Queue Pending</div>
            </div>
            <div>
              <div className="text-xl font-bold">{(batchStatus?.published_questions || 0).toLocaleString()}</div>
              <div className="stem-label">Published</div>
            </div>
            <div>
              <div className="text-xl font-bold">{(batchStatus?.awaiting_review || 0).toLocaleString()}</div>
              <div className="stem-label">Awaiting Review</div>
            </div>
            <div>
              <div className="text-xl font-bold">{(batchStatus?.reviewed_questions || 0).toLocaleString()}</div>
              <div className="stem-label">Reviewed</div>
            </div>
            <div>
              <div className={`text-xl font-bold ${(batchStatus?.queue_failed || 0) > 0 ? "text-destructive" : ""}`}>{(batchStatus?.queue_failed || 0).toLocaleString()}</div>
              <div className="stem-label">Failed Jobs</div>
            </div>
          </div>
          {batchStatus?.campaign_id && (
            <p className="mt-3 text-xs text-muted-foreground">
              Review backlog: {(batchStatus.review_backlog || 0).toLocaleString()} drafts · Approval yield: {Number(batchStatus.review_yield_pct || 0).toFixed(1)}% · Queue complete: {Number(batchStatus.queue_completion_pct || 0).toFixed(1)}%
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <div className="flex items-center gap-2 rounded-lg border bg-background px-3">
              <Label htmlFor="bank-target" className="whitespace-nowrap text-xs">Bank target</Label>
              <Input id="bank-target" type="number" min={1000} max={MAX_BANK_TARGET} step={10000} value={bankTarget} onChange={(event) => setBankTarget(Math.min(MAX_BANK_TARGET, Math.max(1000, Number(event.target.value) || 1000)))} className="h-9 w-32 border-0 px-1" />
            </div>
            <Button onClick={handleSeedQueue} disabled={seeding || generating || campaignBlocksNew || !scopedPlannerAvailable} variant="outline" className="gap-2 rounded">
              {seeding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
              1. Plan launch bank (server update required)
            </Button>
            {batchStatus?.campaign_id && !batchStatus?.planning_complete && campaignIsActive && (
              <Button onClick={handleContinuePlanning} disabled={seeding || generating} variant="outline" className="gap-2 rounded">
                {seeding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
                Continue queue planning
              </Button>
            )}
            <Button onClick={handleProcessBatch} disabled={generating || !campaignCanRun} variant="outline" className="gap-2 rounded">
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              2. Process Next Batch
            </Button>
            {campaignIsActive && (
              <Button onClick={() => handleCampaignAction("pause")} disabled={!!campaignAction || generating} variant="secondary" className="gap-2 rounded">
                {campaignAction === "pause" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pause className="h-4 w-4" />} Pause
              </Button>
            )}
            {campaignStatus === "paused" && (
              <Button onClick={() => handleCampaignAction("resume")} disabled={!!campaignAction} className="gap-2 rounded">
                {campaignAction === "resume" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />} Resume
              </Button>
            )}
            {(batchStatus?.queue_failed || 0) > 0 && campaignStatus !== "cancelled" && (
              <Button onClick={() => handleCampaignAction("retry-failed")} disabled={!!campaignAction || generating} variant="outline" className="gap-2 rounded">
                {campaignAction === "retry-failed" ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />} Retry failed
              </Button>
            )}
            {batchStatus?.campaign_id && !["completed", "cancelled"].includes(campaignStatus || "") && (
              <Button onClick={() => handleCampaignAction("cancel")} disabled={!!campaignAction || generating} variant="destructive" className="gap-2 rounded">
                {campaignAction === "cancel" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ban className="h-4 w-4" />} Cancel
              </Button>
            )}
            <Button onClick={() => refetchBatch()} variant="ghost" size="sm" className="gap-1 rounded">
              <RefreshCw className="h-3 w-3" /> Refresh
            </Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            The secured server worker runs every two minutes after deployment. You can close this page; planning and generation checkpoints are stored in the database.
          </p>
        </motion.div>

        {/* Stats per subject */}
        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-8">
          <div className="stem-card rounded-xl p-4 text-center">
            <Database className="mx-auto mb-2 h-5 w-5 text-primary" />
            <div className="text-2xl font-bold">{(dbCount || 0).toLocaleString()}</div>
            <div className="stem-label">Total</div>
          </div>
          {subjects.map((s) => (
            <div key={s.id} className="stem-card rounded-xl p-4 text-center">
              <span className="text-lg">{s.icon}</span>
              <div className="text-xl font-bold">{(subjectCounts?.[s.id] || 0).toLocaleString()}</div>
              <div className="stem-label">{s.name}</div>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Manual Generator */}
          <div className="stem-card rounded-xl p-6">
            <h3 className="mb-4 font-semibold">Manual Generate</h3>
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label className="text-sm">Subject</Label>
                  <select value={selectedSubject} onChange={(e) => { setSelectedSubject(e.target.value); setSelectedTopic(""); }}
                    className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-sm">
                    {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <Label className="text-sm">Topic</Label>
                  <select value={selectedTopic} onChange={(e) => setSelectedTopic(e.target.value)}
                    className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-sm">
                    <option value="">Select topic...</option>
                    {subjectInfo?.topics.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <Label className="text-sm">Subtopic (optional)</Label>
                <Input value={selectedSubtopic} onChange={(e) => setSelectedSubtopic(e.target.value)}
                  placeholder="e.g. SUVAT Equations" className="mt-1.5" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label className="text-sm">Curriculum</Label>
                  <select value={selectedCurriculum} onChange={(e) => setSelectedCurriculum(e.target.value)}
                    className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-sm">
                    {curricula.map((c) => <option key={c.id} value={c.id}>{c.country} {c.label}</option>)}
                  </select>
                </div>
                <div>
                  <Label className="text-sm">Question Type</Label>
                  <select value={selectedType} onChange={(e) => setSelectedType(e.target.value)}
                    className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-sm">
                    {questionTypes.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label className="text-sm">Difficulty (1-5)</Label>
                  <select value={selectedDifficulty} onChange={(e) => setSelectedDifficulty(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-md border bg-background px-3 py-2 text-sm">
                    {[1, 2, 3, 4, 5].map((d) => <option key={d} value={d}>Level {d}</option>)}
                  </select>
                </div>
                <div>
                  <Label className="text-sm">Count</Label>
                  <Input type="number" value={count} onChange={(e) => setCount(Number(e.target.value))}
                    min={1} max={20} className="mt-1.5" />
                </div>
              </div>
              <div>
                <Label className="text-sm">Boards</Label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {curriculumInfo?.boards.map((b) => (
                    <button key={b} onClick={() => setSelectedBoards((prev) =>
                      prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]
                    )}
                      className={`rounded-lg border px-3 py-1 text-xs font-medium transition-all ${
                        selectedBoards.includes(b)
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border text-muted-foreground"
                      }`}
                    >{b}</button>
                  ))}
                </div>
              </div>
              <Button onClick={handleGenerate} disabled={generating || !selectedTopic} className="gap-2 rounded">
                {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Generate {count} Questions
              </Button>
            </div>
          </div>

          {/* Generation Log */}
          <div className="stem-card rounded-xl p-6">
            <h3 className="mb-4 font-semibold">Generation Log</h3>
            <div className="h-[500px] overflow-y-auto rounded-lg bg-muted/50 p-4 font-mono text-xs">
              {log.length === 0 ? (
                <span className="text-muted-foreground">
                  Safe question publishing workflow:{"\n\n"}
                  1. Legacy campaigns cover all supported curricula. New bulk campaigns are disabled here until the server-side planner supports the launch scope.{"\n"}
                  2. Scheduled workers claim jobs atomically and generate draft questions{"\n"}
                  3. Duplicate and structural checks run before a draft enters review{"\n"}
                  4. Only approved questions become visible to learners{"\n\n"}
                  Each worker processes up to 3 jobs; progress is durable and safe to resume.
                </span>
              ) : (
                log.map((l, i) => (
                  <div key={i} className={`mb-1 ${l.includes("✅") || l.includes("🏆") ? "text-success" : l.includes("❌") ? "text-destructive" : l.includes("⏳") ? "text-warning" : "text-foreground"}`}>
                    {l}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
