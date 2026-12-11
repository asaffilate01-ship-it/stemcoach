import { supabase } from "@/integrations/supabase/client";
import { INSIGHT_LIMIT,insightWindow,validateInsightAttempts,buildLearningInsights } from "./learningInsights";
export async function loadLearningInsights(account:string,now=new Date(),signal?:AbortSignal){
  const w=insightWindow(now);
  let query=supabase.from("attempts").select("id,user_id,question_id,correct,created_at,time_taken_seconds",{count:"exact"})
    .eq("user_id",account).gte("created_at",w.start).lte("created_at",w.end)
    .order("created_at",{ascending:false}).order("id",{ascending:false}).limit(INSIGHT_LIMIT);
  if(signal)query=query.abortSignal(signal);
  const res=await query;
  if(res.error||res.count===null)throw new Error("Activity unavailable");
  const attempts=validateInsightAttempts(res.data,account,now,res.count);
  const ids=[...new Set(attempts.map(a=>a.question_id))];
  const metadata:unknown[]=[];
  let metadataUnavailable=false;
  for(let i=0;i<ids.length;i+=100){
    const chunk=ids.slice(i,i+100);
    let lookup=supabase.from("questions_safe").select("id,curriculum,subject,topic").in("id",chunk);
    if(signal)lookup=lookup.abortSignal(signal);
    const result=await lookup;
    if(signal?.aborted)throw new Error("Activity request cancelled");
    if(result.error||!Array.isArray(result.data)){metadataUnavailable=true;continue;}
    const allowed=new Set(chunk);
    metadata.push(...result.data.filter(row=>row.id&&allowed.has(row.id)));
  }
  return {...buildLearningInsights(attempts,metadata,res.count,now),metadataUnavailable};
}
