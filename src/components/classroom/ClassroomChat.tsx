import { useState,useEffect,useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send,RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useTranslation } from "react-i18next";
import { CLASSROOM_MESSAGE_LIMIT,parseClassroomMessages,confirmedClassroomReceipt,type ClassroomMessage } from "@/lib/classroomMessages";

interface ClassroomChatProps {roomId:string;}
type Status="loading"|"ready"|"error"|"denied";

export function ClassroomChat({roomId}:ClassroomChatProps){
  const {user,loading}=useAuth();
  if(loading||!user)return null;
  return <ClassroomChatWorkspace key={JSON.stringify([user.id,roomId])} accountId={user.id} roomId={roomId}/>;
}
function ClassroomChatWorkspace({roomId,accountId}:{roomId:string;accountId:string}){
  const {t}=useTranslation();
  const [messages,setMessages]=useState<ClassroomMessage[]>([]);
  const [status,setStatus]=useState<Status>("loading");
  const [input,setInput]=useState("");
  const [sending,setSending]=useState(false);
  const [uncertain,setUncertain]=useState(false);
  const [reviewedAfterUncertainty,setReviewedAfterUncertainty]=useState(false);
  const [notice,setNotice]=useState("");
  const mounted=useRef(false);
  const sendLock=useRef(false);
  const uncertainRef=useRef(false);
  const refreshRef=useRef<(()=>void)|null>(null);

  useEffect(()=>{
    mounted.current=true;
    let active=true,inFlight=false,again=false;
    const refresh=async()=>{
      if(!active)return;
      if(inFlight){again=true;return;}
      inFlight=true;
      try{
        // Membership is verified by the existing server RPC on every read.
        // The message SELECT still uses the learner's session and table RLS.
        const membership=await supabase.rpc("is_class_participant",{_class_id:roomId});
        if(!active)return;
        if(membership.error)throw new Error("Membership verification failed");
        if(membership.data!==true){setMessages([]);setStatus("denied");return;}
        const {data,error}=await supabase.from("classroom_messages")
          .select("id,room_id,user_id,display_name,message,created_at")
          .eq("room_id",roomId).order("created_at",{ascending:false}).order("id",{ascending:false}).limit(CLASSROOM_MESSAGE_LIMIT);
        if(!active)return;
        if(error)throw error;
        setMessages(parseClassroomMessages(data,roomId));setStatus("ready");
        if(uncertainRef.current)setReviewedAfterUncertainty(true);
      }catch{
        if(active){setMessages([]);setStatus("error");setReviewedAfterUncertainty(false);}
      }finally{
        inFlight=false;
        if(active&&again){again=false;void refresh();}
      }
    };
    refreshRef.current=()=>void refresh();
    // Realtime notifications are only refresh hints, never rendered payloads.
    // Periodic re-verification catches missed events and access withdrawal.
    let hintTimer:ReturnType<typeof setTimeout>|null=null;
    const channel=supabase.channel("classroom-refresh-"+accountId+"-"+roomId)
      .on("postgres_changes",{event:"INSERT",schema:"public",table:"classroom_messages",filter:"room_id=eq."+roomId},()=>{
        if(!active||hintTimer)return;
        hintTimer=setTimeout(()=>{hintTimer=null;void refresh();},750);
      }).subscribe();
    const interval=setInterval(()=>void refresh(),15000);
    void refresh();
    return ()=>{
      active=false;mounted.current=false;refreshRef.current=null;
      clearInterval(interval);if(hintTimer)clearTimeout(hintTimer);
      void supabase.removeChannel(channel);
    };
  },[accountId,roomId]);

  const send=async()=>{
    const text=input.trim();
    if(status!=="ready"||sendLock.current||uncertainRef.current||!text||text.length>1000)return;
    sendLock.current=true;setSending(true);setNotice("");
    try{
      const {data,error}=await supabase.rpc("send_classroom_message",{_room_id:roomId,_message:text});
      if(!mounted.current)return;
      const receipt=error?null:confirmedClassroomReceipt(data,roomId,accountId,text);
      if(!receipt)throw new Error("Unconfirmed send");
      setInput("");setNotice(t("classroom.messageConfirmed",{defaultValue:"Message confirmed by the server."}));
      refreshRef.current?.();
    }catch{
      if(mounted.current){
        uncertainRef.current=true;setUncertain(true);setReviewedAfterUncertainty(false);
        setNotice(t("classroom.messageUncertain",{defaultValue:"Delivery could not be confirmed. Refresh and check the conversation before deciding whether to send this draft again."}));
      }
    }finally{
      sendLock.current=false;if(mounted.current)setSending(false);
    }
  };
  return <div className="flex min-h-[520px] flex-col bg-background lg:border-l">
    <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"><div><h3 className="font-semibold">{t("classroom.chat")}</h3><p className="text-xs text-muted-foreground">{t("classroom.recentMessages",{defaultValue:"Latest 100 messages · membership checked on refresh"})}</p></div><Button variant="outline" size="sm" className="min-h-11 gap-2" onClick={()=>refreshRef.current?.()}><RotateCcw aria-hidden="true" className="h-4 w-4"/>{t("common.retry",{defaultValue:"Refresh"})}</Button></header>
    <ScrollArea className="min-h-[300px] flex-1 px-4 py-3">
      {status==="loading"?<p role="status" className="py-8 text-center text-sm text-muted-foreground">{t("common.loading")}</p>:status==="denied"||status==="error"?<p role="alert" className="py-8 text-center text-sm text-muted-foreground">{status==="denied"?t("classroom.membershipRequired",{defaultValue:"Current classroom membership could not be established."}):t("classroom.loadFailed")}</p>:<div className="space-y-3">
        {messages.length===0&&<p className="py-8 text-center text-sm text-muted-foreground">{t("classroom.noMessages")}</p>}
        {messages.map(msg=><div key={msg.id} className={"flex flex-col "+(msg.user_id===accountId?"items-end":"items-start")}><span className="max-w-full break-words text-xs text-muted-foreground">{msg.display_name} · <time dateTime={msg.created_at}>{new Date(msg.created_at).toLocaleString()}</time></span><p className={"mt-1 max-w-[90%] whitespace-pre-wrap break-words rounded-xl px-3 py-2 text-sm "+(msg.user_id===accountId?"bg-primary text-primary-foreground":"bg-muted")}>{msg.message}</p></div>)}
      </div>}
    </ScrollArea>
    <div className="border-t p-3">
      {notice&&<p role={uncertain?"alert":"status"} className="mb-2 text-sm text-muted-foreground">{notice}</p>}
      {uncertain&&<Button type="button" variant="outline" className="mb-2 min-h-11 whitespace-normal" disabled={!reviewedAfterUncertainty||status!=="ready"} onClick={()=>{uncertainRef.current=false;setUncertain(false);setNotice(t("classroom.reviewedRetry",{defaultValue:"Draft retained. Send again only if you have checked that it was not delivered."}));}}>{t("classroom.reviewedDraft",{defaultValue:"I checked the conversation; unlock draft"})}</Button>}
      <form onSubmit={e=>{e.preventDefault();void send();}} className="flex items-center gap-2"><Input value={input} onChange={e=>setInput(e.target.value)} aria-label={t("classroom.messagePlaceholder")} placeholder={t("classroom.messagePlaceholder")} maxLength={1000} disabled={sending||uncertain||status!=="ready"} className="min-h-11 min-w-0"/><Button type="submit" className="min-h-11 min-w-11" aria-label={t("classroom.sendMessage",{defaultValue:"Send message"})} disabled={status!=="ready"||sending||uncertain||!input.trim()}><Send aria-hidden="true" className="h-4 w-4"/></Button></form>
      <p className="mt-2 text-xs text-muted-foreground">{t("classroom.sharedNotice",{defaultValue:"Messages are shared with authorised members of this class. Do not include private contact details."})}</p>
    </div>
  </div>;
}
