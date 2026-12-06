import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { AppHeader } from "@/components/layout/AppHeader";
import { PageTransition } from "@/components/layout/PageTransition";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Plus, Brain, Check, X, Loader2 } from "lucide-react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

interface Flashcard {
  id: string;
  front: string;
  back: string;
  subject: string | null;
  topic: string | null;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  next_review: string;
}

function sm2(card: Flashcard, quality: number): Partial<Flashcard> {
  let { ease_factor, interval_days, repetitions } = card;

  if (quality >= 3) {
    if (repetitions === 0) interval_days = 1;
    else if (repetitions === 1) interval_days = 6;
    else interval_days = Math.round(interval_days * ease_factor);
    repetitions++;
  } else {
    repetitions = 0;
    interval_days = 1;
  }

  ease_factor = Math.max(1.3, ease_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));

  const next = new Date();
  next.setUTCDate(next.getUTCDate() + interval_days);

  return {
    ease_factor,
    interval_days,
    repetitions,
    next_review: next.toISOString().slice(0, 10),
  };
}

export default function Flashcards() {
  const { user, loading } = useAuth();
  if (loading) return <main id="main-content" role="status" className="p-6">Verifying account…</main>;
  if (!user) return <div><AppHeader/><main id="main-content" className="mx-auto max-w-xl p-6"><h1 className="text-2xl font-bold">Flashcards</h1><p className="my-3">Sign in to access your own revision cards.</p><Button asChild><Link to="/auth">Sign in</Link></Button></main></div>;
  return <FlashcardWorkspace key={user.id} accountId={user.id}/>;
}

function FlashcardWorkspace({accountId}:{accountId:string}) {
  useDocumentTitle("Flashcards");
  const { toast } = useToast();
  const reduceMotion = useReducedMotion();
  const [subjectFilter, setSubjectFilter] = useState("");
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [rating, setRating] = useState(false);
  const busyRef = useRef(false);
  const activeRef = useRef(true);
  const requestId = useRef(0);
  const [generating, setGenerating] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [mode, setMode] = useState<"deck" | "review">("review");

  const loadCards = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setLoadError(false);
    try {
      const { data, error } = await supabase.from("flashcards").select("*")
        .eq("user_id", accountId).order("next_review", { ascending: true });
      if (error || !Array.isArray(data)) throw error || new Error("Cards unavailable");
      if (!activeRef.current || id !== requestId.current) return false;
      setCards(data as Flashcard[]);
      setSubjectFilter("");
      setCurrentIdx(0);
      setFlipped(false);
      return true;
    } catch {
      if (activeRef.current && id === requestId.current) { setCards([]); setLoadError(true); }
      return false;
    } finally {
      if (activeRef.current && id === requestId.current) setLoading(false);
    }
  }, [accountId]);

  useEffect(() => {
    activeRef.current = true;
    void loadCards();
    return () => { activeRef.current = false; requestId.current++; };
  }, [loadCards]);

  const dueCards = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return cards.filter((c) => c.next_review <= today);
  }, [cards]);

  const subjects = useMemo(() => [...new Set(cards.flatMap(card => card.subject ? [card.subject] : []))].sort(), [cards]);
  const reviewCards = (mode === "review" ? dueCards : cards).filter(card => !subjectFilter || card.subject === subjectFilter);
  const currentCard = reviewCards[Math.min(currentIdx, Math.max(0, reviewCards.length - 1))];

  const generateFromWrongAnswers = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setGenerating(true);
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (!activeRef.current || sessionError || session?.user.id !== accountId) throw new Error("Your account could not be verified.");
      const { data: created, error } = await supabase.rpc("create_flashcards_from_mistakes", { _limit: 20 });
      if (error) throw error;
      if (!await loadCards()) throw new Error("Card list could not be refreshed.");
      if (!activeRef.current) return;
      const count = Number(created || 0);
      toast(count > 0
        ? { title: `${count} flashcards created!`, description: "Generated securely from your missed questions." }
        : { title: "All caught up!", description: "No new missed questions need flashcards." });
    } catch (e: any) {
      if (activeRef.current) toast({ title: "Error", description: e.message, variant: "destructive" });
    }
    finally { busyRef.current = false; if (activeRef.current) setGenerating(false); }
  };

  const rateCard = async (quality: number) => {
    if (mode !== "review" || !currentCard || !flipped || busyRef.current) return;
    busyRef.current = true;
    setRating(true);
    try {
      const updates = sm2(currentCard, quality);
      const { data, error } = await supabase.from("flashcards").update(updates as any)
        .eq("id", currentCard.id).eq("user_id", accountId)
        .eq("repetitions", currentCard.repetitions).eq("next_review", currentCard.next_review)
        .eq("ease_factor", currentCard.ease_factor).eq("interval_days", currentCard.interval_days)
        .select("id").maybeSingle();
      if (error || data?.id !== currentCard.id) throw new Error("Review could not be confirmed. Refresh your cards before retrying.");
      if (!activeRef.current) return;
      setCards(prev => prev.map(card => card.id === currentCard.id ? {...card,...updates} : card));
      setFlipped(false);
      setCurrentIdx(prev => mode === "review" ? Math.min(prev, Math.max(0, reviewCards.length - 2)) : (prev + 1) % reviewCards.length);
    } catch {
      if (activeRef.current) { toast({title:"Review not confirmed",description:"Reloading your saved cards.",variant:"destructive"}); await loadCards(); }
    } finally {
      busyRef.current = false;
      if (activeRef.current) setRating(false);
    }
  };

  if (loadError) return <div><AppHeader/><main id="main-content" className="mx-auto max-w-xl p-6" role="alert"><h1 className="text-xl font-bold">Flashcards unavailable</h1><p className="my-3">Your cards could not be loaded.</p><Button onClick={()=>void loadCards()}>Retry</Button></main></div>;

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />
        <main id="main-content" role="status" className="flex items-center justify-center py-20 text-muted-foreground">Loading flashcards...</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <PageTransition>
      <main id="main-content" className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 md:py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="stem-label mb-1">Study</div>
            <h1 className="stem-heading text-3xl">Flashcards</h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">Review missed questions at the right time, or browse your saved cards without changing their schedule.</p>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={mode === "deck" ? "default" : "outline"}
              aria-pressed={mode === "deck"}
              disabled={rating || generating} onClick={() => { setMode("deck"); setCurrentIdx(0); setFlipped(false); }}
              className="rounded-xl"
            >
              Browse ({cards.length})
            </Button>
            <Button
              size="sm"
              variant={mode === "review" ? "default" : "outline"}
              aria-pressed={mode === "review"}
              disabled={rating || generating} onClick={() => { setMode("review"); setCurrentIdx(0); setFlipped(false); }}
              className="rounded-xl"
            >
              Due today ({dueCards.length})
            </Button>
          </div>
        </div>

        <section aria-label="Review schedule" className="mb-5 rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-semibold">{mode === "review" ? "Scheduled recall" : "Browse mode"}</h2><span className="text-xs text-muted-foreground">Account-saved cards · UTC review dates</span></div>
          <p className="mt-2 text-sm text-muted-foreground">{mode === "review" ? "Reveal the answer, then rate your recall to save the next review date. Only confirmed saves advance your queue." : "Read any saved card, including future reviews. Browsing does not change your review dates."}</p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm"><div><p className="text-2xl font-bold tabular-nums">{dueCards.length}</p><p className="text-muted-foreground">Due now</p></div><div><p className="text-2xl font-bold tabular-nums">{cards.length - dueCards.length}</p><p className="text-muted-foreground">Scheduled later</p></div></div>
        </section>

        <Button
          onClick={generateFromWrongAnswers}
          disabled={generating || rating}
          variant="outline"
          className="mb-6 min-h-11 w-full gap-2 whitespace-normal rounded-xl"
        >
          {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Auto-generate from missed questions
        </Button>

        <div className="mb-5 rounded-xl border bg-card p-4">
          <label htmlFor="flashcard-subject" className="block text-sm font-semibold">Filter by subject</label>
          <select id="flashcard-subject" className="mt-2 min-h-11 w-full rounded-lg border bg-background px-3 text-sm" value={subjectFilter} disabled={rating || generating} onChange={event => { setSubjectFilter(event.target.value); setCurrentIdx(0); setFlipped(false); }}>
            <option value="">All subjects</option>
            {subjects.map(subject => <option key={subject} value={subject}>{subject}</option>)}
          </select>
          <p role="status" className="mt-2 text-xs text-muted-foreground">{reviewCards.length} cards in this selection</p>
        </div>
        {reviewCards.length === 0 ? (
          <div className="stem-card rounded-xl p-6 text-center sm:p-12">
            <Brain className="mx-auto mb-4 h-12 w-12 text-muted-foreground/30" />
            <h3 className="mb-2 text-lg font-semibold">
              {subjectFilter ? "No cards in this selection" : cards.length === 0 ? "No flashcards yet" : "No cards due for review!"}
            </h3>
            <p className="text-sm text-muted-foreground">
              {subjectFilter ? "Choose another subject or clear the filter." : mode === "review" && cards.length > 0
                ? "Come back later or switch to view all cards."
                : "Click the button above to generate cards from your wrong answers."}
            </p>
            {mode === "review" && cards.length > 0 && <Button className="mt-4 min-h-11" variant="outline" onClick={() => { setMode("deck"); setCurrentIdx(0); setFlipped(false); }}>Browse all cards</Button>}
          </div>
        ) : (
          <>
            <div className="mb-4 text-center text-sm text-muted-foreground">
              Card {currentIdx + 1} of {reviewCards.length}
              {currentCard?.subject && (
                <span className="ml-2 rounded-lg bg-primary/10 px-2 py-0.5 text-xs text-primary">
                  {currentCard.subject}
                </span>
              )}
              {currentCard?.topic && (
                <span className="ml-1 rounded-lg bg-muted px-2 py-0.5 text-xs">
                  {currentCard.topic}
                </span>
              )}
            </div>

            <button type="button" disabled={rating || generating} aria-label={flipped ? "Show question" : "Reveal answer"}
              onClick={() => setFlipped(!flipped)}
              className="w-full min-w-0 rounded-2xl border bg-card p-5 text-center focus-visible:ring-2 focus-visible:ring-ring sm:p-8"
              style={{ minHeight: 200, perspective: 1000 }}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={flipped ? "back" : "front"}
                  initial={{ rotateY: 90, opacity: 0 }}
                  animate={{ rotateY: 0, opacity: 1 }}
                  exit={{ rotateY: -90, opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.2 }}
                  className="flex min-h-[160px] flex-col items-center justify-center"
                >
                  <span className="mb-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    {flipped ? "Answer" : "Question"}
                  </span>
                  <p className="max-w-full break-words whitespace-pre-wrap text-lg leading-relaxed">
                    {flipped ? currentCard?.back : currentCard?.front}
                  </p>
                </motion.div>
              </AnimatePresence>
            </button>

            <p className="mt-2 text-center text-xs text-muted-foreground">
              {flipped ? (mode === "review" ? "Rate your recall below" : "Preview only — schedule unchanged") : "Tap to reveal answer"}
            </p>

            {flipped && mode === "review" && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 [&_button]:min-h-11"
              >
                <Button size="sm" variant="outline" disabled={rating || generating} onClick={() => rateCard(1)} className="gap-1 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/5">
                  <X className="h-3.5 w-3.5" /> Again
                </Button>
                <Button size="sm" variant="outline" disabled={rating || generating} onClick={() => rateCard(3)} className="gap-1 rounded-xl">
                  Hard
                </Button>
                <Button size="sm" variant="outline" disabled={rating || generating} onClick={() => rateCard(4)} className="gap-1 rounded-xl border-primary/30 text-primary hover:bg-primary/5">
                  Good
                </Button>
                <Button size="sm" variant="outline" disabled={rating || generating} onClick={() => rateCard(5)} className="gap-1 rounded-xl border-success/30 text-success hover:bg-success/5">
                  <Check className="h-3.5 w-3.5" /> Easy
                </Button>
              </motion.div>
            )}

            <div className="mt-6 flex justify-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => { setCurrentIdx(Math.max(0, currentIdx - 1)); setFlipped(false); }}
                disabled={rating || generating || currentIdx === 0}
                className="min-h-11 rounded-xl"
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => { setCurrentIdx(Math.min(reviewCards.length - 1, currentIdx + 1)); setFlipped(false); }}
                disabled={rating || generating || currentIdx === reviewCards.length - 1}
                className="min-h-11 rounded-xl"
              >
                Next
              </Button>
            </div>
          </>
        )}
        </main>
      </PageTransition>
    </div>
  );
}
