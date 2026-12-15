import { useEffect, useState } from "react";
import { Bell, BellRing, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { alertsSupported, enableAlerts, flushAlertQueue, isInstalled, refreshAlerts, setAlertsSilenced, silenceAlerts, testAlerts } from "@/lib/alerts";
import { alertsSilenced, SILENCE_EVENT } from "@/lib/alert-preferences";

export function AlertsToggle() {
  const { profile } = useAuth();
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [silenced, setSilenced] = useState(false);

  useEffect(() => {
    const sync = () => setSilenced(alertsSilenced());
    sync();
    window.addEventListener(SILENCE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SILENCE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (!profile) return;
    const resume = () => { void flushAlertQueue(profile.id).catch(() => undefined); };
    const onVisible = () => { if (document.visibilityState === "visible") resume(); };
    resume();
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [profile?.id]);

  useEffect(() => {
    if (!profile) return;
    let cancelled = false;
    void refreshAlerts(profile.id).then((ready) => { if (!cancelled) setOn(ready); }).catch(() => {
      if (!cancelled) setOn(false);
    });
    return () => { cancelled = true; };
  }, [profile]);

  const turnOn = async () => {
    if (!profile) return;
    if (!alertsSupported()) {
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
      toast.error(
        ios && !isInstalled()
          ? "On iPhone, first tap Share → Add to Home Screen, then open TalkLoop from that icon."
          : "This browser can't show TalkLoop alerts.",
      );
      return;
    }
    setBusy(true);
    try {
      await enableAlerts(profile.id);
      setOn(true);
      toast.success("Alerts are on for this device.");
    } catch (e) {
      toast.error(
        e instanceof Error && e.message === "denied"
          ? "Alerts are blocked. Allow them in Settings → Notifications → TalkLoop."
           : e instanceof Error && e.message === "open-app"
             ? "Open TalkLoop in its own tab or from its Home Screen icon to allow alerts."
             : "Couldn't turn on alerts here. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const toggleSilence = async () => {
    if (!profile) return;
    setBusy(true);
    try {
      if (!silenced) {
        await silenceAlerts(profile.id);
        setOn(false);
      } else if (alertsSupported()) {
        await enableAlerts(profile.id);
        setOn(true);
      } else {
        await setAlertsSilenced(false);
      }
      toast.success(!silenced ? "Alerts silenced on this device." : "Alert sounds restored on this device.");
    } catch {
      toast.error("Couldn't update device alerts. Check notification permissions and try again.");
    } finally {
      setBusy(false);
    }
  };

  const checkAlerts = async () => {
    setBusy(true);
    try {
      await testAlerts();
      toast.success("Test alert accepted. Banner and sound follow your device's notification settings.");
    } catch {
      setOn(false);
      toast.error("Test alert failed. Tap the bell to register this device again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex shrink-0 items-center">
    <Button
      size="icon"
      variant="ghost"
      className={`h-9 w-9 shrink-0 rounded-full ${on ? "text-primary" : "text-muted-foreground"}`}
      onClick={() => void (on ? checkAlerts() : turnOn())}
      disabled={busy || silenced}
      aria-label={on ? "Test alerts" : "Turn on alerts"}
      title={on ? "Test alerts" : "Turn on alerts"}
    >
      {on ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
    </Button>
    <Button size="icon" variant="ghost" className="h-9 w-9 shrink-0 rounded-full text-muted-foreground"
      onClick={() => void toggleSilence()} disabled={busy} aria-pressed={silenced}
      aria-label={silenced ? "Restore alert sounds" : "Silence alerts on this device"}
      title={silenced ? "Restore alert sounds" : "Silence alerts on this device"}>
      {silenced ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
    </Button>
    </div>
  );
}
