// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { useState } from "react";
import { AssessmentFocusContext, useAssessmentFocus } from "@/hooks/useAssessmentFocus";

function Exam({ active }: { active: boolean }) {
  useAssessmentFocus(active);
  return <main>Exam workspace</main>;
}
function Harness({ active, mounted = true }: { active: boolean; mounted?: boolean }) {
  const [focused, setFocused] = useState(false);
  return <AssessmentFocusContext.Provider value={setFocused}>
    {mounted && <Exam active={active} />}
    {!focused && <nav>App navigation</nav>}
  </AssessmentFocusContext.Provider>;
}
afterEach(cleanup);
describe("assessment focus", () => {
  it("hides navigation only while active and restores it on review", () => {
    const view = render(<Harness active={false} />);
    expect(screen.queryByRole("navigation")).not.toBeNull();
    view.rerender(<Harness active />);
    expect(screen.queryByRole("navigation")).toBeNull();
    const activeEvent = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(activeEvent);
    expect(activeEvent.defaultPrevented).toBe(true);
    view.rerender(<Harness active={false} />);
    expect(screen.queryByRole("navigation")).not.toBeNull();
    const inactiveEvent = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(inactiveEvent);
    expect(inactiveEvent.defaultPrevented).toBe(false);
  });
  it("restores navigation and removes the warning after the assessment unmounts", () => {
    const view = render(<Harness active />);
    expect(screen.queryByRole("navigation")).toBeNull();
    view.rerender(<Harness active mounted={false} />);
    expect(screen.queryByRole("navigation")).not.toBeNull();
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});
