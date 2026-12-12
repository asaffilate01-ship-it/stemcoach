import {useState} from "react";
import {Link} from "react-router-dom";
import {BarChart3,BookOpen,Target,TrendingUp} from "lucide-react";
import {useTranslation} from "react-i18next";
import {AppHeader} from "@/components/layout/AppHeader";
import {Button} from "@/components/ui/button";
import {useAuth} from "@/hooks/useAuth";
import {useDocumentTitle} from "@/hooks/useDocumentTitle";
import {useLearningInsights} from "@/hooks/useLearningInsights";
import {isLaunchCurriculum,isLaunchSubject,launchCurricula,launchSubjects} from "@/lib/launchDiscovery";
import {masteryPracticePath} from "@/lib/masteryRevision";
import {validPracticeTopic} from "@/lib/launchPractice";
import {INSIGHT_LIMIT,type InsightTopic} from "@/lib/learningInsights";

export default function Analytics(){
  const {t}=useTranslation(),{user,loading}=useAuth();
  useDocumentTitle(t("analytics.title"));
  return <div className="min-h-screen bg-background"><AppHeader/>{loading||!user?<main id="main-content" className="mx-auto max-w-6xl p-5" role="status">{t("common.loading")}</main>:<InsightsWorkspace key={user.id} account={user.id}/>}</div>;
}
function InsightsWorkspace({account}:{account:string}){
  const {t,i18n}=useTranslation();
  const {data,loading,error,retry}=useLearningInsights(account);
  const [curriculum,setCurriculum]=useState("");
  const [subject,setSubject]=useState("");
  const [visible,setVisible]=useState(12);
  const locale=i18n.resolvedLanguage||i18n.language||"en";
  const number=(n:number)=>n.toLocaleString(locale);
  const pct=(n:number|null)=>n===null?"—":n+"%";
  const curriculumName=(id:string)=>launchCurricula.find(c=>c.id===id)?.label??id;
  const subjectName=(id:string)=>launchSubjects.find(s=>s.id===id)?.name??id;
  const curricula=[...new Set(data?.topics.map(r=>r.curriculum)??[])].sort();
  const activeCurriculum=curricula.includes(curriculum)?curriculum:"";
  const subjects=[...new Set(data?.topics.filter(r=>!activeCurriculum||r.curriculum===activeCurriculum).map(r=>r.subject)??[])].sort();
  const activeSubject=subjects.includes(subject)?subject:"";
  const rows=data?.topics.filter(r=>(!activeCurriculum||r.curriculum===activeCurriculum)&&(!activeSubject||r.subject===activeSubject))??[];
  const focus=rows.filter(r=>r.attempts>=3&&r.accuracy<60).slice(0,4);
  const practice=(r:InsightTopic)=>isLaunchCurriculum(r.curriculum)&&isLaunchSubject(r.subject)&&validPracticeTopic(r.topic)?masteryPracticePath(r.subject,r.curriculum,r.topic):null;
  return <main id="main-content" className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:py-10">
    <header className="rounded-2xl border bg-card p-5 sm:p-7">
      <p className="stem-label flex items-center gap-2"><BarChart3 aria-hidden="true" className="h-4 w-4"/>{t("analytics.label")}</p>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4"><div className="max-w-2xl"><h1 className="stem-heading text-2xl sm:text-3xl">{t("analytics.title")}</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">{t("analytics.insightsIntro",{limit:INSIGHT_LIMIT})}</p></div><div className="flex flex-wrap gap-2"><Button asChild variant="outline" className="min-h-11"><Link to="/progress-report">{t("nav.progressReports")}</Link></Button><Button variant="outline" className="min-h-11" disabled={loading} onClick={retry}>{t("common.retry")}</Button></div></div>
    </header>
    {loading?<section role="status" className="rounded-xl border bg-card p-6">{t("common.loading")}</section>:error||!data?<section className="rounded-xl border bg-card p-6"><h2 role="alert" className="font-semibold">{t("analytics.insightsUnavailable")}</h2><Button className="mt-4 min-h-11" onClick={retry}>{t("common.retry")}</Button></section>:<>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[{label:t("analytics.insightsSample"),value:number(data.sample),icon:BookOpen},{label:t("analytics.accuracyLabel"),value:pct(data.accuracy),icon:TrendingUp},{label:t("analytics.insightsWindowTotal"),value:number(data.total),icon:BarChart3},{label:t("analytics.insightsMapped"),value:number(data.sample-data.missing),icon:Target}].map(item=><section key={item.label} className="min-w-0 rounded-xl border bg-card p-4"><item.icon aria-hidden="true" className="mb-2 h-5 w-5 text-primary"/><p className="text-sm text-muted-foreground">{item.label}</p><p className="mt-1 break-words text-2xl font-semibold tabular-nums">{item.value}</p></section>)}
      </div>
      <p className="text-xs text-muted-foreground">{t("analytics.insightsChecked",{date:new Date(data.asOf).toLocaleString(locale)})} {data.sample<data.total?t("analytics.insightsCapped"):""}</p>
      {data.missing>0&&<p role="status" className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">{t("analytics.insightsMissing",{count:data.missing})}</p>}
      {data.sample===0?<section className="rounded-2xl border bg-card p-6"><h2 className="font-semibold">{t("analytics.noData")}</h2><p className="mt-2 text-sm text-muted-foreground">{t("analytics.noDataDesc")}</p><Button asChild className="mt-4 min-h-11"><Link to="/subjects">{t("nav.subjects")}</Link></Button></section>:<>
        <section className="rounded-2xl border bg-card p-5"><h2 className="text-lg font-semibold">{t("analytics.weeklyTrend")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("analytics.insightsWeeklyScope")}</p><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{data.weeks.map(w=><div className="rounded-xl border p-3" key={w.start}><p className="text-xs text-muted-foreground">{w.start} – {w.end}</p><p className="mt-2 text-xl font-semibold tabular-nums">{pct(w.accuracy)}</p><div aria-hidden="true" className="mt-2 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{width:(w.accuracy??0)+"%"}}/></div><p className="mt-2 text-sm text-muted-foreground">{number(w.correct)}/{number(w.attempts)} {t("analytics.correct")}</p></div>)}</div></section>
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="text-lg font-semibold">{t("analytics.topics")}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2"><div><label className="text-sm font-medium" htmlFor="insight-curriculum">{t("analytics.insightsCurriculum")}</label><select id="insight-curriculum" className="mt-2 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm" value={activeCurriculum} onChange={e=>{setCurriculum(e.target.value);setSubject("");setVisible(12);}}><option value="">{t("analytics.insightsAll")}</option>{curricula.map(id=><option key={id} value={id}>{curriculumName(id)}</option>)}</select></div><div><label className="text-sm font-medium" htmlFor="insight-subject">{t("analytics.bySubject")}</label><select id="insight-subject" className="mt-2 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm" value={activeSubject} onChange={e=>{setSubject(e.target.value);setVisible(12);}}><option value="">{t("analytics.insightsAll")}</option>{subjects.map(id=><option key={id} value={id}>{subjectName(id)}</option>)}</select></div></div>
          <h3 className="mt-6 font-semibold">{t("analytics.focusAreas")}</h3><p className="mt-1 text-xs text-muted-foreground">{t("analytics.insightsFocusRule")}</p>
          {focus.length===0?<p className="mt-3 text-sm text-muted-foreground">{t("analytics.insightsNoFocus")}</p>:<div className="mt-3 grid gap-3 md:grid-cols-2">{focus.map(r=>{const path=practice(r);return <article className="rounded-xl border p-4" key={JSON.stringify([r.curriculum,r.subject,r.topic])}><p className="break-words text-xs text-muted-foreground">{curriculumName(r.curriculum)} · {subjectName(r.subject)}</p><h4 className="mt-1 break-words font-semibold">{r.topic}</h4><p className="mt-2 text-sm tabular-nums">{r.accuracy}% · {r.correct}/{r.attempts} {t("analytics.correct")}</p>{path&&<Button asChild variant="outline" className="mt-3 min-h-11 whitespace-normal"><Link to={path}>{t("analytics.insightsPractice")}</Link></Button>}</article>;})}</div>}
          <div className="mt-6 overflow-x-auto"><table className="w-full min-w-[35rem] text-sm"><caption className="sr-only">{t("analytics.topics")}</caption><thead><tr className="border-b text-left text-muted-foreground"><th scope="col" className="p-2">{t("analytics.topics")}</th><th scope="col" className="p-2 text-right">{t("analytics.attempts")}</th><th scope="col" className="p-2 text-right">{t("analytics.accuracyLabel")}</th><th scope="col" className="p-2 text-right">{t("analytics.insightsTime")}</th></tr></thead><tbody>{rows.slice(0,visible).map(r=><tr className="border-b last:border-0" key={JSON.stringify([r.curriculum,r.subject,r.topic])}><th scope="row" className="max-w-xs break-words p-2 text-left font-medium">{r.topic}<span className="block text-xs font-normal text-muted-foreground">{curriculumName(r.curriculum)} · {subjectName(r.subject)}</span></th><td className="p-2 text-right tabular-nums">{number(r.attempts)}</td><td className="p-2 text-right tabular-nums">{r.accuracy}%</td><td className="p-2 text-right tabular-nums">{r.averageSeconds===null?"—":number(r.averageSeconds)+"s"}</td></tr>)}</tbody></table></div>
          {rows.length===0&&<p className="mt-3 text-sm text-muted-foreground">{t("analytics.insightsNoMapped")}</p>}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{t("analytics.insightsShowing",{shown:Math.min(rows.length,visible),total:rows.length})}</span>{rows.length>visible&&<Button variant="outline" className="min-h-11" onClick={()=>setVisible(v=>v+12)}>{t("analytics.insightsMore")}</Button>}</div>
        </section>
      </>}
    </>}
  </main>;
}
