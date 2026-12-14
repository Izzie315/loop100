import { supabase } from "@/integrations/supabase/client";
import { raiseAlert, testDeviceAlert } from "@/lib/alerts.functions";
import { alertsSilenced, saveSilence } from "@/lib/alert-preferences";
import {
  addPendingAlert,
  alertKey,
  parseAlertOutbox,
  removePendingAlert,
  type AlertKind,
  type PendingAlert,
} from "@/lib/alert-outbox";

export const VAPID_PUBLIC =
  "BEMdFFgD8xSgFemW-NaDKGxImHcuBUyYL9paHI-WH-8i7G2ZrtXWabFiM5f8h4HFRvYiN4f3bxJIh6uGcfs7qqE";

export function alertsSupported() {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function isInstalled() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function keyBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Registers the device for alerts and stores its endpoint for this account. */
export async function enableAlerts(accountId: string) {
  if (window.top !== window.self) throw new Error("open-app");
  // Safari requires this prompt before any asynchronous work loses the tap.
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("denied");
  const reg = await navigator.serviceWorker.register("/push-sw.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(VAPID_PUBLIC),
    }));
  try {
    await saveEndpoint(accountId, sub);
  } catch (error) {
    // An endpoint saved by a previous account cannot be reassigned under RLS.
    if (!error || typeof error !== "object" || !("code" in error) || error.code !== "42501") throw error;
    if (!(await sub.unsubscribe())) throw new Error("registration-conflict");
    const renewed = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC) });
    await saveEndpoint(accountId, renewed);
  }
  await setAlertsSilenced(false);
}

async function saveEndpoint(accountId: string, sub: PushSubscription) {
  const j = sub.toJSON();
  if (!j.keys?.["p256dh"] || !j.keys["auth"]) throw new Error("invalid-subscription");
  const { error } = await supabase.from("push_endpoints").upsert({
    endpoint: sub.endpoint,
    account_id: accountId,
    p256dh: j.keys?.["p256dh"] ?? "",
    auth_key: j.keys?.["auth"] ?? "",
  }, { onConflict: "endpoint" });
  if (error) throw error;
}

/** Re-saves this device's existing registration (e.g. after signing in again). */
export async function refreshAlerts(accountId: string) {
  if (alertsSilenced() || !alertsSupported() || Notification.permission !== "granted") return false;
  const reg = await navigator.serviceWorker.getRegistration("/");
  if (!reg) return false;
  const sub = await reg.pushManager.getSubscription();
  if (!sub) return false;
  await saveEndpoint(accountId, sub);
  return true;
}

export async function setAlertsSilenced(silenced: boolean) {
  // The worker checks the same durable flag, including pushes already queued.
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("tl-alert-preferences", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("settings");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("settings", "readwrite");
      tx.objectStore("settings").put(silenced, "silenced");
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    };
  });
  saveSilence(silenced);
}

export async function testAlerts() {
  if (alertsSilenced()) throw new Error("silenced");
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) throw new Error("not-registered");
  const result = await testDeviceAlert({ data: { endpoint: sub.endpoint } });
  if (result.accepted === 0) throw new Error("push-rejected");
}

export async function silenceAlerts(accountId: string) {
  await setAlertsSilenced(true);
  const reg = await navigator.serviceWorker?.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  // Safari does not reliably honor NotificationOptions.silent, so stop pushes
  // for this device rather than relying on the worker's silent option alone.
  if (!(await sub.unsubscribe())) throw new Error("unsubscribe-failed");
  const { error } = await supabase.from("push_endpoints").delete()
    .eq("endpoint", sub.endpoint).eq("account_id", accountId);
  if (error) throw error;
}

/** Fire-and-forget: notify the other side(s). Never blocks delivery. */
export function notifyParty(kind: "note" | "loop" | "call", id: string) {
  void raiseAlert({ data: { kind, id } }).catch(() => {
    console.error("TalkLoop alert delivery failed");
  });
}
