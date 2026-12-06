import { HeroSection } from "@/components/landing/HeroSection";
import { SocialProofBar } from "@/components/landing/SocialProofBar";
import { StemSquadSection } from "@/components/landing/StemSquadSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { CurriculaSection } from "@/components/landing/CurriculaSection";
import { FAQSection } from "@/components/landing/FAQSection";
import { CTASection } from "@/components/landing/CTASection";
import { AppHeader } from "@/components/layout/AppHeader";
import { Footer } from "@/components/layout/Footer";
import { Link } from "react-router-dom";

const Index = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader />
      <main className="flex-1">
        <HeroSection />
        <section aria-label="Education access options" className="mx-auto max-w-6xl px-4 py-6 sm:px-6"><div className="grid gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-6"><div><h2 className="text-lg font-semibold">Study independently or with your education provider</h2><p className="mt-1 text-sm text-muted-foreground">Explore STEMCoach directly, or check the student add-on through Skillfinch or UniPathway.</p></div><Link className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring" to="/education-partners">Explore student access</Link></div></section>
        <SocialProofBar />
        <StemSquadSection />
        <HowItWorksSection />
        <FeaturesSection />
        <CurriculaSection />
        <FAQSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
