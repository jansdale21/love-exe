// ------------------------------------------------------------------
// Gentle synthesized sound effects (original — pure WebAudio, no assets).
// Respects the persisted mute preference.
// ------------------------------------------------------------------

type SfxName =
  | "click"
  | "start"
  | "turn"
  | "paddle"
  | "wall"
  | "score"
  | "hit"
  | "count"
  | "go"
  | "win"
  | "lose"
  | "unlock"
  | "celebrate"
  | "accept"
  | "heart";

const ENABLE_KEY = "loveexe.sfx.v1";

let enabled = true;
try {
  enabled = localStorage.getItem(ENABLE_KEY) !== "off";
} catch {
  /* ignore */
}

let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const Ctor =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function isSfxEnabled(): boolean {
  return enabled;
}

export function setSfxEnabled(value: boolean): void {
  enabled = value;
  try {
    localStorage.setItem(ENABLE_KEY, value ? "on" : "off");
  } catch {
    /* ignore */
  }
}

interface ToneOpts {
  freq: number;
  dur?: number;
  type?: OscillatorType;
  gain?: number;
  delay?: number;
  slideTo?: number;
}

function tone({ freq, dur = 0.12, type = "sine", gain = 0.12, delay = 0, slideTo }: ToneOpts): void {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playSfx(name: SfxName): void {
  if (!enabled) return;
  switch (name) {
    case "click":
      tone({ freq: 740, dur: 0.07, type: "triangle", gain: 0.07 });
      break;
    case "start":
      tone({ freq: 392, dur: 0.16, slideTo: 587, type: "triangle", gain: 0.11 });
      tone({ freq: 784, dur: 0.18, delay: 0.12, gain: 0.09 });
      break;
    case "turn":
      tone({ freq: 290 + Math.random() * 90, dur: 0.06, type: "square", gain: 0.04 });
      break;
    case "paddle":
      tone({ freq: 520, dur: 0.05, gain: 0.09 });
      break;
    case "wall":
      tone({ freq: 330, dur: 0.04, gain: 0.05 });
      break;
    case "score":
      tone({ freq: 523, dur: 0.1, gain: 0.09 });
      tone({ freq: 784, dur: 0.14, delay: 0.09, gain: 0.09 });
      break;
    case "hit":
      tone({ freq: 880, dur: 0.06, gain: 0.08 });
      tone({ freq: 1320, dur: 0.09, delay: 0.04, gain: 0.06 });
      break;
    case "count":
      tone({ freq: 660, dur: 0.09, type: "triangle", gain: 0.08 });
      break;
    case "go":
      tone({ freq: 990, dur: 0.16, type: "triangle", gain: 0.1 });
      break;
    case "win":
      [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, dur: 0.16, delay: i * 0.11, type: "triangle", gain: 0.1 }));
      break;
    case "lose":
      tone({ freq: 392, dur: 0.22, slideTo: 262, gain: 0.08 });
      break;
    case "unlock":
      [659, 784, 988, 1319].forEach((f, i) => tone({ freq: f, dur: 0.32, delay: i * 0.14, gain: 0.08 }));
      break;
    case "celebrate":
      [523, 659, 784, 1046, 1319].forEach((f, i) =>
        tone({ freq: f, dur: 0.34, delay: i * 0.08, type: "triangle", gain: 0.07 }),
      );
      break;
    case "accept":
      tone({ freq: 587, dur: 0.12, gain: 0.09 });
      tone({ freq: 880, dur: 0.2, delay: 0.1, gain: 0.09 });
      break;
    case "heart":
      tone({ freq: 1046, dur: 0.05, gain: 0.045 });
      break;
  }
}
