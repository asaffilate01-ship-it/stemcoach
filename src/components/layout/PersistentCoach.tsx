import { MascotAvatar } from "@/components/ui/mascot-avatar";
import { MessageCircle } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { usePreferredCoach } from "@/hooks/usePreferredCoach";
import { useTranslation } from "react-i18next";

const hiddenRoutes = new Set(["/", "/home", "/auth", "/reset-password", "/privacy", "/terms", "/cookies"]);

export function PersistentCoach() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { preferredCoach, preferredCoachId, loading: preferenceLoading } = usePreferredCoach();
  const location = useLocation();
  const navigate = useNavigate();

  if (!user || preferenceLoading || hiddenRoutes.has(location.pathname) || location.pathname === "/ai-tutor") return null;

  const target = preferredCoachId === "stemcoach"
    ? "/ai-tutor"
    : `/ai-tutor?subject=${encodeURIComponent(preferredCoachId)}`;

  return (
    <button
      type="button"
      onClick={() => navigate(target)}
      className="group fixed bottom-5 right-5 z-40 hidden max-w-[15rem] items-center gap-2 rounded-2xl border border-primary/20 bg-card/95 p-2 pr-3 text-left shadow-lg shadow-primary/10 backdrop-blur transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-xl lg:flex focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={t("coach.askNamed", { name: preferredCoach.name })}
      title={t("coach.askNamed", { name: preferredCoach.name })}
    >
      <span className="relative block h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-primary/10 ring-2 ring-primary/10">
        <MascotAvatar mascot={preferredCoach} decorative className="h-full w-full" />
      </span>
      <span className="hidden min-w-0 sm:block">
        <span className="block truncate text-[10px] font-bold uppercase tracking-wider text-primary">{t("coach.persistent")}</span>
        <span className="flex items-center gap-1 text-xs font-semibold">
          <MessageCircle className="h-3 w-3" /> {t("coach.askNamed", { name: preferredCoach.name })}
        </span>
      </span>
    </button>
  );
}
