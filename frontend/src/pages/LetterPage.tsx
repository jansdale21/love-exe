import { motion } from "motion/react";
import { useNavigate } from "react-router-dom";
import PixelHeart from "@/components/PixelHeart";
import FadeIn from "@/components/FadeIn";
import { appConfig } from "@/config/appConfig";
import { playSfx } from "@/lib/sfx";
import { Button } from "@/components/ui/button";

// The final handwritten anniversary letter — cream paper, pink borders,
// gentle paragraph-by-paragraph reveal, heartbeat ending.

export default function LetterPage() {
  const navigate = useNavigate();
  const paragraphs = appConfig.letter.paragraphs;
  const endingDelay = 0.9 + paragraphs.length * 0.95 + 0.4;

  return (
    <FadeIn className="relative mx-auto max-w-2xl px-3 pb-28 pt-6 sm:px-6" >
      <div className="relative" data-testid="letter-screen">
        {/* sparkles */}
        {[
          { l: "2%", t: "10%", c: "#74C0FC", d: "0s" },
          { l: "94%", t: "22%", c: "#E64980", d: "1.2s" },
          { l: "88%", t: "70%", c: "#B197FC", d: "2.1s" },
          { l: "6%", t: "84%", c: "#74C0FC", d: ".6s" },
        ].map((s, i) => (
          <svg key={i} className="anim-sparkle absolute" style={{ left: s.l, top: s.t, animationDelay: s.d }} width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 0 L14.2 9.8 L24 12 L14.2 14.2 L12 24 L9.8 14.2 L0 12 L9.8 9.8 Z" fill={s.c} opacity={0.7} />
          </svg>
        ))}

        <motion.div
          initial={{ opacity: 0, y: 46, rotate: -0.5 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="relative rounded-3xl border-4 border-pink-200/90 bg-[#FFFDF7] p-6 shadow-[0_30px_70px_-28px_rgba(201,80,120,.55)] sm:p-11"
          data-testid="letter-paper"
        >
          {/* tape corners */}
          <span className="absolute -top-3 left-8 h-6 w-20 -rotate-6 rounded-sm bg-pink-300/60 shadow-sm" aria-hidden="true" />
          <span className="absolute -top-3 right-8 h-6 w-20 rotate-6 rounded-sm bg-lavender/80 shadow-sm" aria-hidden="true" />
          <span className="absolute -bottom-2 left-1/2 h-5 w-16 -translate-x-1/2 rotate-2 rounded-sm bg-pink-200/70" aria-hidden="true" />

          {/* little heart decorations */}
          <div className="mb-4 flex justify-center gap-2" aria-hidden="true">
            <PixelHeart size={13} color="#F4B6C2" />
            <PixelHeart size={17} color="#E64980" glow />
            <PixelHeart size={13} color="#F4B6C2" />
          </div>

          <h1 className="text-center font-letter text-3xl font-bold text-[#C9255C]" data-testid="letter-title">
            {appConfig.letter.title}
          </h1>

          <div className="mt-6 space-y-5 font-letter text-[15px] leading-relaxed text-[#4A3A36] sm:text-base" data-testid="letter-paragraphs">
            {paragraphs.map((p, i) => (
              <motion.p
                key={i}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.95, delay: 0.9 + i * 0.95, ease: "easeOut" }}
                className={i === paragraphs.length - 1 ? "pt-2 text-center text-lg font-bold text-[#C9255C]" : undefined}
              >
                {p}
              </motion.p>
            ))}
          </div>

          {/* ending */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: endingDelay }}
            className="mt-9 flex flex-col items-center gap-5"
            data-testid="letter-ending"
          >
            <span className="anim-heartbeat inline-block">
              <PixelHeart size={44} color="#E64980" glow />
            </span>
            <div className="flex gap-3" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span key={i} className="anim-float" style={{ animationDelay: `${i * 0.9}s`, ["--drift" as string]: `${(i - 1) * 8}px` }}>
                  <PixelHeart size={13 + i * 3} color={i === 1 ? "#74C0FC" : "#F783AC"} />
                </span>
              ))}
            </div>
            <Button
              onClick={() => {
                playSfx("heart");
                navigate("/celebration");
              }}
              className="btn-love h-13 rounded-full px-8"
              data-testid="letter-continue-button"
            >
              Our Story Continues ♡
            </Button>
          </motion.div>
        </motion.div>
      </div>
    </FadeIn>
  );
}
