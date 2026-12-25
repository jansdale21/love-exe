import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, RotateCcw, Shuffle, Square, Timer } from "lucide-react";
import { toast } from "sonner";
import { generateScrambleNotation } from "@/games/cube/engine";
import { useMusic } from "@/lib/MusicProvider";
import { formatClock, formatSeconds, loadCubeSolves, parseTimeEntry, quest, saveCubeSolves } from "@/lib/quest";
import { playSfx } from "@/lib/sfx";
import VictoryOverlay from "@/components/VictoryOverlay";
import FadeIn from "@/components/FadeIn";
import { appConfig } from "@/config/appConfig";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Mission 01 — physical Rubik's Cube timer: five solves, mean ≤ 25s.

type TimerState = "idle" | "running" | "stopped";
const PASS_AVG = 25;

function MiniCubeIcon() {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
      <polygon points="22,4 40,13 22,22 4,13" fill="#FFD9E7" stroke="#E64980" strokeWidth="1.5" />
      <polygon points="4,13 22,22 22,42 4,33" fill="#F783AC" stroke="#E64980" strokeWidth="1.5" />
      <polygon points="40,13 22,22 22,42 40,33" fill="#D0BFFF" stroke="#E64980" strokeWidth="1.5" />
    </svg>
  );
}

export default function CubeMission() {
  const navigate = useNavigate();
  const music = useMusic();
  const musicRef = useRef(music);
  musicRef.current = music;

  const [solves, setSolves] = useState<number[]>(loadCubeSolves);
  const [almost, setAlmost] = useState(false);
  const [victory, setVictory] = useState(false);
  const [timerState, setTimerState] = useState<TimerState>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [notation, setNotation] = useState(() => generateScrambleNotation());
  const [manual, setManual] = useState("");
  const tickRef = useRef<number | null>(null);
  const startRef = useRef(0);
  const stateRef = useRef<TimerState>("idle");

  const addSolve = (t: number) => {
    if (solves.length >= 5) return;
    const next = [...solves, t];
    setSolves(next);
    saveCubeSolves(next);
    setNotation(generateScrambleNotation());
    toast.success(`Solve ${next.length} recorded — ${formatSeconds(t)} ♡`);
    if (next.length === 5) {
      const avg = next.reduce((a, b) => a + b, 0) / 5;
      if (avg <= PASS_AVG) {
        quest.complete("cubeMaster");
        setVictory(true);
        playSfx("win");
      } else {
        setAlmost(true);
        playSfx("lose");
      }
    }
  };

  const clearTick = () => {
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
  };

  const start = () => {
    if (solves.length >= 5) return;
    clearTick();
    setElapsed(0);
    stateRef.current = "running";
    setTimerState("running");
    startRef.current = performance.now();
    tickRef.current = window.setInterval(() => setElapsed(performance.now() - startRef.current), 37);
    playSfx("count");
    musicRef.current.duck(0.12);
  };
  const stop = () => {
    clearTick();
    if (stateRef.current === "running") setElapsed(performance.now() - startRef.current);
    stateRef.current = "stopped";
    setTimerState("stopped");
    musicRef.current.restoreVolume();
  };
  const reset = () => {
    clearTick();
    stateRef.current = "idle";
    setTimerState("idle");
    setElapsed(0);
    musicRef.current.restoreVolume();
  };
  const record = () => {
    const ms = stateRef.current === "running" ? performance.now() - startRef.current : elapsed;
    if (ms <= 200) {
      toast.error("Stop the timer after your solve before recording ♡");
      return;
    }
    reset();
    addSolve(Math.round((ms / 1000) * 100) / 100);
  };

  const startRef2 = useRef(start);
  startRef2.current = start;
  const stopRef = useRef(stop);
  stopRef.current = stop;

  // space bar starts / stops the timer
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "BUTTON"].includes(target.tagName)) return;
      e.preventDefault();
      if (stateRef.current === "running") stopRef.current();
      else startRef2.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(
    () => () => {
      if (tickRef.current) clearInterval(tickRef.current);
      musicRef.current.restoreVolume();
    },
    [],
  );

  const clearSolves = () => {
    reset();
    setSolves([]);
    saveCubeSolves([]);
    setAlmost(false);
    setVictory(false);
    toast("Solve set cleared — fresh start ♡");
  };

  const avg = solves.length > 0 ? solves.reduce((a, b) => a + b, 0) / solves.length : null;
  const finalAvg = solves.length === 5 && avg != null ? avg : null;
  const setDone = solves.length >= 5;

  return (
    <FadeIn className="mx-auto max-w-5xl px-3 pb-28 pt-5 sm:px-6">
      <div className="glass-card mb-5 flex items-center gap-4 p-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/70 bg-white/70">
          <MiniCubeIcon />
        </div>
        <div className="min-w-0">
          <p className="font-pixel text-[10px] text-pastel-purple-deep">MISSION 01</p>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-rose-deep">Cube Master</h1>
          <p className="text-sm text-rose-muted">Grab your real cube — solve five with an average of 25 seconds or less.</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="glass-card p-5 text-center sm:p-8" data-testid="cube-timer-panel">
          <p className="text-[10px] uppercase tracking-wider text-rose-muted">Scramble your cube with</p>
          <p className="mx-auto mt-2 max-w-full overflow-x-auto rounded-2xl bg-[#150D24] px-4 py-4 font-mono text-sm tracking-wider text-[#FFD43B] sm:text-base" data-testid="cube-scramble-notation">
            {notation}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 rounded-full"
            onClick={() => {
              playSfx("click");
              setNotation(generateScrambleNotation());
            }}
            data-testid="cube-new-scramble-button"
          >
            <Shuffle className="mr-1 h-3.5 w-3.5" /> New Scramble
          </Button>

          <p className="mt-6 font-pixel text-3xl text-heart sm:text-4xl" data-testid="cube-physical-timer">
            {formatClock(elapsed)}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {timerState !== "running" ? (
              <Button onClick={start} disabled={setDone} className="btn-love rounded-full px-6" data-testid="cube-physical-start-button">
                <Timer className="mr-1 h-4 w-4" /> Start Timer
              </Button>
            ) : (
              <Button onClick={stop} variant="destructive" className="rounded-full px-6" data-testid="cube-physical-stop-button">
                <Square className="mr-1 h-4 w-4" /> Stop Timer
              </Button>
            )}
            <Button onClick={record} variant="outline" className="rounded-full" disabled={timerState === "idle" || setDone} data-testid="cube-physical-record-button">
              Record Solve
            </Button>
            <Button onClick={reset} variant="ghost" className="rounded-full" aria-label="Reset timer" data-testid="cube-physical-reset-button">
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
          <p className="mt-3 text-xs text-rose-muted">Space bar starts / stops too · or type a time by hand</p>

          <div className="mx-auto mt-4 flex max-w-xs items-center gap-2">
            <Input
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && document.getElementById("cube-manual-add")?.click()}
              placeholder="e.g. 24.50 or 1:05.30"
              inputMode="decimal"
              disabled={setDone}
              className="rounded-full bg-white/80 text-center"
              data-testid="cube-manual-time-input"
              aria-label="Manual solve time in seconds"
            />
            <Button
              id="cube-manual-add"
              variant="outline"
              size="icon"
              className="shrink-0 rounded-full"
              disabled={setDone}
              onClick={() => {
                const t = parseTimeEntry(manual);
                if (t == null) {
                  toast.error("Enter a valid time like 24.50 or 1:05.30");
                  return;
                }
                setManual("");
                addSolve(t);
              }}
              data-testid="cube-manual-add-button"
              aria-label="Add manual time"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="glass-card p-4 text-center">
            <p className="text-[10px] uppercase tracking-wider text-rose-muted" data-testid="cube-current-solve">
              {setDone ? "Set complete" : `Solve ${solves.length + 1} of 5`}
            </p>
            <p className="mt-1 text-xs text-rose-muted">Scramble → Start → solve → Stop → Record ♡</p>
          </div>

          <div className="grid grid-cols-5 gap-1.5" data-testid="cube-solve-slots">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className={`rounded-xl border px-1 py-2 text-center ${solves[i] != null ? "border-heart/40 bg-heart/10" : "border-white/70 bg-white/60"}`}>
                <p className="text-[9px] uppercase tracking-wider text-rose-muted">#{i + 1}</p>
                <p className="font-pixel text-[10px] text-rose-deep" data-testid={`cube-solve-${i + 1}`}>
                  {solves[i] != null ? solves[i].toFixed(2) : "—"}
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-white/70 bg-white/60 px-4 py-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-rose-muted">Average (5 solves)</p>
              <p className="font-pixel text-sm text-heart" data-testid="cube-average">{avg != null ? `${avg.toFixed(2)}s` : "—"}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider text-rose-muted">Target</p>
              <p className="font-pixel text-sm text-pastel-purple-deep">≤ 25.00s</p>
            </div>
          </div>

          {almost && setDone && (
            <div className="rounded-2xl border border-[#FFD43B]/60 bg-[#FFD43B]/15 px-4 py-3 text-center" data-testid="cube-almost-banner">
              <p className="text-sm font-bold text-rose-deep">Almost there, love! Try another set. ♡</p>
            </div>
          )}
          {solves.length > 0 && (
            <Button variant="outline" size="sm" className="rounded-full" onClick={clearSolves} data-testid="cube-clear-times-button">
              {setDone ? "Try a New Set" : "Clear Times"}
            </Button>
          )}
        </div>
      </div>

      <VictoryOverlay
        open={victory}
        title="Mission 01 Complete!"
        message="Cube Master unlocked. You're amazing, Beh! ♡"
        note={appConfig.loveNotes.cubeMaster}
        stats={[
          { label: "Average", value: finalAvg != null ? `${finalAvg.toFixed(2)}s` : "—" },
          { label: "Solves", value: "5/5" },
          { label: "Target", value: "≤ 25s" },
        ]}
        primaryLabel="Play Again"
        primaryTestId="cube-victory-play-again"
        onPrimary={clearSolves}
        onReturn={() => navigate("/missions")}
      />
    </FadeIn>
  );
}
