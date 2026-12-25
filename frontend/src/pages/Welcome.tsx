import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Volume2, VolumeX } from "lucide-react";
import PixelHeart from "@/components/PixelHeart";
import { appConfig, fill } from "@/config/appConfig";
import { useMusic } from "@/lib/MusicProvider";
import { hasAnyProgress, useQuest } from "@/lib/quest";
import { playSfx } from "@/lib/sfx";
import { Button } from "@/components/ui/button";

export default function Welcome() {
  const navigate = useNavigate();
  const music = useMusic();
  const questState = useQuest();
  const [phase, setPhase] = useState<"loading" | "welcome">("loading");
  const [fillPct, setFillPct] = useState(0);

  useEffect(() => {
    const started = performance.now();
    const iv = window.setInterval(() => {
      const p = Math.min(1, (performance.now() - started) / 2300);
      setFillPct(p);
      if (p >= 1) {
        window.clearInterval(iv);
        window.setTimeout(() => setPhase("welcome"), 280);
      }
    }, 40);
    return () => window.clearInterval(iv);
  }, []);

  const start = () => {
    playSfx("start");
    if (music.prefs.enabled) music.play();
    navigate("/missions");
  };

  const toggleMusic = () => {
    playSfx("click");
    const next = !music.prefs.enabled;
    music.setEnabled(next);
    if (!next) music.pause();
  };

  const continuing = hasAnyProgress(questState);

  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center px-4 py-10">
      <AnimatePresence mode="wait">
        {phase === "loading" ? (
          <motion.div
            key="loading"
            data-testid="loading-screen"
            className="flex flex-col items-center gap-6 text-center"
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.45 }}
          >
            <span className="anim-float" style={{ ["--drift" as string]: "6px" }}>
              <PixelHeart size={72} fill={fillPct} />
            </span>
            <p className="font-pixel text-sm text-heart sm:text-base" data-testid="loading-title">
              Loading Love.exe...
            </p>
            <p className="text-sm text-rose-muted" data-testid="loading-subtitle">
              Initializing our anniversary adventure ♡
            </p>
            <div className="h-1.5 w-48 overflow-hidden rounded-full bg-white/70">
              <div
                className="h-full rounded-full bg-heart transition-[width] duration-100"
                style={{ width: `${fillPct * 100}%` }}
              />
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="welcome"
            data-testid="welcome-screen"
            className="w-full max-w-xl text-center"
            initial={{ opacity: 0, y: 22, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          >
            <div className="mb-6 flex justify-center">
              <span className="anim-heartbeat inline-block">
                <PixelHeart size={54} />
              </span>
            </div>

            <h1
              className="font-letter text-5xl font-semibold leading-tight tracking-tight text-rose-deep sm:text-6xl"
              data-testid="welcome-title"
            >
              Love.exe
            </h1>
            <p className="mt-3 font-heading text-xl font-extrabold tracking-tight text-rose-deep sm:text-2xl">
              The 365-Day Quest
            </p>
            <p className="mt-1 font-pixel text-[9px] tracking-wide text-pastel-purple-deep sm:text-[10px]">
              {appConfig.anniversary.toUpperCase()} EDITION
            </p>

            <div className="glass-card mx-auto mt-7 max-w-md space-y-2.5 p-6 text-left" data-testid="welcome-message">
              {appConfig.openingLines.map((line, i) => (
                <p
                  key={i}
                  className={
                    i === 0
                      ? "font-heading text-lg font-extrabold text-heart"
                      : i >= 4
                        ? "text-sm font-bold text-rose-deep"
                        : "text-sm leading-relaxed text-rose-deep/90"
                  }
                >
                  {fill(line)}
                </p>
              ))}
            </div>

            <div className="mt-8 flex flex-col items-center gap-3">
              <Button onClick={start} className="btn-love h-14 rounded-full px-10 text-lg" data-testid={continuing ? "continue-quest-button" : "start-quest-button"}>
                {continuing ? "Continue Quest ♡" : "Start Quest ♡"}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
