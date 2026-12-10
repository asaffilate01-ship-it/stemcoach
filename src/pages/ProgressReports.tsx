import { useEffect,useState } from "react";
import { Link } from "react-router-dom";
import { AppHeader } from "@/components/layout/AppHeader";
import { useAuth } from "@/hooks/useAuth";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { Button } from "@/components/ui/button";
import { BookOpen,CalendarDays,Clock,Download,TrendingUp } from "lucide-react";
import { loadProgressReport } from "@/lib/loadProgressReport";
import { progressReportCsv,ReportTooLarge,type ProgressReport,type ReportPeriod } from "@/lib/progressReport";

type Snapshot={key:string;status:"ready";report:ProgressReport}|{key:string;status:"error";tooLarge:boolean};

export default function ProgressReports(){
  useDocumentTitle("Progress reports");
  const {user,loading}=useAuth();
  return <div className="min-h-screen bg-background"><AppHeader/>{loading||!user?<main id="main-content" className="mx-auto max-w-5xl p-5" role="status">Checking your account…</main>:<ReportWorkspace key={user.id} accountId={user.id}/>}</div>;
}
function ReportWorkspace({accountId}:{accountId:string}){
  const [period,setPeriod]=useState<ReportPeriod>("month");
  const [reload,setReload]=useState(0);
  const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
  const [visibleDays,setVisibleDays]=useState(14);
  const key=JSON.stringify([accountId,period,reload]);
  useEffect(()=>{
    const controller=new AbortController();
    let active=true;
    void loadProgressReport(accountId,period,new Date(),controller.signal).then(report=>{
      if(active)setSnapshot({key,status:"ready",report});
    }).catch(error=>{
      if(active)setSnapshot({key,status:"error",tooLarge:error instanceof ReportTooLarge});
    });
    return ()=>{active=false;controller.abort();};
  },[accountId,period,key]);
  const current=snapshot?.key===key?snapshot:null;
  const report=current?.status==="ready"?current.report:null;
  const download=()=>{
    if(!report)return;
    const href=URL.createObjectURL(new Blob([progressReportCsv(report,period)],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a");a.href=href;a.download="stemcoach-learning-report-"+period+".csv";a.click();
    setTimeout(()=>URL.revokeObjectURL(href),0);
  };
  return <main id="main-content" className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6 md:py-10">
    <header className="rounded-2xl border bg-card p-5 sm:p-7">
      <p className="stem-label">Learning evidence</p>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3"><div><h1 className="stem-heading text-2xl sm:text-3xl">Your progress report</h1><p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Recorded practice and logged study time for your account. This is formative learning activity, not an official qualification grade.</p></div><Button variant="outline" className="min-h-11 gap-2" disabled={!report} onClick={download}><Download className="h-4 w-4" aria-hidden="true"/>Export CSV</Button></div>
      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Report period">{(["week","month","all"] as const).map(p=><Button key={p} type="button" variant={period===p?"default":"outline"} aria-pressed={period===p} className="min-h-11" onClick={()=>{setPeriod(p);setVisibleDays(14);}}>{p==="week"?"7 days":p==="month"?"30 days":"All time"}</Button>)}</div>
      <p className="mt-2 text-xs text-muted-foreground">Periods use your device’s local calendar, including today. Account rewards are shown separately.</p>
    </header>
    {!current?<section role="status" className="rounded-xl border bg-card p-6">Loading your recorded activity…</section>:current.status==="error"?<section className="rounded-xl border bg-card p-6"><h2 role="alert" className="font-semibold">{current.tooLarge?"This period contains too many records for a complete browser report.":"Your learning records could not be verified."}</h2><p className="mt-2 text-sm text-muted-foreground">{current.tooLarge?"Select a shorter period. An incomplete total has not been displayed.":"No report or export is available until the records have been loaded successfully."}</p><Button className="mt-4 min-h-11" onClick={()=>setReload(n=>n+1)}>Retry</Button></section>:report&&<>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[{label:"Recorded attempts",value:report.attempts.toLocaleString(),icon:BookOpen},{label:"Recorded accuracy",value:report.accuracy===null?"—":report.accuracy+"%",icon:TrendingUp},{label:"Logged study time",value:report.studyMinutes+" min",icon:Clock},{label:"Active days",value:String(report.activeDays),icon:CalendarDays}].map(item=><section key={item.label} className="min-w-0 rounded-xl border bg-card p-4"><item.icon aria-hidden="true" className="mb-2 h-5 w-5 text-primary"/><p className="text-sm text-muted-foreground">{item.label}</p><p className="mt-1 break-words text-xl font-semibold tabular-nums">{item.value}</p></section>)}
      </div>
      <p className="text-xs text-muted-foreground">Checked {new Date(report.asOf).toLocaleString()}. Accuracy is unavailable when there are no recorded attempts. Study time includes logged minutes only.</p>
      {report.stats&&<section className="rounded-xl border bg-card p-5"><h2 className="font-semibold">Account rewards · all time</h2><dl className="mt-3 grid grid-cols-3 gap-3 text-sm">{[["XP",report.stats.xp],["Level",report.stats.level],["Current streak",report.stats.streak]].map(([label,value])=><div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="font-semibold tabular-nums">{value}</dd></div>)}</dl></section>}
      <section className="rounded-xl border bg-card p-4 sm:p-5">
        <h2 className="text-lg font-semibold">Daily activity</h2>
        {report.days.length===0?<div className="py-6"><p className="text-sm text-muted-foreground">No recorded activity in this period. Start a lesson or revision session to build your learning record.</p><Button asChild className="mt-4 min-h-11"><Link to="/subjects">Browse subjects</Link></Button></div>:<>
          <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[32rem] text-sm"><caption className="sr-only">Recorded daily practice and logged study minutes</caption><thead><tr className="border-b text-left text-muted-foreground"><th scope="col" className="p-2">Date</th><th scope="col" className="p-2 text-right">Attempts</th><th scope="col" className="p-2 text-right">Correct</th><th scope="col" className="p-2 text-right">Accuracy</th><th scope="col" className="p-2 text-right">Minutes</th></tr></thead><tbody>{report.days.slice(0,visibleDays).map(d=><tr key={d.date} className="border-b last:border-0"><th scope="row" className="whitespace-nowrap p-2 text-left font-medium">{d.date}</th><td className="p-2 text-right tabular-nums">{d.attempts}</td><td className="p-2 text-right tabular-nums">{d.correct}</td><td className="p-2 text-right tabular-nums">{d.attempts?Math.round(d.correct/d.attempts*100)+"%":"—"}</td><td className="p-2 text-right tabular-nums">{d.studyMinutes??"—"}</td></tr>)}</tbody></table></div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">Showing {Math.min(visibleDays,report.days.length)} of {report.days.length} recorded days. A dash indicates no recorded value.</p>{visibleDays<report.days.length&&<Button variant="outline" className="min-h-11" onClick={()=>setVisibleDays(n=>n+14)}>Show more days</Button>}</div>
        </>}
      </section>
      <div className="flex flex-wrap gap-2"><Button asChild variant="outline" className="min-h-11"><Link to="/study-agenda">Study agenda</Link></Button><Button asChild variant="outline" className="min-h-11"><Link to="/study-planner">Study planner</Link></Button></div>
    </>}
  </main>;
}
