// Synthesized ringtone (incoming) and ringback (outgoing) using Web Audio.
import { alertsSilenced } from "@/lib/alert-preferences";
let ctx: AudioContext | null = null;
let timer: number | null = null;
const tones = new Set<OscillatorNode>();
let lastDing = 0;

function audio() {
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new C();
  }
  void ctx.resume().catch(() => undefined);
  return ctx;
}

/** Unlock audio on first tap so iOS lets the ringtone play later. */
export function primeAudio() {
  if (typeof window === "undefined") return;
  const unlock = () => {
    try { audio(); } catch { /* ignore */ }
  };
  window.addEventListener("pointerdown", unlock, { once: true });
  window.addEventListener("keydown", unlock, { once: true });
  return () => {
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };
}

function tone(freqs: number[], start: number, dur: number, vol: number) {
  const a = audio();
  const g = a.createGain();
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(vol, start + 0.02);
  g.gain.setValueAtTime(vol, start + dur - 0.03);
  g.gain.linearRampToValueAtTime(0, start + dur);
  g.connect(a.destination);
  let remaining = freqs.length;
  for (const f of freqs) {
    const o = a.createOscillator();
    o.type = "sine";
    o.frequency.value = f;
    o.connect(g);
    tones.add(o);
    o.onended = () => { tones.delete(o); o.disconnect(); remaining -= 1; if (remaining === 0) g.disconnect(); };
    o.start(start);
    o.stop(start + dur);
  }
}

export function startRinging(mode: "incoming" | "outgoing") {
  stopRinging();
  if (mode === "incoming" && alertsSilenced()) return;
  try {
    const play = () => {
      const t = audio().currentTime + 0.05;
      if (mode === "incoming") {
        // A distinct telephone dial tone, at a consistent application gain.
        tone([350, 440], t, 1.2, 0.18);
        navigator.vibrate?.([400, 200, 400]);
      } else {
        tone([350, 440], t, 1.2, 0.18);
      }
    };
    play();
    timer = window.setInterval(play, mode === "incoming" ? 3000 : 4000);
  } catch { /* audio unavailable */ }
}

export function stopRinging() {
  if (timer !== null) window.clearInterval(timer);
  timer = null;
  for (const o of tones) { try { o.stop(); } catch { /* already stopped */ } }
  tones.clear();
  navigator.vibrate?.(0);
}

export function playDing() {
  if (alertsSilenced() || Date.now() - lastDing < 250) return;
  lastDing = Date.now();
  try {
    const t = audio().currentTime + 0.02;
    // A clear, short ascending chime. OS volume still controls final loudness.
    tone([660], t, 0.12, 0.18);
    tone([880], t + 0.12, 0.12, 0.18);
    tone([1320], t + 0.24, 0.22, 0.18);
  } catch { /* device audio is unavailable */ }
}
