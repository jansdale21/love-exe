import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { motion } from "motion/react";
import PixelHeart from "@/components/PixelHeart";
import VictoryOverlay from "@/components/VictoryOverlay";
import { Button } from "@/components/ui/button";
import { useMusic } from "@/lib/MusicProvider";
import { playSfx } from "@/lib/sfx";
import { appConfig } from "@/config/appConfig";

// Neon ping pong: Player One (pink) vs Love Bot (lavender), first to 5.
// Real-time physics on canvas; mouse / touch / W-S / arrow-key controls.

const W = 640;
const H = 400;
const PADDLE_H = 84;
const RACKET_RX = 14; // half-width of the racket blade
const PADDLE_MARGIN = 40;
const BALL_R = 8;
const WIN_SCORE = 5;
const PLAYER_CX = PADDLE_MARGIN + RACKET_RX;
const BOT_CX = W - PADDLE_MARGIN - RACKET_RX;
const PLAYER_PLANE = PLAYER_CX + RACKET_RX;
const BOT_PLANE = BOT_CX - RACKET_RX;
// Love Bot reacts later and moves a little slower, so rallies are easier to win.
const BOT_SPEED = 145;
const BOT_REACT_X = W * 0.62;
const BOT_NOISE = 75;
const PLAYER_KEY_SPEED = 470;
const START_SPEED = 285;
const MAX_SPEED = 520;
const SPEED_UP = 1.025;

type Phase = "idle" | "countdown" | "playing" | "point" | "paused" | "over";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  color: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function heartPath(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-8, -2, -5.5, -9, 0, -4);
  ctx.bezierCurveTo(5.5, -9, 8, -2, 0, 5);
  ctx.closePath();
}

export default function PingPongGame({ onWin, onReturn }: { onWin: () => void; onReturn: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const music = useMusic();
  const musicRef = useRef(music);
  musicRef.current = music;
  const onWinRef = useRef(onWin);
  onWinRef.current = onWin;
  const onReturnRef = useRef(onReturn);
  onReturnRef.current = onReturn;
  const winCalledRef = useRef(false);

  const g = useRef({
    phase: "idle" as Phase,
    prevPhase: null as Phase | null,
    playerY: H / 2,
    pointerY: null as number | null,
    keys: { up: false, down: false },
    botY: H / 2,
    botNoise: 0,
    ball: { x: W / 2, y: H / 2, vx: 0, vy: 0, rotation: 0, spin: 0 },
    scoreP: 0,
    scoreB: 0,
    countdown: 3,
    nextAt: 0,
    serveDir: (Math.random() < 0.5 ? 1 : -1) as 1 | -1,
    particles: [] as Particle[],
    trail: [] as Array<{ x: number; y: number }>,
    won: false,
  });

  const [ui, setUi] = useState({ phase: "idle" as Phase, scoreP: 0, scoreB: 0, countdown: 3, won: false });
  const syncUi = useCallback(() => {
    const s = g.current;
    setUi({
      phase: s.phase,
      scoreP: s.scoreP,
      scoreB: s.scoreB,
      countdown: s.countdown,
      won: s.won,
    });
  }, []);
  const syncUiRef = useRef(syncUi);
  syncUiRef.current = syncUi;

  const startCountdown = useCallback(
    (full: boolean) => {
      const s = g.current;
      if (full) {
        s.countdown = 3;
      } else if (s.countdown <= 0) {
        s.countdown = 1;
      }
      s.phase = "countdown";
      s.nextAt = performance.now() + 750;
      playSfx("count");
      musicRef.current.duck(0.12);
      syncUiRef.current();
    },
    [],
  );

  const restart = useCallback(() => {
    const s = g.current;
    s.scoreP = 0;
    s.scoreB = 0;
    s.playerY = H / 2;
    s.botY = H / 2;
    s.ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, rotation: 0, spin: 0 };
    s.particles = [];
    s.trail = [];
    s.serveDir = Math.random() < 0.5 ? 1 : -1;
    s.won = false;
    winCalledRef.current = false;
    startCountdown(true);
  }, [startCountdown]);

  const pause = useCallback(() => {
    const s = g.current;
    if (!["playing", "countdown", "point"].includes(s.phase)) return;
    s.prevPhase = s.phase;
    s.phase = "paused";
    musicRef.current.restoreVolume();
    syncUiRef.current();
  }, []);

  const resume = useCallback(() => {
    const s = g.current;
    if (s.phase !== "paused") return;
    const prev = s.prevPhase ?? "playing";
    s.phase = prev;
    s.prevPhase = null;
    if (prev === "countdown") s.nextAt = performance.now() + 750;
    if (prev === "point") s.nextAt = performance.now() + 700;
    if (prev === "playing") musicRef.current.duck(0.12);
    syncUiRef.current();
  }, []);

  // pause when the tab becomes inactive
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [pause]);

  useEffect(() => () => musicRef.current.restoreVolume(), []);

  // keyboard controls
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const s = g.current;
      if (["w", "W", "ArrowUp"].includes(e.key)) {
        s.keys.up = true;
        if (s.phase === "playing") e.preventDefault();
      }
      if (["s", "S", "ArrowDown"].includes(e.key)) {
        s.keys.down = true;
        if (s.phase === "playing") e.preventDefault();
      }
      if ((e.key === "p" || e.key === "P" || e.key === "Escape") && s.phase !== "idle" && s.phase !== "over") {
        if (s.phase === "paused") resume();
        else pause();
      }
    };
    const up = (e: KeyboardEvent) => {
      const s = g.current;
      if (["w", "W", "ArrowUp"].includes(e.key)) s.keys.up = false;
      if (["s", "S", "ArrowDown"].includes(e.key)) s.keys.down = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [pause, resume]);

  // main loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const spawnHearts = (x: number, y: number, dir: number) => {
      const s = g.current;
      const colors = ["#FF5E97", "#F783AC", "#B197FC", "#74C0FC"];
      for (let i = 0; i < 9; i++) {
        s.particles.push({
          x,
          y: y + (Math.random() * 30 - 15),
          vx: dir * (40 + Math.random() * 110),
          vy: -(30 + Math.random() * 110),
          life: 1,
          size: 5 + Math.random() * 7,
          color: colors[i % colors.length],
        });
      }
    };

    const bounce = (paddleY: number, dir: 1 | -1) => {
      const s = g.current;
      const b = s.ball;
      const speed = Math.min(MAX_SPEED, Math.hypot(b.vx, b.vy) * SPEED_UP);
      const rel = clamp((b.y - paddleY) / (PADDLE_H / 2 + BALL_R), -1, 1);
      const angle = rel * (Math.PI / 3);
      b.vx = Math.cos(angle) * speed * dir;
      b.vy = Math.sin(angle) * speed;
      b.spin = rel * 9 + dir * 2.5;
      b.x = dir === 1 ? PLAYER_PLANE + BALL_R + 0.5 : BOT_PLANE - BALL_R - 0.5;
      playSfx("paddle");
    };

    const serve = () => {
      const s = g.current;
      const angle = ((Math.random() * 50 - 25) * Math.PI) / 180;
      s.botNoise = (Math.random() * 2 - 1) * BOT_NOISE;
      s.ball = {
        x: W / 2,
        y: H / 2,
        vx: Math.cos(angle) * START_SPEED * s.serveDir,
        vy: Math.sin(angle) * START_SPEED,
        rotation: 0,
        spin: (Math.random() - 0.5) * 5,
      };
      s.phase = "playing";
      syncUiRef.current();
    };

    const pointScored = (who: "player" | "bot") => {
      const s = g.current;
      if (who === "player") {
        s.scoreP += 1;
        s.serveDir = 1;
        spawnHearts(W - 44, s.ball.y, -1);
      } else {
        s.scoreB += 1;
        s.serveDir = -1;
        spawnHearts(44, s.ball.y, 1);
      }
      playSfx("score");
      if (s.scoreP >= WIN_SCORE || s.scoreB >= WIN_SCORE) {
        s.phase = "over";
        s.won = s.scoreP >= WIN_SCORE;
        if (s.won && !winCalledRef.current) {
          winCalledRef.current = true;
          onWinRef.current();
        }
        playSfx(s.won ? "win" : "lose");
        musicRef.current.restoreVolume();
      } else {
        s.phase = "point";
        s.nextAt = performance.now() + 1100;
      }
      syncUiRef.current();
    };

    const update = (dt: number) => {
      const s = g.current;

      if (s.keys.up) s.playerY -= PLAYER_KEY_SPEED * dt;
      if (s.keys.down) s.playerY += PLAYER_KEY_SPEED * dt;
      if (!s.keys.up && !s.keys.down && s.pointerY != null) {
        s.playerY += (s.pointerY - s.playerY) * Math.min(1, dt * 20);
      }
      s.playerY = clamp(s.playerY, PADDLE_H / 2, H - PADDLE_H / 2);

      // Love Bot: tracks a noisy prediction, limited speed — fair and beatable
      let target = H / 2;
      if (s.ball.vx > 0 && s.ball.x > BOT_REACT_X) {
        const t = (BOT_PLANE - s.ball.x) / s.ball.vx;
        const span = H - 2 * BALL_R;
        let py = s.ball.y + s.ball.vy * t;
        py = ((py - BALL_R) % (2 * span) + 2 * span) % (2 * span);
        if (py > span) py = 2 * span - py;
        py += BALL_R;
        target = py + s.botNoise;
      }
      const diff = target - s.botY;
      if (Math.abs(diff) > 6) s.botY += clamp(diff, -BOT_SPEED * dt, BOT_SPEED * dt);
      s.botY = clamp(s.botY, PADDLE_H / 2, H - PADDLE_H / 2);

      const b = s.ball;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.y < BALL_R) {
        b.y = BALL_R;
        b.vy = Math.abs(b.vy);
        b.spin *= -0.85;
        playSfx("wall");
      }
      if (b.y > H - BALL_R) {
        b.y = H - BALL_R;
        b.vy = -Math.abs(b.vy);
        b.spin *= -0.85;
        playSfx("wall");
      }
      b.rotation += b.spin * dt;

      if (b.vx < 0 && b.x - BALL_R <= PLAYER_PLANE && b.x - BALL_R >= PLAYER_PLANE - 28 && Math.abs(b.y - s.playerY) <= PADDLE_H / 2 + BALL_R) {
        bounce(s.playerY, 1);
      }
      if (b.vx > 0 && b.x + BALL_R >= BOT_PLANE && b.x + BALL_R <= BOT_PLANE + 28 && Math.abs(b.y - s.botY) <= PADDLE_H / 2 + BALL_R) {
        bounce(s.botY, -1);
        s.botNoise = (Math.random() * 2 - 1) * BOT_NOISE;
      }

      s.trail.push({ x: b.x, y: b.y });
      if (s.trail.length > 9) s.trail.shift();

      if (b.x < -24) pointScored("bot");
      else if (b.x > W + 24) pointScored("player");
    };

    const updateParticles = (dt: number) => {
      const s = g.current;
      for (const p of s.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 70 * dt;
        p.life -= dt * 0.85;
      }
      s.particles = s.particles.filter((p) => p.life > 0);
    };

    const draw = () => {
      const s = g.current;
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, "#1B1030");
      grad.addColorStop(1, "#150D24");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // court lines
      ctx.strokeStyle = "rgba(177,151,252,0.4)";
      ctx.lineWidth = 2;
      ctx.strokeRect(10, 10, W - 20, H - 20);
      ctx.setLineDash([10, 12]);
      ctx.beginPath();
      ctx.moveTo(W / 2, 16);
      ctx.lineTo(W / 2, H - 16);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(255,94,151,0.35)";
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 48, 0, Math.PI * 2);
      ctx.stroke();

      // ball trail
      s.trail.forEach((t, i) => {
        ctx.globalAlpha = (i / s.trail.length) * 0.28;
        ctx.fillStyle = "#FF9EC7";
        ctx.beginPath();
        ctx.arc(t.x, t.y, BALL_R * (0.4 + (i / s.trail.length) * 0.6), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Rotating arcs make the ball's paddle spin visible without affecting its flight.
      if (Math.hypot(s.ball.vx, s.ball.vy) > 0) {
        ctx.save();
        ctx.translate(s.ball.x, s.ball.y);
        ctx.rotate(s.ball.rotation);
        ctx.strokeStyle = "rgba(255,133,178,.9)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, BALL_R * 1.8, BALL_R * 0.85, 0, -Math.PI * 0.75, Math.PI * 0.3);
        ctx.stroke();
        ctx.strokeStyle = "rgba(177,151,252,.85)";
        ctx.beginPath();
        ctx.ellipse(0, 0, BALL_R * 1.5, BALL_R * 0.7, 0, Math.PI * 0.25, Math.PI * 1.3);
        ctx.stroke();
        ctx.restore();
      }

      // ball
      ctx.save();
      ctx.shadowColor = "#FF8FBB";
      ctx.shadowBlur = 18;
      ctx.fillStyle = "#FFF0F6";
      ctx.beginPath();
      ctx.arc(s.ball.x, s.ball.y, BALL_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // table-tennis rackets: wooden handle + rubber blade with wood edge
      const racket = (cx: number, y: number, rubber: string, glow: string, handleDir: -1 | 1) => {
        const rx = RACKET_RX;
        const ry = PADDLE_H / 2;
        ctx.save();
        // handle (points away from the table, toward the player's side)
        const hx = handleDir === -1 ? cx - rx - 30 : cx + rx - 2;
        const handleGrad = ctx.createLinearGradient(0, y - 9, 0, y + 9);
        handleGrad.addColorStop(0, "#E2B47A");
        handleGrad.addColorStop(0.5, "#C68B4E");
        handleGrad.addColorStop(1, "#9A6535");
        ctx.fillStyle = handleGrad;
        ctx.beginPath();
        ctx.roundRect(hx, y - 9, 32, 18, 6);
        ctx.fill();
        ctx.strokeStyle = "rgba(90,50,20,.45)";
        ctx.lineWidth = 1;
        for (let i = 1; i < 4; i++) {
          const lx = hx + i * 8;
          ctx.beginPath();
          ctx.moveTo(lx, y - 8);
          ctx.lineTo(lx, y + 8);
          ctx.stroke();
        }
        // blade: wooden rim
        ctx.shadowColor = glow;
        ctx.shadowBlur = 16;
        ctx.fillStyle = "#D9A867";
        ctx.beginPath();
        ctx.ellipse(cx, y, rx + 2.5, ry + 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        // rubber face
        const rub = ctx.createRadialGradient(cx - 3, y - ry * 0.35, 2, cx, y, ry);
        rub.addColorStop(0, rubber === "red" ? "#FF6B6B" : "#4A4458");
        rub.addColorStop(1, rubber === "red" ? "#C92A2A" : "#16131D");
        ctx.fillStyle = rub;
        ctx.beginPath();
        ctx.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      racket(PLAYER_CX, s.playerY, "red", "#FF5E97", -1);
      racket(BOT_CX, s.botY, "black", "#B197FC", 1);

      // heart particles
      for (const p of s.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        const sc = p.size / 10;
        ctx.scale(sc, sc);
        ctx.fillStyle = p.color;
        heartPath(ctx);
        ctx.fill();
        ctx.restore();
      }
    };

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const s = g.current;

      if (s.phase === "countdown" && now >= s.nextAt) {
        s.countdown -= 1;
        if (s.countdown <= 0) {
          playSfx("go");
          serve();
        } else {
          playSfx("count");
          s.nextAt = now + 750;
        }
        syncUiRef.current();
      }
      if (s.phase === "point" && now >= s.nextAt) serve();
      if (s.phase === "playing") update(dt);
      updateParticles(dt);
      draw();
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const pointerSet = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    g.current.pointerY = ((e.clientY - rect.top) / rect.height) * H;
  };

  const gameLive = ui.phase === "playing" || ui.phase === "countdown" || ui.phase === "point";

  return (
    <div className="glass-card p-4 sm:p-6" data-testid="pingpong-game">
      {/* scoreboard */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="text-center sm:text-left">
          <p className="font-pixel text-[9px] text-[#FF5E97]">PLAYER ONE</p>
          <motion.p
            key={`p-${ui.scoreP}`}
            initial={{ scale: 1.5 }}
            animate={{ scale: 1 }}
            className="font-pixel text-2xl text-rose-deep sm:text-3xl"
            data-testid="pingpong-score-player"
          >
            {ui.scoreP}
          </motion.p>
        </div>
        <PixelHeart size={30} color="#E64980" glow />
        <div className="text-center sm:text-right">
          <p className="font-pixel text-[9px] text-[#B197FC]">LOVE BOT</p>
          <motion.p
            key={`b-${ui.scoreB}`}
            initial={{ scale: 1.5 }}
            animate={{ scale: 1 }}
            className="font-pixel text-2xl text-rose-deep sm:text-3xl"
            data-testid="pingpong-score-bot"
          >
            {ui.scoreB}
          </motion.p>
        </div>
      </div>

      {/* arena */}
      <div className="relative overflow-hidden rounded-2xl border-2 border-[#B197FC]/40 shadow-[0_0_40px_-12px_rgba(177,151,252,.6)]">
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ aspectRatio: "16 / 10", touchAction: "none" }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pointerSet(e);
          }}
          onPointerMove={pointerSet}
          data-testid="pingpong-canvas"
        />

        {/* overlays */}
        {ui.phase === "idle" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#150D24]/70 p-4 text-center backdrop-blur-sm">
            <p className="font-pixel text-sm text-[#FF85B2]">First to 5 wins ♡</p>
            <p className="max-w-xs text-xs text-[#D6C7E8]">Move with your mouse, finger, or W / S / arrow keys.</p>
            <Button onClick={() => startCountdown(true)} className="btn-love rounded-full px-6" data-testid="pingpong-start-button">
              Start Match ♡
            </Button>
          </div>
        )}
        {ui.phase === "countdown" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center" data-testid="pingpong-countdown">
            <span className="font-pixel text-6xl text-[#FF85B2] drop-shadow-[0_0_18px_rgba(255,94,151,.8)]">
              {ui.countdown > 0 ? ui.countdown : "GO!"}
            </span>
          </div>
        )}
        {ui.phase === "point" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="font-pixel text-xl text-[#FF85B2]">Point! ♥</span>
          </div>
        )}
        {ui.phase === "paused" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#150D24]/75 p-4 text-center backdrop-blur-sm" data-testid="pingpong-pause-overlay">
            <p className="font-pixel text-base text-[#FF85B2]">Paused ♡</p>
            <div className="flex gap-2">
              <Button onClick={resume} className="btn-love rounded-full px-5" data-testid="pingpong-resume-button">
                <Play className="mr-1 h-4 w-4" /> Resume
              </Button>
              <Button onClick={restart} variant="outline" className="rounded-full border-white/30 bg-white/10 text-white hover:bg-white/20" data-testid="pingpong-restart-from-pause">
                <RotateCcw className="mr-1 h-4 w-4" /> Restart
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* controls row */}
      <div className="mt-4 flex items-center justify-center gap-2">
        {gameLive ? (
          <Button onClick={pause} variant="outline" className="rounded-full" data-testid="pingpong-pause-button">
            <Pause className="mr-1 h-4 w-4" /> Pause
          </Button>
        ) : (
          ui.phase !== "idle" &&
          ui.phase !== "over" && (
            <Button onClick={resume} className="btn-love rounded-full" data-testid="pingpong-resume-bar-button">
              <Play className="mr-1 h-4 w-4" /> Resume
            </Button>
          )
        )}
        {ui.phase !== "idle" && (
          <Button onClick={restart} variant="outline" className="rounded-full" data-testid="pingpong-restart-button">
            <RotateCcw className="mr-1 h-4 w-4" /> Restart Match
          </Button>
        )}
      </div>
      <p className="mt-2 text-center text-[11px] text-rose-muted">Mouse / touch drag · W · S · ↑ · ↓ · P to pause</p>

      <VictoryOverlay
        open={ui.phase === "over" && ui.won}
        title="Mission 02 Complete!"
        message="Ping Pong Champion! You beat Love Bot. ♡"
        note={appConfig.loveNotes.pingPongChampion}
        stats={[
          { label: "Your Score", value: String(ui.scoreP) },
          { label: "Love Bot", value: String(ui.scoreB) },
          {
            label: "Match",
            value: (
              <span className="inline-flex items-center gap-1">
                Won <span className="text-[11px] leading-none">♡</span>
              </span>
            ),
          },
        ]}
        primaryLabel="Retry Match"
        primaryTestId="pingpong-victory-retry"
        onPrimary={restart}
        onReturn={() => onReturnRef.current()}
      />
      <VictoryOverlay
        open={ui.phase === "over" && !ui.won}
        tone="lose"
        title="So Close!"
        message="Nice try, love! One more round? ♡"
        stats={[
          { label: "Your Score", value: String(ui.scoreP) },
          { label: "Love Bot", value: String(ui.scoreB) },
        ]}
        primaryLabel="Retry Match"
        primaryTestId="pingpong-defeat-retry"
        onPrimary={restart}
        onReturn={() => onReturnRef.current()}
      />
    </div>
  );
}
