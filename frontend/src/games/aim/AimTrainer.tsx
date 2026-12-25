import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { Crosshair, RotateCcw } from "lucide-react";
import VictoryOverlay from "@/components/VictoryOverlay";
import { Button } from "@/components/ui/button";
import { useMusic } from "@/lib/MusicProvider";
import { playSfx } from "@/lib/sfx";
import { appConfig } from "@/config/appConfig";

// Mission 03 — tap the zooming Love Bot 20 times within 20 seconds.
// The bot wanders around the arena, dodges after every hit and reacts
// with a squish, a dizzy face and a little speech bubble.

type Difficulty = "easy" | "normal" | "hard";
type Phase = "idle" | "countdown" | "running" | "won" | "lost";

const TARGETS = 20;
const DURATION = 20;
const SIZES: Record<Difficulty, number> = { easy: 124, normal: 100, hard: 78 };
const SPEEDS: Record<Difficulty, number> = { easy: 140, normal: 205, hard: 285 };
const DIFF_LABEL: Record<Difficulty, string> = { easy: "Easy", normal: "Normal", hard: "Hard" };
const REACTIONS = ["Ouch! ♡", "Hehe!", "Eep!", "Nice shot!", "Boop!", "Hey!", "Again?!", "Wheee!"];

interface Effect {
  id: number;
  x: number;
  y: number;
  kind: "hit" | "miss";
  text?: string;
}

function LoveBot({ hit, size }: { hit: boolean; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="pointer-events-none overflow-visible">
      {/* antenna */}
      <line x1="50" y1="14" x2="50" y2="4" stroke="#B197FC" strokeWidth="3" strokeLinecap="round" />
      <path d="M50 6 c-3-4-9-2-7 3 c1 3 7 6 7 6 s6-3 7-6 c2-5-4-7-7-3z" fill={hit ? "#FF5E97" : "#FF85B2"} transform="translate(0 -6)" />
      {/* ears */}
      <rect x="6" y="40" width="10" height="22" rx="5" fill="#9775FA" />
      <rect x="84" y="40" width="10" height="22" rx="5" fill="#9775FA" />
      {/* head */}
      <rect x="12" y="16" width="76" height="70" rx="28" fill="#D0BFFF" stroke="#9775FA" strokeWidth="3" />
      {/* face screen */}
      <rect x="22" y="28" width="56" height="44" rx="18" fill="#1E1436" />
      {hit ? (
        <>
          <path d="M31 42 l9 6 l-9 6" stroke="#FF85B2" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M69 42 l-9 6 l9 6" stroke="#FF85B2" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="50" cy="63" rx="5" ry="4.5" fill="#FF85B2" />
          <ellipse cx="29" cy="62" rx="5" ry="3" fill="#FF5E97" opacity=".7" />
          <ellipse cx="71" cy="62" rx="5" ry="3" fill="#FF5E97" opacity=".7" />
        </>
      ) : (
        <>
          <ellipse cx="37" cy="47" rx="5.5" ry="7" fill="#74C0FC" />
          <ellipse cx="63" cy="47" rx="5.5" ry="7" fill="#74C0FC" />
          <circle cx="39" cy="44" r="2" fill="#FFFFFF" />
          <circle cx="65" cy="44" r="2" fill="#FFFFFF" />
          <path d="M42 60 q8 7 16 0" stroke="#74C0FC" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </>
      )}
      {/* little feet */}
      <rect x="30" y="86" width="12" height="8" rx="4" fill="#9775FA" />
      <rect x="58" y="86" width="12" height="8" rx="4" fill="#9775FA" />
    </svg>
  );
}

export default function AimTrainer({ onWin, onReturn }: { onWin: () => void; onReturn: () => void }) {
  const music = useMusic();
  const musicRef = useRef(music);
  musicRef.current = music;
  const onWinRef = useRef(onWin);
  onWinRef.current = onWin;

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const botRef = useRef<HTMLButtonElement | null>(null);
  const crosshairRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const cdRef = useRef<number | null>(null);
  const endAtRef = useRef(0);
  const effectIdRef = useRef(0);
  const wonRef = useRef(false);
  const hitTimerRef = useRef<number | null>(null);
  const motionRef = useRef({ x: 0, y: 0, vx: 0, vy: 0, boost: 1, nextTurn: 0, last: 0 });

  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  phaseRef.current = phase;
  const [countValue, setCountValue] = useState(3);
  const [hits, setHits] = useState(0);
  const hitsRef = useRef(0);
  const [misses, setMisses] = useState(0);
  const [timeLeft, setTimeLeft] = useState(DURATION);
  const [effects, setEffects] = useState<Effect[]>([]);
  const [botHit, setBotHit] = useState(false);
  const [squishKey, setSquishKey] = useState(0);
  const [scale, setScale] = useState(1);
  const [finePointer] = useState(() => typeof window !== "undefined" && (window.matchMedia?.("(pointer: fine)").matches ?? false));

  const botSize = Math.max(64, SIZES[difficulty] * scale);
  const botSizeRef = useRef(botSize);
  botSizeRef.current = botSize;
  const speedRef = useRef(SPEEDS[difficulty]);
  speedRef.current = SPEEDS[difficulty] * Math.max(0.7, scale);

  useEffect(() => {
    const el = arenaRef.current;
    if (!el) return;
    const update = () => setScale(Math.max(0.65, Math.min(1.15, el.clientWidth / 640)));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const placeBot = () => {
    const m = motionRef.current;
    const el = botRef.current;
    if (el) el.style.transform = `translate(${m.x - botSizeRef.current / 2}px, ${m.y - botSizeRef.current / 2}px)`;
  };

  const centerBot = useCallback(() => {
    const a = arenaRef.current;
    const m = motionRef.current;
    m.x = (a?.clientWidth ?? 600) / 2;
    m.y = (a?.clientHeight ?? 360) / 2;
    placeBot();
  }, []);

  useEffect(() => {
    centerBot();
  }, [centerBot, scale, difficulty]);

  const randomHeading = (boost = 1) => {
    const m = motionRef.current;
    const angle = Math.random() * Math.PI * 2;
    const sp = speedRef.current * (0.75 + Math.random() * 0.5);
    m.vx = Math.cos(angle) * sp;
    m.vy = Math.sin(angle) * sp;
    m.boost = boost;
    m.nextTurn = performance.now() + 700 + Math.random() * 800;
  };

  const clearTimers = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (cdRef.current != null) {
      clearInterval(cdRef.current);
      cdRef.current = null;
    }
  }, []);

  useEffect(
    () => () => {
      clearTimers();
      if (hitTimerRef.current) clearTimeout(hitTimerRef.current);
      musicRef.current.restoreVolume();
    },
    [clearTimers],
  );

  // pause-free fairness: if the tab is hidden mid-run, reset to idle
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && (phaseRef.current === "running" || phaseRef.current === "countdown")) {
        clearTimers();
        setPhase("idle");
        musicRef.current.restoreVolume();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [clearTimers]);

  const addEffect = (x: number, y: number, kind: "hit" | "miss", text?: string) => {
    effectIdRef.current += 1;
    const id = effectIdRef.current;
    setEffects((prev) => [...prev, { id, x, y, kind, text }]);
    window.setTimeout(() => setEffects((prev) => prev.filter((f) => f.id !== id)), 850);
  };

  const finishWin = useCallback(() => {
    if (wonRef.current) return;
    wonRef.current = true;
    clearTimers();
    setTimeLeft(Math.max(0, (endAtRef.current - performance.now()) / 1000));
    setPhase("won");
    musicRef.current.restoreVolume();
    playSfx("win");
    onWinRef.current();
  }, [clearTimers]);

  const finishLose = useCallback(() => {
    clearTimers();
    setPhase("lost");
    setTimeLeft(0);
    musicRef.current.restoreVolume();
    playSfx("lose");
  }, [clearTimers]);

  const beginRun = useCallback(() => {
    setPhase("running");
    musicRef.current.duck(0.12);
    endAtRef.current = performance.now() + DURATION * 1000;
    randomHeading();
    motionRef.current.last = performance.now();
    const loop = (now: number) => {
      rafRef.current = requestAnimationFrame(loop);
      const m = motionRef.current;
      const dt = Math.min(0.04, (now - m.last) / 1000);
      m.last = now;
      if (now >= m.nextTurn) randomHeading();
      m.boost = 1 + (m.boost - 1) * Math.pow(0.04, dt);
      m.x += m.vx * m.boost * dt;
      m.y += m.vy * m.boost * dt;
      const a = arenaRef.current;
      const half = botSizeRef.current / 2 + 6;
      const w = a?.clientWidth ?? 600;
      const h = a?.clientHeight ?? 360;
      if (m.x < half) { m.x = half; m.vx = Math.abs(m.vx); }
      if (m.x > w - half) { m.x = w - half; m.vx = -Math.abs(m.vx); }
      if (m.y < half) { m.y = half; m.vy = Math.abs(m.vy); }
      if (m.y > h - half) { m.y = h - half; m.vy = -Math.abs(m.vy); }
      placeBot();
      const remain = (endAtRef.current - now) / 1000;
      if (remain <= 0) {
        setTimeLeft(0);
        if (hitsRef.current >= TARGETS) finishWin();
        else finishLose();
        return;
      }
      setTimeLeft(remain);
    };
    rafRef.current = requestAnimationFrame(loop);
  }, [finishLose, finishWin]);

  const resetCounters = () => {
    wonRef.current = false;
    hitsRef.current = 0;
    setHits(0);
    setMisses(0);
    setTimeLeft(DURATION);
    setEffects([]);
    setBotHit(false);
  };

  const backToIdle = useCallback(() => {
    clearTimers();
    resetCounters();
    setPhase("idle");
    centerBot();
    musicRef.current.restoreVolume();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clearTimers, centerBot]);

  const startTraining = () => {
    clearTimers();
    resetCounters();
    centerBot();
    setPhase("countdown");
    let c = 3;
    setCountValue(3);
    playSfx("count");
    cdRef.current = window.setInterval(() => {
      c -= 1;
      setCountValue(c);
      if (c <= 0) {
        if (cdRef.current != null) {
          clearInterval(cdRef.current);
          cdRef.current = null;
        }
        playSfx("go");
        beginRun();
      } else {
        playSfx("count");
      }
    }, 750);
  };

  const onBotDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (phase !== "running") return;
    const next = hitsRef.current + 1;
    hitsRef.current = next;
    setHits(next);
    playSfx("hit");
    const a = arenaRef.current;
    const m = motionRef.current;
    const w = a?.clientWidth ?? 600;
    const h = a?.clientHeight ?? 360;
    addEffect((m.x / w) * 100, (m.y / h) * 100, "hit", REACTIONS[Math.floor(Math.random() * REACTIONS.length)]);
    setBotHit(true);
    setSquishKey((k) => k + 1);
    if (hitTimerRef.current) clearTimeout(hitTimerRef.current);
    hitTimerRef.current = window.setTimeout(() => setBotHit(false), 380);
    if (next >= TARGETS) {
      finishWin();
    } else {
      randomHeading(1.9); // playful dodge after every hit
    }
  };

  const onArenaDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (phase !== "running") return;
    if ((e.target as HTMLElement).closest("[data-target='true']")) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setMisses((n) => n + 1);
    addEffect(((e.clientX - rect.left) / rect.width) * 100, ((e.clientY - rect.top) / rect.height) * 100, "miss");
    playSfx("wall");
  };

  const onArenaMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const cross = crosshairRef.current;
    if (!cross) return;
    const rect = e.currentTarget.getBoundingClientRect();
    cross.style.transform = `translate(${e.clientX - rect.left - 15}px, ${e.clientY - rect.top - 15}px)`;
  };

  const totalShots = hits + misses;
  const accuracy = totalShots > 0 ? Math.round((hits / totalShots) * 100) : 100;
  const active = phase === "running" || phase === "countdown";

  return (
    <div className="glass-card p-4 sm:p-6" data-testid="aim-game">
      {/* HUD */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-white/70 bg-white/70 px-3 py-1.5 font-pixel text-[10px] text-heart" data-testid="aim-hits">♥ {hits}/{TARGETS}</span>
          <span className={`rounded-full border border-white/70 bg-white/70 px-3 py-1.5 font-pixel text-[10px] ${phase === "running" && timeLeft < 5 ? "text-[#E03131]" : "text-rose-deep"}`} data-testid="aim-timer">
            {phase === "countdown" ? "READY" : `${timeLeft.toFixed(1)}s`}
          </span>
          <span className="rounded-full border border-white/70 bg-white/70 px-3 py-1.5 font-pixel text-[10px] text-pastel-purple-deep" data-testid="aim-accuracy">{accuracy}%</span>
          <span className="rounded-full border border-white/70 bg-white/70 px-3 py-1.5 font-pixel text-[10px] text-rose-muted" data-testid="aim-misses">miss {misses}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {(["easy", "normal", "hard"] as Difficulty[]).map((d) => (
            <button
              key={d}
              onClick={() => {
                playSfx("click");
                setDifficulty(d);
              }}
              disabled={active}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${difficulty === d ? "bg-heart text-white" : "border border-white/70 bg-white/70 text-rose-deep hover:bg-white"} disabled:opacity-50`}
              data-testid={`aim-difficulty-${d}`}
              aria-pressed={difficulty === d}
            >
              {DIFF_LABEL[d]}
            </button>
          ))}
        </div>
      </div>

      {/* arena */}
      <div
        ref={arenaRef}
        onPointerDown={onArenaDown}
        onPointerMove={onArenaMove}
        className="relative overflow-hidden rounded-2xl border-2 border-[#B197FC]/40"
        style={{
          aspectRatio: "16 / 10",
          touchAction: "none",
          cursor: phase === "running" && finePointer ? "none" : "default",
          background:
            "radial-gradient(600px 300px at 70% 0%, rgba(116,192,252,.25), transparent 60%), radial-gradient(500px 320px at 20% 100%, rgba(255,94,151,.22), transparent 60%), linear-gradient(160deg, #1E1436 0%, #150D24 100%)",
          boxShadow: "0 0 44px -14px rgba(177,151,252,.65), inset 0 0 80px rgba(21,13,36,.9)",
        }}
        data-testid="aim-arena"
      >
        <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-25" aria-hidden="true">
          <line x1="0" y1="18%" x2="100%" y2="18%" stroke="#74C0FC" strokeWidth="1" />
          <line x1="0" y1="82%" x2="100%" y2="82%" stroke="#FF5E97" strokeWidth="1" />
          <line x1="25%" y1="0" x2="25%" y2="100%" stroke="#B197FC" strokeWidth="1" />
          <line x1="75%" y1="0" x2="75%" y2="100%" stroke="#B197FC" strokeWidth="1" />
        </svg>

        {phase === "running" && finePointer && (
          <div ref={crosshairRef} className="pointer-events-none absolute left-0 top-0 z-20" aria-hidden="true">
            <svg width="30" height="30" viewBox="0 0 30 30">
              <circle cx="15" cy="15" r="8" fill="none" stroke="#FF8FBB" strokeWidth="1.4" />
              <line x1="15" y1="0" x2="15" y2="8" stroke="#FF8FBB" strokeWidth="1.4" />
              <line x1="15" y1="22" x2="15" y2="30" stroke="#FF8FBB" strokeWidth="1.4" />
              <line x1="0" y1="15" x2="8" y2="15" stroke="#FF8FBB" strokeWidth="1.4" />
              <line x1="22" y1="15" x2="30" y2="15" stroke="#FF8FBB" strokeWidth="1.4" />
              <circle cx="15" cy="15" r="1.4" fill="#FF8FBB" />
            </svg>
          </div>
        )}

        {/* Love Bot */}
        <button
          ref={botRef}
          data-target="true"
          onPointerDown={onBotDown}
          className="absolute left-0 top-0 z-10 rounded-full"
          style={{ width: botSize, height: botSize, cursor: phase === "running" ? (finePointer ? "none" : "pointer") : "default", filter: "drop-shadow(0 0 18px rgba(177,151,252,.55))" }}
          aria-label="Love Bot"
          data-testid="aim-bot"
        >
          <span key={squishKey} className={`block ${squishKey > 0 ? "bot-squish" : ""}`}>
            <span className={`block ${active ? "" : "bot-bob"}`}>
              <LoveBot hit={botHit} size={botSize} />
            </span>
          </span>
        </button>

        {effects.map((f) => (
          <span key={f.id} className="pointer-events-none absolute z-20" style={{ left: `${f.x}%`, top: `${f.y}%`, transform: "translate(-50%, -50%)" }} aria-hidden="true">
            <span className="hit-ring block rounded-full" style={{ width: f.kind === "hit" ? botSize * 0.9 : 36, height: f.kind === "hit" ? botSize * 0.9 : 36, borderColor: f.kind === "hit" ? "rgba(255,94,151,.9)" : "rgba(177,151,252,.7)" }} />
            {f.text && (
              <span className="bot-bubble absolute left-1/2 whitespace-nowrap rounded-full bg-white px-2.5 py-1 font-heading text-xs font-extrabold text-heart shadow-lg" style={{ top: -botSize * 0.55 }}>
                {f.text}
              </span>
            )}
          </span>
        ))}

        {phase === "idle" && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-end gap-3 bg-[#150D24]/45 p-4 pb-6 text-center backdrop-blur-[1px]">
            <Crosshair className="h-6 w-6 text-[#FF8FBB]" />
            <p className="font-pixel text-xs text-[#FF85B2] sm:text-sm">Hit Love Bot {TARGETS} times in {DURATION} seconds</p>
            <p className="max-w-xs text-xs text-[#D6C7E8]">He zooms around and dodges after every hit — {DIFF_LABEL[difficulty]} mode ♡</p>
            <Button onClick={startTraining} className="btn-love rounded-full px-6" data-testid="aim-start-button">
              Start Training ♡
            </Button>
          </div>
        )}
        {phase === "countdown" && (
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center" data-testid="aim-countdown">
            <span className="font-pixel text-6xl text-[#FF85B2] drop-shadow-[0_0_18px_rgba(255,94,151,.8)]">{countValue > 0 ? countValue : "GO!"}</span>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-center gap-2">
        {active && (
          <>
            <Button onClick={startTraining} variant="outline" className="rounded-full" data-testid="aim-restart-button">
              <RotateCcw className="mr-1 h-4 w-4" /> Restart
            </Button>
            <Button onClick={backToIdle} variant="ghost" className="rounded-full" data-testid="aim-quit-button">
              Quit
            </Button>
          </>
        )}
        {phase === "won" && <p className="text-sm font-bold text-heart">Love Bot is officially dizzy ♡</p>}
        {phase === "lost" && <p className="text-sm font-bold text-rose-deep">Time expired — so close!</p>}
      </div>

      <VictoryOverlay
        open={phase === "won"}
        title="Mission 03 Complete!"
        message="Aim Trainer mastered! ♡"
        note={appConfig.loveNotes.aimTrainer}
        stats={[
          { label: "Bot Hits", value: `${hits}/${TARGETS}` },
          { label: "Time Remaining", value: `${Math.max(0, timeLeft).toFixed(1)}s` },
          { label: "Accuracy", value: `${accuracy}%` },
        ]}
        primaryLabel="Retry Training"
        primaryTestId="aim-victory-retry"
        onPrimary={backToIdle}
        onReturn={() => onReturn()}
      />
      <VictoryOverlay
        open={phase === "lost"}
        tone="lose"
        title="Time's Up!"
        message="Almost there, Beh! Try again. ♡"
        stats={[
          { label: "Bot Hits", value: `${hits}/${TARGETS}` },
          { label: "Accuracy", value: `${accuracy}%` },
          { label: "Misses", value: String(misses) },
        ]}
        primaryLabel="Retry Training"
        primaryTestId="aim-defeat-retry"
        onPrimary={startTraining}
        onReturn={() => onReturn()}
      />
    </div>
  );
}
