import {useCallback,useEffect,useState} from "react";
import {loadLearningInsights} from "@/lib/loadLearningInsights";
type Snapshot={account:string;revision:number;data:Awaited<ReturnType<typeof loadLearningInsights>>|null;error:boolean};
export function useLearningInsights(account:string|undefined){
  const [snapshot,setSnapshot]=useState<Snapshot|null>(null),[revision,setRevision]=useState(0);
  const retry=useCallback(()=>setRevision(r=>r+1),[]);
  useEffect(()=>{
    if(!account){setSnapshot(null);return;}
    const controller=new AbortController();
    let active=true;
    void loadLearningInsights(account,new Date(),controller.signal).then(data=>{
      if(active)setSnapshot({account,revision,data,error:false});
    }).catch(()=>{if(active)setSnapshot({account,revision,data:null,error:true});});
    return()=>{active=false;controller.abort();};
  },[account,revision]);
  const current=account&&snapshot?.account===account&&snapshot.revision===revision?snapshot:null;
  return {data:current?.data??null,error:current?.error??false,loading:!current,retry};
}
