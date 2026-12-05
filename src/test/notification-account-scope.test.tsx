// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

const state = vi.hoisted(() => ({
  accountId: "alice",
  read: vi.fn(),
  mark: vi.fn(),
  subscribe: vi.fn(),
  remove: vi.fn()
}));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: state.accountId } }) }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({
  t: (key: string) => key,
  i18n: { resolvedLanguage: "en" }
}) }));
vi.mock("@/lib/mascots", () => ({ guessMascotFromText: () => ({ image: "/coach.png" }) }));
// Render the panel inline to exercise account and mutation behavior independently of Radix positioning.
vi.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PopoverTrigger: ({ children }: { children: ReactNode }) => <>{children}</>,
  PopoverContent: ({ children }: { children: ReactNode }) => <section>{children}</section>
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: (_column: string, account: string) => ({
          order: () => ({ limit: () => state.read(account) })
        })
      }),
      update: () => ({
        eq: (_column: string, account: string) => ({
          eq: () => state.mark(account)
        })
      })
    }),
    channel: () => ({ on: () => ({ subscribe: state.subscribe }) }),
    removeChannel: state.remove
  }
}));
import { NotificationBell } from "@/components/layout/NotificationBell";

const notice = (title: string) => ({ id: title, title, message: "Message", read: false, created_at: "2026-01-01T00:00:00Z" });
beforeEach(() => {
  state.accountId = "alice";
  state.read.mockReset();
  state.mark.mockReset();
  state.subscribe.mockReset();
  state.subscribe.mockReturnValue({});
  state.remove.mockReset();
});
afterEach(cleanup);

describe("account-scoped notification inbox", () => {
  it("discards a pending response after the account changes", async () => {
    let resolveAlice!: (value: unknown) => void;
    state.read.mockImplementation(account => account === "alice"
      ? new Promise(resolve => { resolveAlice = resolve; })
      : Promise.resolve({ data: [notice("Bob notice")], error: null }));
    const view = render(<NotificationBell />);
    state.accountId = "bob";
    view.rerender(<NotificationBell />);
    await screen.findByText("Bob notice");
    await act(async () => { resolveAlice({ data: [notice("Alice secret")], error: null }); });
    expect(screen.queryByText("Alice secret")).toBeNull();
    expect(screen.queryByText("Bob notice")).not.toBeNull();
    expect(state.remove).toHaveBeenCalled();
  });

  it("does not report a failed read update as success", async () => {
    state.read.mockResolvedValue({ data: [notice("Unread notice")], error: null });
    state.mark.mockResolvedValue({ error: { message: "Denied" } });
    render(<NotificationBell />);
    await screen.findByText("Unread notice");
    fireEvent.click(screen.getByRole("button", { name: "Mark all as read" }));
    await screen.findByRole("alert");
    expect(screen.getByRole("alert").textContent).toContain("could not be saved");
    expect(state.mark).toHaveBeenCalledWith("alice");
    expect(screen.getByRole("button", { name: /notifications.title.*1 unread/ })).not.toBeNull();
  });

  it("refreshes after a confirmed write", async () => {
    state.read.mockResolvedValueOnce({ data: [notice("Read me")], error: null })
      .mockResolvedValue({ data: [{ ...notice("Read me"), read: true }], error: null });
    state.mark.mockResolvedValue({ error: null });
    render(<NotificationBell />);
    await screen.findByText("Read me");
    fireEvent.click(screen.getByRole("button", { name: "Mark all as read" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "notifications.title" })).not.toBeNull());
    expect(state.read).toHaveBeenCalledTimes(2);
  });
});
