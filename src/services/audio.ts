/**
 * Dezente Soundeffekte und optionale Hintergrundmusik – vollständig im Browser erzeugt (WebAudio),
 * keine Audiodateien, kein Autoplay: Klänge entstehen nur nach einer Aktion des Kindes.
 */
let ctx: AudioContext | null = null;
let enabledSfx = true;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", gain = 0.08): void {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t = c.currentTime + start;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export type Sfx = "correct" | "try" | "tap" | "stamp" | "reward" | "snap";

export function setSfxEnabled(on: boolean): void {
  enabledSfx = on;
}

export function sfx(kind: Sfx): void {
  if (!enabledSfx) return;
  switch (kind) {
    case "correct":
      tone(660, 0, 0.18, "triangle");
      tone(880, 0.1, 0.25, "triangle");
      break;
    case "try":
      tone(330, 0, 0.22, "sine", 0.06);
      tone(294, 0.12, 0.25, "sine", 0.05);
      break;
    case "tap":
      tone(520, 0, 0.06, "sine", 0.04);
      break;
    case "snap":
      tone(440, 0, 0.08, "square", 0.03);
      tone(660, 0.05, 0.12, "triangle", 0.05);
      break;
    case "stamp":
      tone(140, 0, 0.18, "sine", 0.14);
      tone(90, 0.02, 0.2, "triangle", 0.08);
      break;
    case "reward":
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.3, "triangle", 0.06));
      break;
  }
}

// ---------- ruhige, generative Hintergrundmusik ----------
let musicTimer: ReturnType<typeof setInterval> | undefined;
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659];

export function setMusic(on: boolean): void {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = undefined;
  }
  if (!on) return;
  let step = 0;
  const play = () => {
    const c = ac();
    if (!c || document.visibilityState !== "visible") return;
    const base = SCALE[[0, 3, 4, 2][Math.floor(step / 8) % 4] as number] as number;
    if (step % 4 === 0) tone(base / 2, 0, 1.6, "sine", 0.025);
    const n = SCALE[(step * 5 + Math.floor(step / 3)) % SCALE.length] as number;
    if (step % 2 === 0) tone(n, 0, 0.7, "triangle", 0.018);
    step++;
  };
  play();
  musicTimer = setInterval(play, 420);
}
