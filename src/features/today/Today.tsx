import { qaEntries } from "@/data/qaClinic";
import { qaStorageKeys } from "@/lib/qaReviewFocus";
import {
  parseReviewHistory,
  serialiseReviewHistory,
  recordReviewAttempt,
} from "@/lib/qaPractice";
import { LAB_CATALOGUE } from "@/lib/labCatalogue";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, BookOpen, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useStudentDashboard } from "@/hooks/useStudentDashboard";
import { AppHeader } from "@/components/layout/AppHeader";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { QuestionInteraction } from "@/components/qa/QuestionInteraction";
import { supabase } from "@/integrations/supabase/client";
import { tutorials, type Tutorial } from "@/data/tutorials";
import { launchSubjects as subjects } from "@/lib/launchDiscovery";
import { studySpeechLanguage } from "@/lib/subjectLanguage";
import { checkpointOrder, nextLesson, type Marker } from "./plan";
import { Working } from "./Working";

const validIds = new Set(qaEntries.map((e) => e.id));
const choices = subjects.filter((s) =>
  tutorials.some((t) => t.subject === s.id),
);
const reasons = {
  resume: ["Continue your lesson", "Weiterlernen"],
  revision: ["Based on a subject needing practice", "Empfohlenes Übungsfach"],
  daily: ["Today’s lesson", "Heutige Lektion"],
  recall: ["Recall practice", "Wiederholung"],
};
export default function Today() {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  return user ? (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main id="main-content" className="mx-auto max-w-5xl px-4 pb-32 pt-6">
        <Session
          key={user.id}
          owner={user.id}
          de={i18n.language.startsWith("de")}
        />
      </main>
    </div>
  ) : null;
}
export function Session({ owner, de }: { owner: string; de: boolean }) {
  const { data, loading, error, retry } = useStudentDashboard(owner);
  const [history, setHistory] = useState<Marker[] | null>(null);
  const [readError, setReadError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [subject, setSubject] = useState("");
  const [active, setActive] = useState<Tutorial>();
  const [step, setStep] = useState(0);
  const [lastCompleted, setLastCompleted] = useState("");
  const [passed, setPassed] = useState(false);
  const [review, setReview] = useState(false);
  const [sync, setSync] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );
  const focus = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    let live = true;
    setReadError(false);
    setHistory(null);
    void (async () => {
      const result = await supabase
        .from("user_tutorial_progress")
        .select("user_id,tutorial_id,last_opened_at,completed_at")
        .eq("user_id", owner)
        .order("last_opened_at", { ascending: false })
        .limit(500);
      if (
        result.error ||
        !result.data ||
        result.data.some((r) => r.user_id !== owner)
      )
        throw Error();
      if (live) setHistory(result.data);
    })().catch(() => {
      if (live) setReadError(true);
    });
    return () => {
      live = false;
    };
  }, [owner, refresh]);
  useEffect(() => {
    if (active) focus.current?.focus();
  }, [active, step]);
  const day = new Date().toLocaleDateString("sv-SE");
  const pool = tutorials.filter(
    (t) =>
      choices.some((s) => s.id === t.subject) &&
      (!subject || t.subject === subject),
  );
  const recommended = nextLesson(
    pool.length > 1 ? pool.filter((t) => t.id !== lastCompleted) : pool,
    history ?? [],
    data?.weakTopics ?? [],
    day,
  );
  const lesson = active ?? recommended?.lesson;
  const questions = lesson ? checkpointOrder(lesson) : [];
  const count = Math.min(3, questions.length);
  const finished = step === count;
  async function save(item: Tutorial, completed: boolean) {
    setSync("saving");
    try {
      const auth = await supabase.auth.getSession();
      if (auth.data.session?.user.id !== owner) throw Error();
      const result = await supabase.rpc("save_tutorial_progress", {
        _tutorial_id: item.id,
        _completed: completed,
      });
      const row = Array.isArray(result.data) ? result.data[0] : result.data;
      if (
        result.error ||
        !row ||
        row.user_id !== owner ||
        row.tutorial_id !== item.id ||
        (completed && !row.completed_at)
      )
        throw Error();
      setHistory((old) => [
        row,
        ...(old ?? []).filter((r) => r.tutorial_id !== item.id),
      ]);
      setSync("saved");
    } catch {
      setSync("error");
    }
  }
  if (!lesson) return null;
  const q = questions[step];
  const lab = LAB_CATALOGUE.find((l) => l.subject === lesson.subject);
  function attempt(ok: boolean, first: boolean) {
    setPassed(ok);
    if (!ok) setReview(true);
    const entry = qaEntries.find(
      (e) => e.tutorialId === lesson.id && e.checkpoint === q,
    );
    if (!entry) return;
    try {
      const key = qaStorageKeys(owner).history;
      const history = parseReviewHistory(localStorage.getItem(key), validIds);
      localStorage.setItem(
        key,
        serialiseReviewHistory(
          recordReviewAttempt(history, entry.id, ok, first, Date.now()),
        ),
      );
    } catch {
      /* Device revision history is optional. No answers or photos are persisted. */
    }
  }
  const label =
    choices.find((s) => s.id === lesson.subject)?.name ?? lesson.subject;
  return (
    <div className="space-y-5 [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="stem-heading text-2xl">
          {de ? "Dein Lerntag" : "Today’s study plan"}
        </h1>
        <Link
          className="text-sm font-semibold text-primary underline"
          to="/study-agenda"
        >
          {de ? "Wochenplan" : "Weekly agenda"}
        </Link>
      </div>
      {(readError || error) && (
        <div role="alert" className="rounded-xl border p-3 text-sm">
          {de
            ? "Teilweise offline. Lernstand nicht bestätigt."
            : "Some progress is unavailable. Suggestions may be incomplete."}{" "}
          <button
            className="min-h-11 font-bold underline"
            onClick={() => {
              retry();
              setRefresh((v) => v + 1);
            }}
          >
            {de ? "Neu laden" : "Retry"}
          </button>
        </div>
      )}
      {!active && ((!history && !readError) || loading) ? (
        <p role="status">{de ? "Lade…" : "Checking progress…"}</p>
      ) : (
        <>
          {!active && (
            <label className="block text-sm font-semibold">
              {de ? "Fach" : "Choose a focus"}
              <select
                className="mt-2 block min-h-12 w-full rounded-xl border bg-card px-3 sm:max-w-sm"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                <option value="">
                  {de ? "Für dich" : "Recommended for you"}
                </option>
                {choices.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <section className="space-y-3 rounded-3xl border border-primary/20 bg-primary/5 p-5 sm:p-7">
            <p className="stem-label text-primary">
              {active
                ? label
                : reasons[recommended!.reason][de ? 1 : 0] + " · " + label}
            </p>
            <h2 className="stem-heading text-2xl sm:text-3xl">
              {lesson.title}
            </h2>
            <p className="max-w-2xl">{lesson.summary}</p>
            <p className="text-sm text-muted-foreground">
              {lesson.level} · {lesson.minutes} min · {count}{" "}
              {de ? "Selbsttests" : "self-checks"} ·{" "}
              {de ? "Keine Prüfungsnote" : "No exam credit"}
            </p>
            {!active ? (
              <Button
                className="min-h-12"
                onClick={() => {
                  setActive(lesson);
                  void save(lesson, false);
                }}
              >
                {de ? "Lektion öffnen" : "Open lesson"}
                <ArrowRight size={18} />
              </Button>
            ) : (
              <>
                <Progress
                  value={(100 * step) / count}
                  aria-label={de ? "Fortschritt" : "Lesson progress"}
                />
                <p role="status" className="text-sm">
                  {step}/{count} ·{" "}
                  {sync === "saved"
                    ? de
                      ? "Lektionsstatus gespeichert"
                      : "Lesson status saved across devices"
                    : sync === "saving"
                      ? de
                        ? "Speichern…"
                        : "Saving…"
                      : sync === "error"
                        ? de
                          ? "Nicht synchronisiert"
                          : "Not synced. Keep this page open."
                        : ""}
                  {sync === "error" && (
                    <button
                      className="ml-2 min-h-11 font-bold underline"
                      onClick={() => void save(lesson, finished)}
                    >
                      {de ? "Erneut speichern" : "Retry save"}
                    </button>
                  )}
                </p>
              </>
            )}
          </section>
          {!active && (
            <nav
              aria-label={de ? "Praktische Übungen" : "Hands-on practice"}
              className="grid gap-3 sm:grid-cols-3"
            >
              <Link
                className="rounded-xl border bg-card p-4 font-semibold hover:border-primary"
                to="/language-labs"
              >
                {de ? "Sprachlabor" : "Language practice"}
                <span className="mt-1 block text-sm font-normal">
                  English · Deutsch · اردو · العربية · Cymraeg
                </span>
              </Link>
              <Link
                className="rounded-xl border bg-card p-4 font-semibold hover:border-primary"
                to="/virtual-labs?lab=mapScale"
              >
                {de ? "Geografie" : "Geography"}
                <span className="mt-1 block text-sm font-normal">
                  {de ? "Karten und Maßstab" : "Explore maps and scale"}
                </span>
              </Link>
              <Link
                className="rounded-xl border bg-card p-4 font-semibold hover:border-primary"
                to="/virtual-labs?lab=cloudCapacity"
              >
                {de ? "Informatik und Technik" : "Computing & technology"}
                <span className="mt-1 block text-sm font-normal">
                  {de ? "Cloud-Kapazität" : "Simulate cloud capacity"}
                </span>
              </Link>
            </nav>
          )}
          {active &&
            (finished ? (
              <section className="space-y-4 rounded-2xl border bg-card p-5">
                <CheckCircle2 className="text-primary" />
                <h2 tabIndex={-1} ref={focus} className="text-xl font-bold">
                  {de ? "Lektion abgeschlossen" : "Lesson complete"}
                </h2>
                <p>
                  {review
                    ? de
                      ? "Wiederhole die schwierigen Fragen."
                      : "Revisit this topic while the corrections are fresh."
                    : de
                      ? "Teste dein Wissen später erneut."
                      : "Try recalling the method tomorrow without looking at the example."}
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button asChild>
                    <Link
                      to={"/qa-clinic?topic=" + encodeURIComponent(lesson.id)}
                    >
                      {de ? "Weiter üben" : "Practise this topic"}
                    </Link>
                  </Button>
                  {lab && (
                    <Button variant="outline" asChild>
                      <Link to={"/virtual-labs?lab=" + lab.id}>
                        {de ? "Fachlabor" : "Subject lab"}
                      </Link>
                    </Button>
                  )}
                  {review && (
                    <Button variant="outline" asChild>
                      <Link to="/qa-clinic?review=missed">
                        {de ? "Fehler wiederholen" : "Review mistakes"}
                      </Link>
                    </Button>
                  )}
                  <Button variant="outline" asChild>
                    <Link to="/weak-drills">
                      {de ? "Schwächen üben" : "Work on weak topics"}
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    disabled={sync === "saving"}
                    onClick={() => {
                      setLastCompleted(lesson.id);
                      setActive(undefined);
                      setStep(0);
                      setPassed(false);
                      setReview(false);
                      setSync("idle");
                    }}
                  >
                    {de ? "Weitere Lektion" : "Another lesson"}
                  </Button>
                </div>
              </section>
            ) : (
              <div className="grid gap-5 md:grid-cols-[2fr_3fr]">
                <article className="min-w-0 space-y-4 rounded-2xl border bg-card p-5">
                  <h2 className="flex items-center gap-2 font-bold">
                    <BookOpen size={18} />
                    {de ? "Methode" : "The method"}
                  </h2>
                  {lesson.lesson.map((line, i) => (
                    <p key={i} dir="auto">
                      {line}
                    </p>
                  ))}
                  <details className="rounded-xl bg-muted p-3">
                    <summary className="cursor-pointer font-semibold">
                      {de ? "Beispiel" : "Worked example"}
                    </summary>
                    <p className="mt-3" dir="auto">
                      {lesson.workedExample}
                    </p>
                  </details>
                </article>
                <article
                  key={step}
                  className="min-w-0 space-y-4 rounded-2xl border bg-card p-5"
                >
                  <h2
                    tabIndex={-1}
                    ref={focus}
                    className="text-lg font-bold"
                    dir="auto"
                  >
                    {step + 1}. {q.question}
                  </h2>
                  <Working owner={owner} prompt={q.question} de={de} />
                  <QuestionInteraction
                    question={q}
                    questionId={"today-" + step}
                    speechLanguage={studySpeechLanguage(lesson.subject)}
                    workedExample={lesson.workedExample}
                    commonMistake={lesson.commonMistake}
                    examTip={lesson.examTip}
                    onAttempt={attempt}
                  />
                  {passed && (
                    <Button
                      className="min-h-12 w-full"
                      disabled={sync === "saving"}
                      onClick={() => {
                        setStep(step + 1);
                        setPassed(false);
                        if (step + 1 === count) void save(lesson, true);
                      }}
                    >
                      {step + 1 === count
                        ? de
                          ? "Abschließen"
                          : "Finish lesson"
                        : de
                          ? "Weiter"
                          : "Next question"}
                      <ArrowRight size={18} />
                    </Button>
                  )}
                </article>
              </div>
            ))}
        </>
      )}
    </div>
  );
}
