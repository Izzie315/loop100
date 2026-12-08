export const SILENCE_KEY = "tl-alerts-silenced";
export const SILENCE_EVENT = "tl-alerts-preference";

export function silenceOf(saved: string | null) {
  return saved === "true";
}

export function alertsSilenced() {
  try {
    return silenceOf(window.localStorage.getItem(SILENCE_KEY));
  } catch {
    return false;
  }
}

export function saveSilence(silenced: boolean) {
  window.localStorage.setItem(SILENCE_KEY, String(silenced));
  window.dispatchEvent(new Event(SILENCE_EVENT));
}