import { useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import CelebrationBurst from "@/components/CelebrationBurst";
import PixelHeart from "@/components/PixelHeart";
import { GlowingEnvelope } from "@/components/EnvelopeArt";
import { Button } from "@/components/ui/button";
import { appConfig } from "@/config/appConfig";
import { datePhase, useNow } from "@/lib/dateDay";
import { allComplete, useQuest } from "@/lib/quest";
import { playSfx } from "@/lib/sfx";

// Full-screen "Today's our date ♡" surprise. Appears on the date itself
// (including live, the moment the countdown hits zero) — but only for a
// player who already unlocked the invitation. Dismissed once per day.

const DISMISS_KEY = "loveexe.dateday.dismissed";

export default function DateDaySurprise() {
  const navigate = useNavigate();
  const q = useQuest();
  const now = useNow();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === new Date().toDateString();
    } catch {
      return false;
    }
  });

  if (!allComplete(q) || dismissed || datePhase(now) !== "today") return null;

  const close = (to?: string) => {
    playSfx("click");
    try {
      localStorage.setItem(DISMISS_KEY, new Date().toDateString());
    } catch {
      /* ignore */
    }
    setDismissed(true);
    if (to) navigate(to);
  };

  const d = appConfig.dateInvitation;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-[#302230]/85 p-4" data-testid="date-day-surprise">
      <CelebrationBurst count={60} duration={6500} />
      <motion.div
        initial={{ opacity: 0, scale: 0.8, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 110, damping: 15 }}
        onAnimationComplete={() => playSfx("celebrate")}
        className="relative w-full max-w-md text-center"
      >
        <div className="mx-auto flex w-fit flex-col items-center">
          <span className="mb-3 inline-block">
            <PixelHeart size={52} color="#FF85B2" />
          </span>
          <GlowingEnvelope open size={110} />
        </div>
        <p className="mt-6 font-pixel text-[10px] tracking-wide text-lavender">{d.date.toUpperCase()}</p>
        <h1 className="mt-3 font-letter text-4xl font-semibold leading-tight text-white sm:text-5xl" data-testid="date-day-title">
          Today's our date ♡
        </h1>
        <p className="mx-auto mt-3 max-w-xs text-sm text-white/85">365 days, three missions and one accepted invitation later — it's finally here, Beh.</p>

        <div className="glass-card mx-auto mt-6 max-w-sm p-4 text-left text-sm">
          {[
            ["Time", d.time],
            ["Location", d.location],
            ["Dress Code", d.dressCode],
          ].filter(([, value]) => value).map(([k, v]) => (
            <p key={k} className="flex justify-between gap-3 border-b border-dashed border-pink-200 py-1.5 last:border-none">
              <span className="font-bold text-[#854964]">{k}</span>
              <span className="text-right font-letter text-[#4C1D30]">{v}</span>
            </p>
          ))}
        </div>

        <div className="mt-6 flex flex-col items-center gap-2">
          <Button onClick={() => close()} className="btn-love h-12 rounded-full px-9" data-testid="date-day-go-button">
            Let's go! ♡
          </Button>
          <Button variant="ghost" onClick={() => close("/invitation")} className="rounded-full text-white/75 hover:bg-white/10 hover:text-white" data-testid="date-day-invitation-button">
            View our invitation
          </Button>
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
