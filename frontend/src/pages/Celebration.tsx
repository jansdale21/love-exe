import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import CelebrationBurst from "@/components/CelebrationBurst";
import FadeIn from "@/components/FadeIn";
import PixelHeart from "@/components/PixelHeart";
import { Button } from "@/components/ui/button";
import { appConfig } from "@/config/appConfig";
import { playSfx } from "@/lib/sfx";

export default function Celebration() {
  const navigate = useNavigate();

  return (
    <FadeIn className="relative mx-auto max-w-2xl px-3 pb-28 pt-10 sm:px-6">
      <div className="relative flex min-h-[65vh] items-center justify-center" data-testid="celebration-screen">
        <CelebrationBurst gentle />
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="glass-card relative w-full max-w-xl p-8 text-center sm:p-12"
        >
          <span className="anim-heartbeat inline-block">
            <PixelHeart size={68} color="#E64980" glow />
          </span>
          <p className="mt-4 font-pixel text-[10px] tracking-wide text-pastel-purple-deep">
            {appConfig.anniversary.toUpperCase()}
          </p>
          <h1 className="mt-3 font-letter text-4xl font-semibold leading-tight text-rose-deep sm:text-5xl">
            Our Story Continues ♡
          </h1>
          <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-rose-muted">
            Here’s to the memories we’ve made and all the moments still ahead.
          </p>

          <div className="mt-8 flex flex-col items-center gap-3">
            <Button
              onClick={() => {
                playSfx("click");
                navigate("/memories");
              }}
              className="btn-love rounded-full px-8"
              data-testid="celebration-memories-button"
            >
              Our Memories & Collages ♡
            </Button>
            <Button
              variant="ghost"
              onClick={() => navigate("/missions")}
              className="rounded-full text-rose-muted hover:bg-white/70"
              data-testid="celebration-missions-button"
            >
              Back to Missions
            </Button>
          </div>
        </motion.div>
      </div>
    </FadeIn>
  );
}
