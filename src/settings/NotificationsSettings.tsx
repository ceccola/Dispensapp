import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  disableNotifications,
  enableNotifications,
  getNotificationStatus,
  isEnabledOnDevice,
  type NotificationStatus,
} from "@/notifications/notifications";

export function NotificationsSettings({ uid }: { uid: string }) {
  const [status, setStatus] = useState<NotificationStatus | null>(null);
  const [enabled, setEnabled] = useState(isEnabledOnDevice);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getNotificationStatus()
      .then(setStatus)
      .catch(() => setStatus("unsupported"));
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Errore sconosciuto, riprova");
    } finally {
      setStatus(await getNotificationStatus());
      setEnabled(isEnabledOnDevice());
      setBusy(false);
    }
  }

  if (status === null) return null;
  const active = status === "granted" && enabled;

  return (
    <div className="space-y-2 rounded-lg border p-3">
      <h2 className="font-semibold">Notifiche</h2>
      <p className="text-sm text-muted-foreground">
        Promemoria per confermare i pasti e per il giorno della spesa.
      </p>

      {status === "unsupported" && (
        <p className="text-sm">
          Questo dispositivo non supporta le notifiche. Su iPhone devi prima installare l'app
          (Condividi → Aggiungi a Home) e aprirla dall'icona.
        </p>
      )}

      {status === "denied" && (
        <p className="text-sm">
          Hai bloccato le notifiche per questo sito. Per riattivarle consentile dalle
          impostazioni del browser o del telefono, poi ricarica la pagina.
        </p>
      )}

      {(status === "default" || status === "granted") &&
        (active ? (
          <div className="flex items-center justify-between gap-2">
            <Button variant="outline" disabled>
              Notifiche attivate
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => run(() => disableNotifications(uid))}
            >
              Disattiva
            </Button>
          </div>
        ) : (
          <Button disabled={busy} onClick={() => run(() => enableNotifications(uid))}>
            Attiva notifiche
          </Button>
        ))}
    </div>
  );
}