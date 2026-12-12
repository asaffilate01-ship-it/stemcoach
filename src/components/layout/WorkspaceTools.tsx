import {useId,useState} from "react";
import {Link} from "react-router-dom";
import {Menu,Search,X} from "lucide-react";
import {useTranslation} from "react-i18next";
import {Sheet,SheetTrigger,SheetContent,SheetTitle,SheetDescription,SheetClose} from "@/components/ui/sheet";
import {visibleNavigationGroups} from "@/lib/navigationCatalog";
import {searchNavigationGroups} from "@/lib/navigationSearch";
import {isWorkspacePath} from "@/lib/workspaceNavigation";
import type {NavigationAccessContext} from "@/lib/navAccess";

const mobileClass="relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 text-[11px] font-semibold leading-tight text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary";
export function WorkspaceTools({context,pathname,placement}:{context:NavigationAccessContext;pathname:string;placement:"bottom"|"header"}){
 const {t}=useTranslation(),inputId=useId();
 const [open,setOpen]=useState(false),[query,setQuery]=useState("");
 const groups=searchNavigationGroups(visibleNavigationGroups(context),query,context,key=>t(key));
 const count=groups.reduce((n,group)=>n+group.items.length,0);
 const mobile=placement==="bottom";
 return <Sheet open={open} onOpenChange={value=>{setOpen(value);if(!value)setQuery("");}}>
   <SheetTrigger asChild>{mobile?<button type="button" aria-label={t("nav.allTools")} className={mobileClass}><Menu className="h-5 w-5 shrink-0" aria-hidden="true"/><span>{t("nav.more")}</span></button>:<button type="button" aria-label={t("nav.findTools")} className="hidden min-h-11 min-w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary lg:inline-flex"><Search aria-hidden="true" className="h-5 w-5"/></button>}</SheetTrigger>
   <SheetContent side={mobile?"bottom":"right"} className={mobile?"max-h-[85dvh] overflow-y-auto rounded-t-2xl p-4 safe-area-bottom motion-reduce:transition-none":"w-full max-w-lg overflow-y-auto p-5 sm:max-w-lg motion-reduce:transition-none"}>
     <SheetTitle className="pr-8">{t("nav.allTools")}</SheetTitle>
     <SheetDescription>{t("nav.allToolsDescription")}</SheetDescription>
     <div className="mt-4"><label htmlFor={inputId} className="text-sm font-medium">{t("nav.findTools")}</label><div className="mt-2 flex min-w-0 items-center gap-2 rounded-lg border border-input bg-background px-3 focus-within:ring-2 focus-within:ring-ring"><Search aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground"/><input id={inputId} type="search" autoComplete="off" maxLength={120} value={query} onChange={event=>setQuery(event.target.value)} placeholder={t("nav.toolSearchPlaceholder")} className="min-h-11 min-w-0 flex-1 bg-transparent text-sm outline-none"/>{query&&<button type="button" aria-label={t("nav.clearToolSearch")} onClick={()=>setQuery("")} className="flex min-h-11 min-w-11 items-center justify-center rounded-md hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><X aria-hidden="true" className="h-4 w-4"/></button>}</div><p role="status" className="mt-2 text-xs text-muted-foreground">{t("nav.toolSearchCount",{count})}</p></div>
     <div className="mt-4 space-y-4">{count===0?<p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">{t("nav.noMatchingTools")}</p>:groups.map(group=><section key={group.label} aria-label={t(group.label)}><h3 className="mb-2 text-sm font-semibold text-muted-foreground">{t(group.label)}</h3><div className={mobile?"grid grid-cols-2 gap-2 sm:grid-cols-3":"grid grid-cols-1 gap-2 sm:grid-cols-2"}>{group.items.map(item=>{
       const active=item.to==="/"?pathname==="/"||pathname==="/home":isWorkspacePath(pathname,item.to);
       return <SheetClose asChild key={item.to}><Link to={item.to} aria-current={active?"page":undefined} className={"flex min-h-12 min-w-0 items-center gap-2 rounded-lg border border-border p-2 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary "+(active?"bg-primary/10 text-primary":"hover:bg-muted")}><item.icon aria-hidden="true" className="h-4 w-4 shrink-0"/><span className="min-w-0 break-words">{item.labelKey?t(item.labelKey):item.label}{item.comingSoon&&<span className="block text-xs text-muted-foreground">{t("nav.soon")}</span>}</span></Link></SheetClose>;
     })}</div></section>)}</div>
   </SheetContent>
 </Sheet>;
}
