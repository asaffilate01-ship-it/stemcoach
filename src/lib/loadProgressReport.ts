import { supabase } from "@/integrations/supabase/client";
import { buildProgressReport,readCompleteReportRows,reportWindow,type ReportPeriod } from "./progressReport";

export async function loadProgressReport(accountId:string,period:ReportPeriod,now=new Date(),signal?:AbortSignal){
  const window=reportWindow(period,now);
  const [attempts,goals,stats]=await Promise.all([
    readCompleteReportRows((first,last)=>{
      let query=supabase.from("attempts").select("id,user_id,correct,created_at",{count:"exact"}).eq("user_id",accountId).lte("created_at",window.end);
      if(window.start)query=query.gte("created_at",window.start);
      const page=query.order("created_at",{ascending:false}).order("id",{ascending:false}).range(first,last);
      return signal?page.abortSignal(signal):page;
    }),
    readCompleteReportRows((first,last)=>{
      let query=supabase.from("study_goals").select("user_id,date,completed_minutes",{count:"exact"}).eq("user_id",accountId).lte("date",window.endDate);
      if(window.startDate)query=query.gte("date",window.startDate);
      const page=query.order("date",{ascending:false}).range(first,last);
      return signal?page.abortSignal(signal):page;
    }),
    supabase.from("user_stats").select("user_id,xp,level,streak").eq("user_id",accountId).maybeSingle(),
  ]);
  if(stats.error)throw new Error("Account statistics unavailable");
  return buildProgressReport(accountId,window,attempts,goals,stats.data);
}
