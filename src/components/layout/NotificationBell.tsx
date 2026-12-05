import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, CheckCheck, RotateCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/useAuth";
import { guessMascotFromText } from "@/lib/mascots";
import { useTranslation } from "react-i18next";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";

type Notice = Pick<Database["public"]["Tables"]["notifications"]["Row"], "id" | "title" | "message" | "read" | "created_at">;

export function NotificationBell() {
  const { user } = useAuth();
  return user ? <AccountNotifications key={user.id} accountId={user.id} /> : null;
}

// The keyed boundary destroys previous-account state synchronously on account change.
// Sequence guards also prevent stale responses from overwriting a more recent refresh.
function AccountNotifications({ accountId }: { accountId: string }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [marking, setMarking] = useState(false);
  const [markError, setMarkError] = useState(false);
  const active = useRef(false);
  const sequence = useRef(0);
  const markingRef = useRef(false);
  const unreadCount = notices.filter(n => !n.read).length;
  const de = (i18n.resolvedLanguage || i18n.language || "en").startsWith("de");
  const copy = de ? {
    loading: "Mitteilungen werden geladen…", unavailable: "Mitteilungen konnten nicht geladen werden.",
    mark: "Alle als gelesen markieren", marking: "Wird gespeichert…", failed: "Lesestatus konnte nicht gespeichert werden.",
    recent: "Letzte 10 Mitteilungen", unread: "ungelesen", retry: "Erneut versuchen"
  } : {
    loading: "Loading notifications…", unavailable: "Notifications could not be loaded.",
    mark: "Mark all as read", marking: "Saving…", failed: "Read status could not be saved.",
    recent: "Latest 10 notifications", unread: "unread", retry: "Try again"
  };

  const refresh = useCallback(async () => {
    const request = ++sequence.current;
    if (!active.current) return;
    setLoading(true);
    setLoadError(false);
    try {
      const { data, error } = await supabase.from("notifications")
        .select("id,title,message,read,created_at").eq("user_id", accountId)
        .order("created_at", { ascending: false }).limit(10);
      if (!active.current || request !== sequence.current) return;
      if (error) throw error;
      setNotices(data || []);
    } catch {
      if (active.current && request === sequence.current) {
        setNotices([]);
        setLoadError(true);
      }
    } finally {
      if (active.current && request === sequence.current) setLoading(false);
    }
  }, [accountId]);

  useEffect(() => {
    active.current = true;
    void refresh();
    const channel = supabase.channel("notifications:" + accountId)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: "user_id=eq." + accountId }, () => { void refresh(); })
      .subscribe();
    return () => {
      active.current = false;
      sequence.current++;
      void supabase.removeChannel(channel);
    };
  }, [accountId, refresh]);

  const markAllRead = async () => {
    if (!active.current || markingRef.current) return;
    markingRef.current = true;
    setMarking(true);
    setMarkError(false);
    try {
      const { error } = await supabase.from("notifications").update({ read: true })
        .eq("user_id", accountId).eq("read", false);
      if (error) throw error;
      if (active.current) await refresh();
    } catch {
      if (active.current) setMarkError(true);
    } finally {
      markingRef.current = false;
      if (active.current) setMarking(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={value => { setOpen(value); if (value) { setMarkError(false); void refresh(); } }}>
      <PopoverTrigger asChild>
        <button type="button" className="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={t("notifications.title") + (!loading && !loadError && unreadCount ? " (" + unreadCount + " " + copy.unread + ")" : "")}>
          <Bell aria-hidden="true" className="h-5 w-5" />
          {!loading && !loadError && unreadCount > 0 && (
            <span aria-hidden="true" className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">{unreadCount > 9 ? "9+" : unreadCount}</span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={10} collisionPadding={12} aria-label={t("notifications.title")}
        className="w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl p-0">
        <div className="border-b px-4 py-3">
          <h2 className="text-base font-semibold">{t("notifications.title")}</h2>
          <p className="text-xs text-muted-foreground">{copy.recent}</p>
          <Button size="sm" variant="ghost" className="mt-1 min-h-11 gap-2 px-2" onClick={() => void markAllRead()} disabled={loading || loadError || marking || unreadCount === 0}>
            <CheckCheck aria-hidden="true" className="h-4 w-4" />{marking ? copy.marking : copy.mark}
          </Button>
          {markError && <p role="alert" className="text-sm text-destructive">{copy.failed}</p>}
        </div>
        {loading ? <p role="status" className="p-5 text-sm text-muted-foreground">{copy.loading}</p>
          : loadError ? <div className="space-y-2 p-4"><p role="alert" className="text-sm text-destructive">{copy.unavailable}</p><Button variant="outline" className="min-h-11 gap-2" onClick={() => void refresh()}><RotateCw aria-hidden="true" className="h-4 w-4" />{copy.retry}</Button></div>
          : notices.length === 0 ? <p className="p-5 text-center text-sm text-muted-foreground">{t("notifications.empty")}</p>
          : <ul className="max-h-[min(60dvh,28rem)] divide-y overflow-y-auto overscroll-contain">
            {notices.map(n => {
              const mascot = guessMascotFromText(n.title + " " + n.message);
              return <li key={n.id} className={"flex min-w-0 items-start gap-3 px-4 py-3 " + (n.read ? "" : "bg-primary/5")}>
                <img src={mascot.image} alt="" className="h-9 w-9 shrink-0 rounded-xl bg-muted object-cover" />
                <div className="min-w-0 flex-1 break-words">
                  <p className="text-sm font-semibold">{n.title}{!n.read && <span className="sr-only"> — {copy.unread}</span>}</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{n.message}</p>
                  <time dateTime={n.created_at} className="mt-1 block text-xs text-muted-foreground">{new Date(n.created_at).toLocaleDateString(i18n.resolvedLanguage)}</time>
                </div>
                {!n.read && <span aria-hidden="true" className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" />}
              </li>;
            })}
          </ul>}
      </PopoverContent>
    </Popover>
  );
}
