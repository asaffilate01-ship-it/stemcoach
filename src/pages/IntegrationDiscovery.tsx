import { useRef,useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight,Building2,CheckCircle2,Code2,Copy,Download,Link2,ShieldCheck } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { Button } from "@/components/ui/button";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { EDUCATION_SOURCES,educationEntryPath,type EducationSource } from "@/lib/partnerLearning";
import { buildDiscoveryManifest,DISCOVERY_ORIGINS } from "@/lib/integrationDiscovery";

const steps=[
  {title:"Public discovery",detail:"Share a canonical student access link that contains only a source hint.",status:"Available in application"},
  {title:"Institution verification",detail:"Register the institution, establish ownership, confirm permitted curriculum and review enrolment.",status:"Requires operator verification"},
  {title:"Secure learning launch",detail:"Use an approved SSO or LTI 1.3 integration with verified identity, replay protection and scoped seats.",status:"Not activated"},
  {title:"Consent-based reporting",detail:"Agree permitted progress fields, revocation, data responsibilities and verified delivery receipts.",status:"Not activated"},
];
export default function IntegrationDiscovery(){
  useDocumentTitle("Education integration centre");
  const [source,setSource]=useState<EducationSource>("standalone");
  const [origin,setOrigin]=useState("");
  const [copyStatus,setCopyStatus]=useState<"idle"|"pending"|"done"|"failed">("idle");
  const copyGeneration=useRef(0);
  const resetCopy=()=>{copyGeneration.current++;setCopyStatus("idle");};
  const manifest=buildDiscoveryManifest(origin,source);
  const copy=async()=>{
    if(!manifest)return;
    const generation=++copyGeneration.current;
    setCopyStatus("pending");
    try{await navigator.clipboard.writeText(manifest.launchUrl);if(generation===copyGeneration.current)setCopyStatus("done");}catch{if(generation===copyGeneration.current)setCopyStatus("failed");}
  };
  const download=()=>{
    if(!manifest)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(manifest,null,2)+"\n"],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download="stemcoach-discovery-"+source+".json";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),0);
  };
  return <div className="min-h-screen bg-background"><AppHeader/><main id="main-content" className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 md:py-10">
    <header className="rounded-2xl border bg-card p-5 sm:p-8"><p className="stem-label flex items-center gap-2"><Code2 className="h-4 w-4" aria-hidden="true"/>STEMCoach Connect</p><h1 className="mt-2 stem-heading text-2xl sm:text-4xl">Connect your education service</h1><p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">Offer students a consistent learning destination. Start with public discovery, then work with STEMCoach to verify institutional access and future integrations. This centre does not issue API keys, approve enrolments or activate SSO.</p><div className="mt-5 flex flex-wrap gap-2"><Button asChild className="min-h-11 gap-2"><Link to="/register-institution"><Building2 aria-hidden="true" className="h-4 w-4"/>Register an institution</Link></Button><Button variant="outline" asChild className="min-h-11"><Link to="/support">Discuss an integration</Link></Button></div></header>
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
      <section className="min-w-0 rounded-2xl border bg-card p-5 sm:p-6"><h2 className="flex items-center gap-2 text-xl font-semibold"><Link2 aria-hidden="true" className="h-5 w-5 text-primary"/>Public launch link</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Choose a public source and confirm which published STEMCoach origin your operator uses. For a school or application that is not listed, use independent discovery until its integration has been reviewed.</p>
        <div className="mt-5 space-y-4">
          <div><label htmlFor="integration-source" className="block text-sm font-medium">Education source</label><select id="integration-source" className="mt-2 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm" value={source} onChange={e=>{setSource(e.target.value as EducationSource);resetCopy();}}>{EDUCATION_SOURCES.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div><label htmlFor="integration-origin" className="block text-sm font-medium">Confirmed published origin</label><select id="integration-origin" className="mt-2 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm" value={origin} onChange={e=>{setOrigin(e.target.value);resetCopy();}}><option value="">Select a verified origin</option>{DISCOVERY_ORIGINS.map(value=><option key={value} value={value}>{value}</option>)}</select><p className="mt-1 text-xs text-muted-foreground">No automatic endpoint discovery or connectivity claim is made.</p></div>
          {manifest&&<div className="min-w-0 rounded-xl border bg-muted/30 p-3"><label htmlFor="public-launch-url" className="text-xs font-semibold">Public URL</label><input id="public-launch-url" readOnly value={manifest.launchUrl} className="mt-2 min-h-11 w-full rounded-md border border-input bg-background px-2 font-mono text-xs" onFocus={e=>e.currentTarget.select()}/><div className="mt-3 flex flex-wrap gap-2"><Button onClick={()=>void copy()} disabled={copyStatus==="pending"} variant="outline" className="min-h-11 gap-2"><Copy aria-hidden="true" className="h-4 w-4"/>Copy link</Button><Button onClick={download} variant="outline" className="min-h-11 gap-2"><Download aria-hidden="true" className="h-4 w-4"/>Download JSON</Button></div><p role="status" className="mt-2 text-xs text-muted-foreground">{copyStatus==="pending"?"Copying link…":copyStatus==="done"?"Link copied.":copyStatus==="failed"?"Copy unavailable. Select the URL and copy it manually.":"This link requires separate STEMCoach authentication."}</p></div>}
          <Button asChild variant="outline" className="min-h-11 gap-2"><Link to={educationEntryPath(source)}>Preview student access<ArrowRight aria-hidden="true" className="h-4 w-4"/></Link></Button>
        </div>
      </section>
      <aside className="min-w-0 rounded-2xl border bg-card p-5 sm:p-6"><h2 className="flex items-center gap-2 text-xl font-semibold"><ShieldCheck aria-hidden="true" className="h-5 w-5 text-primary"/>Integration stages</h2><ol className="mt-4 space-y-4">{steps.map((step,index)=><li key={step.title} className="flex items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-semibold text-primary">{index+1}</span><div className="min-w-0"><h3 className="font-semibold">{step.title}</h3><p className="mt-1 text-sm leading-5 text-muted-foreground">{step.detail}</p><p className="mt-1 flex items-center gap-1 text-xs font-medium text-muted-foreground">{index===0&&<CheckCircle2 aria-hidden="true" className="h-4 w-4 text-primary"/>}{step.status}</p></div></li>)}</ol></aside>
    </div>
    <section className="rounded-2xl border bg-card p-5"><h2 className="font-semibold">Data and authorisation boundary</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">The downloadable configuration contains only a public origin, source and route. Do not add learner names, emails, institution IDs, tokens or grades. Opening a link does not approve a seat, subscription, class or entitlement. A production integration requires a separate verified server contract and safeguarding acceptance.</p></section>
  </main></div>;
}
