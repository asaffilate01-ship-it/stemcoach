import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Building2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { courseMatchesSource, parsePartnerCourses, partnerPracticePath, partnerProductName, type EducationSource, type PartnerCourse } from "@/lib/partnerLearning";

export function PartnerCoursePanel({source}: {source: EducationSource}) {
  const [courses,setCourses] = useState<PartnerCourse[]>([]);
  const [status,setStatus] = useState<"loading"|"ready"|"unavailable">("loading");
  const [retry,setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setStatus("loading");
    setCourses([]);
    void (async () => {
      try {
        const {data,error} = await (supabase.rpc as any)("get_my_partner_course_preview");
        if (error) throw error;
        const rows = parsePartnerCourses(data);
        if (active) {setCourses(rows); setStatus("ready");}
      } catch {
        if (active) setStatus("unavailable");
      }
    })();
    return () => {active=false;};
  },[retry]);
  const visible = courses.filter(course => courseMatchesSource(course,source) && Date.parse(course.valid_until)>Date.now());
  return <section aria-labelledby="partner-course-title" className="mb-6 min-w-0 rounded-2xl border bg-card p-4 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0"><h2 id="partner-course-title" className="flex items-center gap-2 text-lg font-semibold"><Building2 aria-hidden="true" className="h-5 w-5 shrink-0 text-primary"/>Reviewed partner courses</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Mappings are read from your signed-in account. A reviewed mapping is not a sponsored-seat activation or a subscription entitlement.</p></div>
      <Button type="button" variant="outline" className="min-h-11 gap-2" disabled={status==="loading"} onClick={()=>setRetry(x=>x+1)}><RotateCcw aria-hidden="true" className="h-4 w-4"/>Refresh mappings</Button>
    </div>
    {status==="loading" ? <p role="status" className="mt-4 text-sm text-muted-foreground">Checking your course mappings…</p> : status==="unavailable" ? <p role="alert" className="mt-4 text-sm text-muted-foreground">Partner verification is unavailable. You can still use standalone learning tools with your existing access.</p> : visible.length===0 ? <p className="mt-4 text-sm text-muted-foreground">No current reviewed course mapping found for this selection. Ask your institution to verify your account.</p> :
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">{visible.map((course,index)=>{
        const path=partnerPracticePath(course);
        return <li key={course.source_product+":"+course.curriculum+":"+course.subject+":"+index} className="flex min-w-0 flex-col rounded-xl border p-4">
          <p className="text-xs font-semibold text-primary">{partnerProductName(course.source_product)}</p><h3 className="mt-1 break-words font-semibold">{course.institution_name}</h3><p className="mt-1 break-words text-sm">{course.subject} · {course.curriculum}</p>
          <p className="mt-2 text-xs text-muted-foreground">Reviewed mapping · valid until {new Date(course.valid_until).toLocaleDateString()}</p>
          {path ? <Button asChild variant="outline" className="mt-3 min-h-11 gap-2 whitespace-normal"><Link to={path}><BookOpen aria-hidden="true" className="h-4 w-4 shrink-0"/>Open mapped subject practice</Link></Button> : <p className="mt-3 text-xs text-muted-foreground">This mapping is outside the currently supported practice catalogue.</p>}
        </li>;
      })}</ul>}
    <p className="mt-4 text-xs text-muted-foreground">Practice access is checked separately. No course records or progress are sent to your partner by opening this panel.</p>
  </section>;
}
