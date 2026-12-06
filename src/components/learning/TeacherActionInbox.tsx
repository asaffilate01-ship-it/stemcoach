import { useState } from "react";
import { ArrowRight, ClipboardCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { TriageItem, TriageReason } from "@/lib/teacherTriage";

const copy={
 en:{title:"Teaching action inbox",description:"Review suggested follow-ups from returned class results. Nothing is automatically assigned, sent or graded.",all:"All suggestions",overdue:"Past deadline",review:"Review understanding",check:"Verify records",none:"No follow-up suggestions in the returned records. This is not proof that all learners have completed their work.",incomplete:"Incomplete returned records",low:"Valid scores below 60%",scored:"Valid completed scores",unverified:"Records needing verification",returned:"Returned learner records",open:"Open assignment report",note:"The 60% threshold is a formative review prompt, not a grade boundary or a prediction. Missing or duplicate evidence is not treated as a zero mark.",more:"Show more",less:"Show fewer",follow:"Check the current assignment with the class before contacting learners.",support:"Consider reviewing the topic or offering additional practice.",verify:"Inspect the source report before relying on these results."},
 de:{title:"Unterrichtsaufgaben",description:"Prüfe Vorschläge aus den zurückgegebenen Klassenergebnissen. Nichts wird automatisch zugewiesen, gesendet oder bewertet.",all:"Alle Vorschläge",overdue:"Frist verstrichen",review:"Verständnis prüfen",check:"Daten prüfen",none:"Keine Folgeaufgaben in den zurückgegebenen Daten. Dies belegt nicht, dass alle Lernenden fertig sind.",incomplete:"Unvollständige Datensätze",low:"Gültige Ergebnisse unter 60 %",scored:"Gültige abgeschlossene Ergebnisse",unverified:"Zu prüfende Datensätze",returned:"Zurückgegebene Lerndatensätze",open:"Aufgabenbericht öffnen",note:"60 % ist ein Hinweis zur Lernförderung, keine Notengrenze oder Prognose. Fehlende oder doppelte Daten gelten nicht als null Punkte.",more:"Mehr anzeigen",less:"Weniger anzeigen",follow:"Prüfe die aktuelle Aufgabe mit der Klasse, bevor du Lernende kontaktierst.",support:"Wiederhole das Thema oder biete zusätzliche Übungen an.",verify:"Prüfe den Originalbericht, bevor du die Ergebnisse verwendest."}
};
export function TeacherActionInbox({items,language,onOpen}:{items:readonly TriageItem[];language:"en"|"de";onOpen:(item:TriageItem)=>void}){
 const c=copy[language];
 const [filter,setFilter]=useState<TriageReason|"all">("all");
 const [expanded,setExpanded]=useState(false);
 const visible=items.filter(item=>filter==="all"||item.reason===filter);
 return <section aria-labelledby="teacher-action-inbox" className="mt-5 min-w-0 rounded-2xl border bg-card p-4 sm:p-6">
   <h2 id="teacher-action-inbox" className="flex items-center gap-2 text-lg font-semibold"><ClipboardCheck aria-hidden="true" className="h-5 w-5 shrink-0 text-primary"/>{c.title}</h2>
   <p className="mt-2 text-sm text-muted-foreground">{c.description}</p>
   <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={c.title}>{(["all","overdue","review","check"] as const).map(value=><Button type="button" key={value} variant={filter===value?"default":"outline"} aria-pressed={filter===value} className="min-h-11 whitespace-normal rounded-xl" onClick={()=>{setFilter(value);setExpanded(false);}}>{c[value]} ({items.filter(item=>value==="all"||item.reason===value).length})</Button>)}</div>
   {!visible.length?<p role="status" className="mt-4 rounded-xl border bg-muted/20 p-4 text-sm">{c.none}</p>:<ul className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{visible.slice(0,expanded?visible.length:6).map(item=><li key={item.assignmentId} className="flex min-w-0 flex-col rounded-xl border p-4">
     <p className="text-xs font-semibold text-primary">{c[item.reason]}</p><h3 className="mt-2 break-words font-semibold">{item.title}</h3><p className="text-xs break-words text-muted-foreground">{item.className}{item.dueAt?" · "+new Date(item.dueAt).toLocaleDateString(language==="de"?"de-DE":"en-GB"):""}</p>
     <dl className="mt-3 space-y-1 text-xs"><div className="flex justify-between gap-2"><dt>{c.returned}</dt><dd className="font-semibold">{item.returned}</dd></div><div className="flex justify-between gap-2"><dt>{c.incomplete}</dt><dd className="font-semibold">{item.incomplete}</dd></div><div className="flex justify-between gap-2"><dt>{c.low}</dt><dd className="font-semibold">{item.scored>0?item.lowScores+"/"+item.scored:"—"}</dd></div>{item.unverified>0&&<div className="flex justify-between gap-2"><dt>{c.unverified}</dt><dd className="font-semibold">{item.unverified}</dd></div>}</dl>
     <p className="my-3 flex-1 text-sm text-muted-foreground">{item.reason==="overdue"?c.follow:item.reason==="check"?c.verify:c.support}</p>
     <Button variant="outline" type="button" className="min-h-11 w-full gap-2 whitespace-normal" onClick={()=>onOpen(item)}>{c.open}<ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0"/></Button>
   </li>)}</ul>}
   {visible.length>6&&<Button type="button" className="mt-3 min-h-11" variant="ghost" onClick={()=>setExpanded(v=>!v)}>{expanded?c.less:c.more}</Button>}
   <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{c.note}</p>
 </section>;
}
