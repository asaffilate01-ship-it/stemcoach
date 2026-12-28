import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PartnerCoursePanel } from "@/components/learning/PartnerCoursePanel";
import { EDUCATION_SOURCES, educationConnectionsPath, readEducationSource } from "@/lib/partnerLearning";
import { BookOpen, Building2, Download, CalendarDays, RotateCcw, Target, Users, ArrowRight } from "lucide-react";
import { launchCurricula, launchSubjects } from "@/lib/launchDiscovery";
import { AppHeader } from "@/components/layout/AppHeader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useLearnerCurriculum } from "@/hooks/useLearnerCurriculum";
import { buildRevisionCoachHandoff } from "@/lib/revisionCoachHandoff";
import { useTranslation } from "react-i18next";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { supabase } from "@/integrations/supabase/client";
import {
  revisionPriorities, safeLearnerProgressDigest, parseEducationMastery, isSupportedRevisionEvidence, revisionIdentity,
  type MasteryEvidence,
} from "@/lib/educationBridge";
import {buildRevisionWeek} from "@/lib/revisionWeek";

type InstitutionMembership = {
  tenant_id: string;
  status: string;
  role: string;
  tenants: { name?: string; slug?: string } | { name?: string; slug?: string }[] | null;
};

export default function EducationConnections({ agendaOnly = false }: { agendaOnly?: boolean }) {
  const { user, loading } = useAuth();
  if (loading || !user) return <div className="min-h-screen bg-background"><AppHeader/><main id="main-content" role="status" className="mx-auto max-w-5xl px-4 py-8">Loading your learning records…</main></div>;
  return <EducationConnectionsWorkspace key={JSON.stringify([user.id,agendaOnly])} agendaOnly={agendaOnly} />;
}

function EducationConnectionsWorkspace({ agendaOnly }: { agendaOnly: boolean }) {
  const { t } = useTranslation();
  useDocumentTitle(agendaOnly ? t("nav.studyAgenda") : "School & Tuition Connections");
  const { user } = useAuth();
  const { curriculumId, loading: curriculumLoading, error: curriculumError } = useLearnerCurriculum();
  const [membership, setMembership] = useState<InstitutionMembership[]>([]);
  const [mastery, setMastery] = useState<MasteryEvidence[]>([]);
  const [params] = useSearchParams();
  const source = readEducationSource(params.get("source"));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [checkedAt, setCheckedAt] = useState(() => new Date());
  const [curriculumFilter, setCurriculumFilter] = useState("");
  const [dailyLimit, setDailyLimit] = useState(2);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    const load = async () => {
      try {
        // Both queries are authorised on the signed-in STEMCoach account only.
        // No SchoolDash/UniPathway API or credentials are contacted from the browser.
        const [members, progress] = await Promise.all([
          agendaOnly ? Promise.resolve({ data: [], error: null }) : supabase.from("tenant_members")
            .select("tenant_id, role, status, tenants(name,slug)")
            .eq("user_id", user.id).limit(30),
          (supabase.rpc as any)("get_learner_mastery_dashboard", { _curriculum: null }),
        ]);
        if (members.error) throw members.error;
        if (progress.error) throw progress.error;
        if (!cancelled) {
          setMembership((members.data || []) as unknown as InstitutionMembership[]);
          setMastery(parseEducationMastery(progress.data));
          setCheckedAt(new Date());
        }
      } catch {
        if (!cancelled) setError(agendaOnly ? "Your learning evidence could not be loaded. Please retry." : "Your institution or learning records could not be loaded. Please retry.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [user?.id, reload, agendaOnly]);

  const curriculumOptions = useMemo(() => launchCurricula.filter(item => mastery.some(row => isSupportedRevisionEvidence(row) && row.curriculum === item.id)), [mastery]);
  const selectedCurriculum = curriculumOptions.some(item=>item.id===curriculumFilter) ? curriculumFilter : "";
  const scope = useMemo(() => ({ curriculum: selectedCurriculum || undefined }), [selectedCurriculum]);
  const priorities = useMemo(() => revisionPriorities(mastery, checkedAt, 6, scope), [mastery, checkedAt, scope]);
  const digest = useMemo(() => safeLearnerProgressDigest(mastery, checkedAt), [mastery, checkedAt]);
  const revisionWeek = useMemo(() => buildRevisionWeek(mastery, checkedAt, dailyLimit, scope), [mastery, checkedAt, dailyLimit, scope]);
  const today = revisionWeek.dates[0];
  const curriculumLabel = (id: string) => launchCurricula.find(item=>item.id===id)?.label ?? id;
  const subjectLabel = (id: string) => launchSubjects.find(item=>item.id===id)?.name ?? id;
  const downloadOwnSummary = () => {
    // This local export is not an institution submission. The user chooses
    // whether to disclose it outside STEMCoach.
    const data = JSON.stringify(digest, null, 2);
    const href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = href;
    a.download = "stemcoach-my-learning-summary.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 0);
  };

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main id="main-content" className="container mx-auto max-w-5xl px-4 py-8">
        {agendaOnly ? <header className="mb-5 rounded-2xl border border-primary/20 bg-card p-4 sm:p-6"><p className="stem-label mb-2">{t("nav.studyAgenda")}</p><h1 className="stem-heading text-2xl sm:text-3xl">{t("nav.studyAgenda")}</h1><p className="mt-2 max-w-2xl text-sm text-muted-foreground">{t("agenda.intro")}</p><nav aria-label={t("agenda.tools")} className="mt-4 flex flex-wrap gap-2">{[{to:"/flashcards",label:t("nav.flashcards")},{to:"/my-classes",label:t("nav.myClasses")},{to:"/learning-plan",label:t("agenda.tuition")},{to:"/mastery",label:t("nav.mastery")},{to:"/education-connections",label:t("agenda.partners")}].map(item=><Button key={item.to} asChild variant="outline" className="min-h-11 whitespace-normal"><Link to={item.to}>{item.label}</Link></Button>)}</nav></header> : <><div className="mb-7">
          <div className="stem-label mb-2">Education connections</div>
          <h1 className="stem-heading text-3xl">Education connections</h1>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Connect with an approved school or tuition centre, then follow your own
            STEMCoach revision priorities. STEMCoach, UniPathway, Skillfinch and TrainDirekt are the intended student access routes.
            Verified course previews are not automatic sign-in, access grants or progress transfers. Course mapping alone does not grant STEMCoach subscription access.
          </p>
        </div>

        <nav aria-label="Filter reviewed course mappings" className="mb-4 flex flex-wrap gap-2">{EDUCATION_SOURCES.map(item => <Link key={item.id} to={educationConnectionsPath(item.id)} aria-current={source===item.id?"page":undefined} className={"inline-flex min-h-11 items-center rounded-xl border px-3 py-2 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring "+(source===item.id?"border-primary bg-primary/10 text-primary":"bg-card hover:bg-muted")}>{item.id==="standalone"?"All partner mappings":item.name}</Link>)}</nav>
        <PartnerCoursePanel source={source}/></> }
        {loading && <p role="status" className="py-6 text-sm text-muted-foreground">Loading your learning records…</p>}
        {agendaOnly && <Button asChild className="mb-4 min-h-12"><Link to="/today">{t("today.open",{defaultValue:"Open today’s lesson"})}</Link></Button>}
        {error && (
          <div role="alert" className="mb-5 rounded-xl border border-destructive/30 p-4">
            <p className="mb-3 text-sm">{error}</p>
            <Button onClick={() => setReload((v) => v + 1)} variant="outline" className="gap-2">
              <RotateCcw className="h-4 w-4" /> Retry
            </Button>
          </div>
        )}

        {!loading && !error && (
          <>
            <section aria-labelledby="revision-agenda-title" className="mb-6 min-w-0 rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="stem-label mb-1">Your study agenda</p><h2 id="revision-agenda-title" className="text-xl font-semibold">Today’s revision</h2><p className="mt-1 text-sm text-muted-foreground">Based on your own saved evidence. These suggestions do not change assignments or grades.</p></div><Button type="button" variant="outline" className="min-h-11 gap-2" onClick={()=>setReload(v=>v+1)}><RotateCcw aria-hidden="true" className="h-4 w-4"/>Refresh evidence</Button></div>
              <div className="my-4 grid gap-3 sm:grid-cols-2"><label className="block text-sm font-medium">Curriculum<select value={selectedCurriculum} onChange={event=>setCurriculumFilter(event.target.value)} className="mt-1 min-h-11 w-full rounded-xl border bg-background px-3 text-sm"><option value="">All supported curricula</option>{curriculumOptions.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label><label className="block text-sm font-medium">Daily study time<select value={dailyLimit} onChange={event=>setDailyLimit(Number(event.target.value))} className="mt-1 min-h-11 w-full rounded-xl border bg-background px-3 text-sm">{[1,2,3,4].map(n=><option key={n} value={n}>{n*15} minutes · up to {n} tasks</option>)}</select></label></div>
              <p className="mb-3 text-xs text-muted-foreground">Checked {checkedAt.toLocaleString()} · recommendations use a bounded sample of up to 500 mastery records. {!agendaOnly && "Partner filters above only filter course mappings, not your study evidence."}</p>
              <p className="mb-3 text-xs text-muted-foreground">{t("agenda.coachNotice")}</p>
              {today.tasks.length ? <><div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium"><span>{today.tasks.length} suggested activities</span><span>About {today.minutes} minutes</span></div><ul className="grid gap-2 md:grid-cols-2">{today.tasks.map(task=>{const handoff = !curriculumLoading && !curriculumError ? buildRevisionCoachHandoff(user?.id,task.subject,task.curriculum,task.topic,curriculumId) : null;return <li key={task.id} className="min-w-0 rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">{curriculumLabel(task.curriculum)} · {subjectLabel(task.subject)}</p><h3 className="mt-1 break-words font-semibold">{task.topic}</h3><p className="mt-1 text-sm text-muted-foreground">{task.reason==="due"?"Review due":"Build confidence"} · {task.estimatedMinutes} min</p><Button asChild className="mt-3 min-h-11 w-full gap-2 whitespace-normal"><Link to={task.practicePath}>Practise topic <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0"/></Link></Button>{handoff&&<Button asChild variant="outline" className="mt-2 min-h-11 w-full whitespace-normal"><Link to={handoff.path} state={handoff.state}>{t("agenda.askCoach")}</Link></Button>}</li>;})}</ul></> : <div className="rounded-xl border bg-card p-4"><p className="text-sm text-muted-foreground">No supported revision topics in this selection yet. Start a practice activity to build your learning evidence.</p><Button asChild variant="outline" className="mt-3 min-h-11"><Link to="/subjects">Browse subjects</Link></Button></div>}
            </section>
            {!agendaOnly && <section className="stem-card mb-6 rounded-2xl p-5">
              <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold"><Building2 className="h-5 w-5 text-primary" /> My institutions</h2>
              <p className="mb-4 text-xs text-muted-foreground">
                A code or visit from another platform never approves school membership.
                Only your STEMCoach institution administrator can approve a request.
              </p>
              {membership.length ? (
                <ul className="mb-4 space-y-2">
                  {membership.map((member) => {
                    const tenant = Array.isArray(member.tenants) ? member.tenants[0] : member.tenants;
                    return (
                      <li key={member.tenant_id} className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3 text-sm">
                        <span className="font-medium">{tenant?.name || "Institution"}</span>
                        <span className="text-xs text-muted-foreground">{member.role} · {member.status}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mb-4 text-sm text-muted-foreground">No institution membership has been found for this account.</p>
              )}
              <Button asChild variant="outline" className="gap-2">
                <Link to="/join-institution"><Users className="h-4 w-4" /> Request institution access</Link>
              </Button>
            </section>}

            <section className="stem-card mb-6 rounded-2xl p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-lg font-semibold"><Target className="h-5 w-5 text-primary" /> Your revision focus</h2>
                  <p className="text-xs text-muted-foreground">Calculated from your own saved mastery records, not generated grades.</p>
                </div>
                <Button asChild size="sm" variant="outline"><Link to="/mastery">View mastery dashboard</Link></Button>
              </div>
              {priorities.length ? (
                <ul className="grid gap-2 md:grid-cols-2">
                  {priorities.map((p) => (
                    <li key={revisionIdentity(p)} className="rounded-xl border border-border p-3">
                      <div className="text-sm font-semibold">{subjectLabel(p.subject)} · {p.topic}</div>
                      <p className="my-1 text-xs text-muted-foreground">
                        {curriculumLabel(p.curriculum)} · {p.mastery}% mastery · {p.attempts} attempts · {p.due ? "Due for review" : "Focus practice"}
                      </p>
                      <Link className="text-sm font-medium text-primary hover:underline" to={p.practicePath}>
                        Practise this topic →
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex flex-col items-start gap-3">
                  <p className="text-sm text-muted-foreground">Complete a diagnostic or practice session to start a personalised revision plan.</p>
                  <Button asChild><Link to="/subjects"><BookOpen className="mr-2 h-4 w-4" /> Browse subjects</Link></Button>
                </div>
              )}
            </section>

            <section className="stem-card mb-6 rounded-2xl p-5">
              <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold"><CalendarDays className="h-5 w-5 text-primary" /> Your 7-day study plan</h2>
              <p className="mb-4 text-sm text-muted-foreground">Suggested revision from your own recorded progress. This is not official assigned homework or a completed attendance record.</p>
              <p className="mb-3 text-sm font-medium">{revisionWeek.totalTopics} distinct topics planned · about {revisionWeek.estimatedMinutes} minutes this week{revisionWeek.remainingTopics > 0 ? ` · ${revisionWeek.remainingTopics} additional topics not scheduled` : ""}</p>
              {revisionWeek.totalTopics === 0 ? (
                <p className="text-sm text-muted-foreground">Practise a topic to generate your first weekly plan.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {revisionWeek.dates.map(day => (
                    <div key={day.date} className="rounded-xl border border-border p-3">
                      <h3 className="text-sm font-semibold">{new Date(day.date+"T12:00:00Z").toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"})}</h3>
                      <p className="mb-2 text-xs text-muted-foreground">{day.tasks.length ? day.tasks.length+" suggested tasks · about "+day.minutes+" min" : "Open study day"}</p>
                      {day.tasks.map(task => (
                        <div key={task.id} className="mb-2 text-sm">
                          <Link className="font-medium text-primary hover:underline" to={task.practicePath}>{subjectLabel(task.subject)}: {task.topic}</Link>
                          <p className="text-xs text-muted-foreground">{curriculumLabel(task.curriculum)} · {task.reason === "follow-up" ? "Spaced repeat" : task.reason === "due" ? "Due for review" : "Build confidence"}</p>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-3 text-xs text-muted-foreground">Refresh the evidence to recalculate. The plan is not sent to a school or AI provider. Your private export below covers all sampled records, not just the selected curriculum.</p>
            </section>

            <section className="stem-card rounded-2xl p-5">
              <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold"><Download className="h-5 w-5 text-primary" /> My private progress summary</h2>
              <p className="mb-3 text-sm text-muted-foreground">
                {digest.topicsReviewed} topics across {digest.subjects.length} subject and curriculum combinations.
                The downloadable summary contains only subject-level learning counts and averages.
                It excludes your name, account ID, school, exact topic names, conversations and answers.
              </p>
              <Button onClick={downloadOwnSummary} disabled={digest.subjects.length === 0} className="gap-2">
                <Download className="h-4 w-4" /> Download my summary
              </Button>
              <p className="mt-3 text-xs text-muted-foreground">
                Downloading does not send it to another education platform.
                Automatic progress sharing requires a separately verified connection and consent.
              </p>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
