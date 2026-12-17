import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, BookOpen, GraduationCap, ShieldCheck } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { EDUCATION_SOURCES, educationConnectionsPath, educationEntryPath, readEducationSource } from "@/lib/partnerLearning";

export default function EducationPartners() {
  const { user, loading } = useAuth();
  const [params] = useSearchParams();
  const source = readEducationSource(params.get("source"));
  const selected = EDUCATION_SOURCES.find(item => item.id === source)!;
  useDocumentTitle("Student access and education partners");
  return <div className="min-h-screen bg-background"><AppHeader/><main id="main-content" className="mx-auto max-w-6xl px-4 py-6 sm:px-6 md:py-10">
    <header className="rounded-2xl border bg-card p-5 sm:p-8">
      <p className="stem-label mb-2">STEMCoach · Student access</p>
      <h1 className="stem-heading text-2xl sm:text-4xl">Learn independently or alongside your course</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">One STEMCoach learning workspace for independent study and approved education partner students. Your school or training provider manages its own enrolments and any sponsored benefit.</p>
    </header>
    <nav aria-label="Choose your learning route" className="my-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {EDUCATION_SOURCES.map(item => <Link key={item.id} to={educationEntryPath(item.id)} aria-current={source === item.id ? "page" : undefined} className={"min-w-0 rounded-2xl border p-4 text-left focus-visible:ring-2 focus-visible:ring-ring " + (source === item.id ? "border-primary bg-primary/5" : "bg-card hover:border-primary/40")}>
        {item.id === "standalone" ? <BookOpen aria-hidden="true" className="mb-3 h-6 w-6 text-primary"/> : <GraduationCap aria-hidden="true" className="mb-3 h-6 w-6 text-primary"/>}
        <h2 className="font-semibold">{item.name}</h2><p className="mt-2 text-sm text-muted-foreground">{item.description}</p>
      </Link>)}
    </nav>
    <section className="grid gap-5 rounded-2xl border bg-card p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,0.7fr)] md:p-7">
      <div><h2 className="text-xl font-semibold">{source === "standalone" ? "Your independent learning account" : selected.name + " student add-on"}</h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">{source === "standalone" ? "Browse subjects, use revision tools and choose your own access plan." : "Sign in to your STEMCoach account to check reviewed course mappings. If your school offers sponsored access, request activation through your school or training provider. Opening this page does not activate a seat."}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {loading ? <p role="status">Checking your account…</p> : user ? <Button asChild className="min-h-11 gap-2"><Link to={source === "standalone" ? "/subjects" : educationConnectionsPath(source)}>{source === "standalone" ? "Browse subjects" : "Check my course mappings"}<ArrowRight aria-hidden="true" className="h-4 w-4"/></Link></Button> : <Button asChild className="min-h-11 gap-2"><Link to="/auth" state={{returnTo:educationEntryPath(source)}}>Sign in to STEMCoach<ArrowRight aria-hidden="true" className="h-4 w-4"/></Link></Button>}
          <Button asChild variant="outline" className="min-h-11"><Link to="/pricing">Standalone plans</Link></Button>
        </div>
      </div>
      <aside className="rounded-xl border bg-muted/30 p-4"><h3 className="flex items-center gap-2 font-semibold"><ShieldCheck aria-hidden="true" className="h-5 w-5 shrink-0 text-primary"/>Your account stays yours</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">No personal records, enrolment IDs, credentials or grades are transferred through this link. Official assessments stay with your education provider. Contact your provider if your sponsored access is missing.</p></aside>
    </section>
    <section className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-5" aria-labelledby="quantminster-education"><img src="/brand/quantminster-icon.png" alt="" aria-hidden="true" className="size-10 rounded-lg bg-[#0e1116] p-1"/><div className="min-w-0 flex-1"><h2 id="quantminster-education" className="font-semibold">Quantminster Academy</h2><p className="mt-1 text-sm text-muted-foreground">Financial markets education in the wider ecosystem. Separate sign-in and approval; no STEMCoach data or access is transferred.</p></div><Button asChild variant="outline" className="min-h-11"><a href="https://quantminster.com/" target="_blank" rel="noopener noreferrer">Explore Quantminster</a></Button></section>
    <section className="mt-5 rounded-2xl border bg-card p-5 sm:flex sm:items-center sm:justify-between sm:gap-4"><div><h2 className="font-semibold">For schools, tuition centres and education applications</h2><p className="mt-1 text-sm text-muted-foreground">Create a public discovery link and review the steps for verified institutional access.</p></div><Button asChild variant="outline" className="mt-3 min-h-11 shrink-0 sm:mt-0"><Link to="/integration-centre">Integration centre</Link></Button></section>
  </main></div>;
}
