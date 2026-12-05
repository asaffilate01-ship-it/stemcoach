import { createContext, useContext, useLayoutEffect, useEffect, type Dispatch, type SetStateAction } from "react";

/** Presentation state only. Authentication, question access and grading remain server-authoritative. */
export const AssessmentFocusContext = createContext<Dispatch<SetStateAction<boolean>> | null>(null);

export function useAssessmentFocus(enabled: boolean) {
  const setFocused = useContext(AssessmentFocusContext);
  useLayoutEffect(() => {
    if (!enabled || !setFocused) return;
    setFocused(true);
    return () => setFocused(false);
  }, [enabled, setFocused]);

  // Warn on refresh/close during an active exam or pending submission. Browsers
  // control the prompt; this does not prevent in-app history navigation.
  useEffect(() => {
    if (!enabled) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [enabled]);
}
