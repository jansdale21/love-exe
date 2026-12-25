import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import CelebrationBurst from "@/components/CelebrationBurst";
import PixelHeart from "@/components/PixelHeart";
import { GlowingEnvelope, PixelLock } from "@/components/EnvelopeArt";
import { appConfig } from "@/config/appConfig";
import { quest } from "@/lib/quest";
import { useMusic } from "@/lib/MusicProvider";
import { playSfx } from "@/lib/sfx";
import { Button } from "@/components/ui/button";

// Cinematic reveal when the 3rd mission falls: dim the world, open the
// lock, release hearts and confetti, then hand her the invitation button.

export default function UnlockReveal() {
  const navigate = useNavigate();
  const music = useMusic();
  const musicRef = useRef(music);
  musicRef.current = music;
  const [step, setStep] = useState(0);

  useEffect(() => {
    quest.markUnlockSeen();
    const timers = [
      window.setTimeout(() => setStep(1), 800), // lock starts opening
      window.setTimeout(() => setStep(2), 1600), // envelope flap opens
      window.setTimeout(() => {
        setStep(3);
        playSfx("unlock");
      }, 2400), // hearts + confetti + headline
      window.setTimeout(() => {
        setStep(4);
        musicRef.current.restoreVolume(); // gently return to her preferred volume
        playSfx("celebrate");
      }, 3300), // invitation button
    ];
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-4 py-12" data-testid="unlock-screen">
      {/* dimmed romantic backdrop */}
      <div className="pointer-events-none absolute inset-0 bg-[#302230]/45" aria-hidden="true" />

      {step >= 3 && <CelebrationBurst />}

      <div className="relative w-full max-w-lg text-center">
        {/* floating hearts around the envelope */}
        {[
          { l: "6%", t: "12%", s: 20, d: "0s" },
          { l: "88%", t: "18%", s: 16, d: ".8s" },
          { l: "14%", t: "68%", s: 14, d: "1.4s" },
          { l: "82%", t: "72%", s: 22, d: "2s" },
        ].map((h, i) => (
          <span
            key={i}
            className="anim-float absolute"
            style={{ left: h.l, top: h.t, animationDelay: h.d, ["--drift" as string]: "10px" }}
            aria-hidden="true"
          >
            <PixelHeart size={h.s} color={i % 2 ? "#B197FC" : "#FF85B2"} />
          </span>
        ))}

        <motion.div
          initial={{ opacity: 0, scale: 0.7, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 90, damping: 14 }}
          className="relative mx-auto flex w-fit flex-col items-center"
        >
          <div className={step >= 2 ? "anim-heartbeat" : ""}>
            <GlowingEnvelope open={step >= 2} size={150} testId="unlock-envelope" />
          </div>
          <div className="mt-4 flex items-center justify-center gap-3">
            <PixelLock open={step >= 1} size={44} />
            <span className="font-pixel text-[9px] tracking-wide text-white/80">
              {step >= 2 ? "UNLOCKED ♡" : "OPENING…"}
            </span>
          </div>
        </motion.div>

        {step >= 3 && (
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <p className="mt-8 font-pixel text-[10px] tracking-wide text-lavender">ALL MISSIONS COMPLETE!</p>
            <h1 className="mt-3 font-pixel text-base leading-relaxed text-white drop-shadow-[0_0_20px_rgba(255,94,151,.7)] sm:text-2xl" data-testid="unlock-title">
              Quest Complete, {appConfig.playerOne}! ♡
            </h1>
            <div className="mx-auto mt-4 max-w-sm space-y-1.5 text-sm text-white/85">
              <p>You completed all three missions.</p>
              <p>I knew you could do it.</p>
              <p>Your secret reward is finally ready.</p>
            </div>
          </motion.div>
        )}

        {step >= 4 && (
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mt-8 flex flex-col items-center gap-3">
            <Button
              onClick={() => {
                playSfx("click");
                navigate("/invitation");
              }}
              className="btn-love h-13 rounded-full px-8 text-base"
              data-testid="unlock-invitation-button"
            >
              Open Your Secret Invitation ♡
            </Button>
            <Button
              variant="ghost"
              onClick={() => navigate("/missions")}
              className="rounded-full text-white/70 hover:bg-white/10 hover:text-white"
              data-testid="unlock-back-button"
            >
              Back to Missions
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
