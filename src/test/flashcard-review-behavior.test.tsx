// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";

const state = vi.hoisted(() => ({ account: "alice", read: vi.fn(), write: vi.fn(), toast: vi.fn() }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: state.account }, loading: false }) }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: state.toast }) }));
vi.mock("@/hooks/useDocumentTitle", () => ({ useDocumentTitle: () => {} }));
vi.mock("@/components/layout/AppHeader", () => ({ AppHeader: () => <header /> }));
vi.mock("@/components/layout/PageTransition", () => ({ PageTransition: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: (_: string, account: string) => ({ order: () => state.read(account) }) }),
      update: (updates: unknown) => {
        const predicates: Record<string, unknown> = {};
        const query = {
          eq: (key: string, value: unknown) => { predicates[key] = value; return query; },
          select: () => ({ maybeSingle: () => state.write(updates, predicates) })
        };
        return query;
      }
    })
  }
}));
import Flashcards from "@/pages/Flashcards";

const card = (id: string, next_review: string) => ({
  id, front: "Question " + id, back: "Answer " + id, subject: "physics", topic: "Forces",
  ease_factor: 2.5, interval_days: 1, repetitions: 0, next_review
});
const wrap = () => <MemoryRouter><Flashcards /></MemoryRouter>;
beforeEach(() => {
  state.account = "alice";
  state.read.mockReset();
  state.write.mockReset();
  state.toast.mockReset();
});
afterEach(cleanup);

describe("scheduled flashcard review and private browsing", () => {
  it("shows due cards first, and browsing does not expose rating controls", async () => {
    state.read.mockResolvedValue({ data: [card("due", "2000-01-01"), card("future", "2099-01-01")], error: null });
    render(wrap());
    await screen.findByRole("button", { name: "Due today (1)" });
    fireEvent.click(screen.getByRole("button", { name: "Browse (2)" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Reveal answer" }));
    expect(await screen.findByText("Answer future")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Good" })).toBeNull();
    expect(state.write).not.toHaveBeenCalled();
  });

  it("advances a due review only after an owner-scoped confirmed update", async () => {
    state.read.mockResolvedValue({ data: [card("due", "2000-01-01")], error: null });
    state.write.mockResolvedValue({ data: { id: "due" }, error: null });
    render(wrap());
    fireEvent.click(await screen.findByRole("button", { name: "Reveal answer" }));
    fireEvent.click(await screen.findByRole("button", { name: "Good" }));
    await screen.findByText("No cards due for review!");
    expect(state.write).toHaveBeenCalledWith(expect.objectContaining({ repetitions: 1 }), expect.objectContaining({ id: "due", user_id: "alice", repetitions: 0 }));
  });

  it("does not expose a late result from the previous account", async () => {
    let finish!: (result: unknown) => void;
    state.read.mockImplementation(account => account === "alice" ? new Promise(resolve => { finish = resolve; }) : Promise.resolve({ data: [card("bob", "2000-01-01")], error: null }));
    const view = render(wrap());
    state.account = "bob";
    view.rerender(wrap());
    await screen.findByText("Question bob");
    await act(async () => { finish({ data: [card("private", "2000-01-01")], error: null }); });
    await waitFor(() => expect(screen.queryByText("Question private")).toBeNull());
    expect(screen.queryByText("Question bob")).not.toBeNull();
  });
});
