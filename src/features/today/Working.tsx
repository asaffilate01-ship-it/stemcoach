import { useEffect, useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export function Working({
  prompt,
  owner,
  de,
}: {
  prompt: string;
  owner: string;
  de: boolean;
}) {
  const [image, setImage] = useState("");
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [consent, setConsent] = useState(false);
  const [file, setFile] = useState<File>();
  const { user } = useAuth();
  const enabled =
    import.meta.env.VITE_WORKING_HINTS === "true" &&
    user?.app_metadata?.working_hints === true;
  useEffect(() => {
    let active = true;
    setImage("");
    setError(false);
    setHint("");
    setConsent(false);
    if (!file) return;
    async function resize(photo: File) {
      if (!/^image\/(jpeg|png|webp)$/.test(photo.type) || photo.size > 12000000)
        throw Error();
      const bitmap = await createImageBitmap(photo);
      try {
        if (bitmap.width * bitmap.height > 32000000) throw Error();
        const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) throw Error();
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const url = canvas.toDataURL("image/jpeg", 0.78);
        if (url.length > 1800000 || !url.startsWith("data:image/jpeg;base64,"))
          throw Error();
        if (active) setImage(url);
      } finally {
        bitmap.close();
      }
    }
    void resize(file).catch(() => {
      if (active) setError(true);
    });
    return () => {
      active = false;
    };
  }, [file]);
  async function check() {
    if (!enabled || busy || !consent || !image) return;
    setBusy(true);
    setError(false);
    try {
      const session = await supabase.auth.getSession();
      if (session.data.session?.user.id !== owner) throw Error();
      const { data, error } = await supabase.functions.invoke("working-hint", {
        headers: {
          Authorization: "Bearer " + session.data.session.access_token,
        },
        body: {
          owner,
          image,
          prompt,
          language: de ? "de" : "en",
          consent: true,
        },
      });
      if (error || typeof data?.hint !== "string" || !data.hint.trim())
        throw Error();
      setHint(data.hint);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="rounded-xl border border-dashed p-3 text-sm">
      <label className="relative flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg bg-secondary font-semibold focus-within:ring-2">
        <Camera size={18} />
        {de ? "Rechenweg fotografieren" : "Photograph your working"}
        <input
          className="absolute inset-0 w-full cursor-pointer opacity-0"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          disabled={busy}
          onChange={(e) => {
            const f = e.currentTarget.files?.[0];
            if (f) setFile(f);
            e.currentTarget.value = "";
          }}
        />
      </label>
      <p className="mt-2 text-xs text-muted-foreground">
        {de
          ? "Nur die Aufgabe aufnehmen. Keine Namen oder Gesichter."
          : "Keep names and faces out of the frame. JPEG, PNG or WebP up to 12 MB."}
      </p>
      {image && (
        <div className="mt-3 space-y-3">
          <img
            src={image}
            alt={de ? "Dein Rechenweg" : "Your working"}
            className="max-h-80 w-full rounded-lg object-contain"
          />
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => setFile(undefined)}
          >
            <Trash2 size={16} />
            {de ? "Entfernen" : "Remove photo"}
          </Button>
          {enabled ? (
            <>
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={consent}
                  disabled={busy}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                {de
                  ? "Foto und Frage für einen KI-Hinweis an Lovable und Google senden."
                  : "Send this photo and question to Lovable and Google for an AI hint. Check the hint before relying on it."}
              </label>
              <Button disabled={!consent || busy} onClick={check}>
                {busy ? "…" : de ? "Hinweis anfordern" : "Get a guided hint"}
              </Button>
              {hint && (
                <p
                  role="status"
                  className="break-words rounded-lg bg-muted p-3"
                >
                  {hint}
                </p>
              )}
            </>
          ) : (
            <p>
              {de
                ? "Lokale Vorschau. Antworte unten und vergleiche den Lösungsweg."
                : "Private preview only. Enter your answer below, then compare your working with the explanation."}
            </p>
          )}
        </div>
      )}
      {error && (
        <p role="alert">
          {de
            ? "Foto nicht lesbar oder Dienst nicht verfügbar."
            : "Couldn’t read the photo or get a hint. Try a smaller image or answer below."}
        </p>
      )}
    </div>
  );
}
