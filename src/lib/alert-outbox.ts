export type AlertKind = "note" | "loop" | "call";

export type PendingAlert = {
  accountId: string;
  kind: AlertKind;
  id: string;
};

const kinds = new Set<AlertKind>(["note", "loop", "call"]);

export function alertKey(alert: PendingAlert) {
  return `${alert.accountId}:${alert.kind}:${alert.id}`;
}

export function parseAlertOutbox(raw: string | null): PendingAlert[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    const unique = new Map<string, PendingAlert>();
    for (const entry of value) {
      if (!entry || typeof entry !== "object") continue;
      const candidate = entry as Record<string, unknown>;
      if (
        typeof candidate["accountId"] !== "string" ||
        typeof candidate["id"] !== "string" ||
        typeof candidate["kind"] !== "string" ||
        !kinds.has(candidate["kind"] as AlertKind)
      ) continue;
      const alert: PendingAlert = {
        accountId: candidate["accountId"],
        kind: candidate["kind"] as AlertKind,
        id: candidate["id"],
      };
      unique.set(alertKey(alert), alert);
    }
    return [...unique.values()];
  } catch {
    return [];
  }
}

export function addPendingAlert(list: PendingAlert[], alert: PendingAlert) {
  return list.some((entry) => alertKey(entry) === alertKey(alert)) ? list : [...list, alert];
}

export function removePendingAlert(list: PendingAlert[], alert: PendingAlert) {
  return list.filter((entry) => alertKey(entry) !== alertKey(alert));
}
