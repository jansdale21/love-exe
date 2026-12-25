import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import CelebrationBurst from "@/components/CelebrationBurst";
import PixelHeart from "@/components/PixelHeart";
import { GlowingEnvelope } from "@/components/EnvelopeArt";
import FadeIn from "@/components/FadeIn";
import { appConfig, fill } from "@/config/appConfig";
import { quest, useQuest } from "@/lib/quest";
import { playSfx } from "@/lib/sfx";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

// THE reward: the secret anniversary date invitation, emerging from a
// pink envelope. Only reachable with all three missions completed.

export default function Invitation() {
  const navigate = useNavigate();
  const questState = useQuest();
  const accepted = questState.accepted;
  const [envOpen, setEnvOpen] = useState(accepted);
  const [celebrate, setCelebrate] = useState(false);
  const [showLetterButton, setShowLetterButton] = useState(accepted);

  useEffect(() => {
    const t = window.setTimeout(() => setEnvOpen(true), 550);
    return () => window.clearTimeout(t);
  }, []);

  const accept = () => {
    quest.setAccepted();
    playSfx("accept");
    window.setTimeout(() => playSfx("celebrate"), 420);
    setCelebrate(true);
    window.setTimeout(() => setShowLetterButton(true), 1300);
    toast.success("It's a date! See you, love. ♡");
  };

  const d = appConfig.dateInvitation;

  return (
    <FadeIn className="relative mx-auto max-w-2xl px-3 pb-28 pt-6 sm:px-6">
      <div className="relative flex flex-col items-center" data-testid="invitation-screen">
        {celebrate && <CelebrationBurst gentle />}

        {/* floating hearts */}
        {[
          { l: "4%", t: "6%", s: 18, d: "0s" },
          { l: "92%", t: "12%", s: 22, d: "1s" },
          { l: "8%", t: "78%", s: 16, d: "1.8s" },
        ].map((h, i) => (
          <span key={i} className="anim-float absolute" style={{ left: h.l, top: h.t, animationDelay: h.d, ["--drift" as string]: "8px" }} aria-hidden="true">
            <PixelHeart size={h.s} color={i % 2 ? "#74C0FC" : "#FF85B2"} />
          </span>
        ))}

        <div className="flex justify-center">
          <GlowingEnvelope open={envOpen} size={120} testId="invitation-envelope" />
        </div>

        {/* the letter */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={envOpen ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 1.1, delay: 0.7, ease: "easeOut" }}
          className="relative mt-2 w-full max-w-xl rounded-3xl border-4 border-pink-200/80 bg-[#FFFDF7] p-6 shadow-[0_30px_70px_-30px_rgba(230,73,128,.5)] sm:p-9"
          data-testid="invitation-letter"
        >
          {/* decorative stamps */}
          <div className="absolute -right-2 -top-3 flex gap-2" aria-hidden="true">
            <span className="flex h-12 w-12 rotate-6 items-center justify-center rounded-md border-2 border-dashed border-[#A61E4D]/50 bg-[#FDE8ED]">
              <PixelHeart size={18} color="#A61E4D" />
            </span>
            <span className="mt-2 flex h-12 w-12 -rotate-6 items-center justify-center rounded-md border-2 border-dashed border-[#7048A8]/50 bg-[#F3EBFF]">
              <PixelHeart size={18} color="#7048A8" />
            </span>
          </div>

          <h2 className="pr-24 font-letter text-2xl font-bold text-[#4C1D30]" data-testid="invitation-greeting">
            {fill(d.greeting)}
          </h2>

          <div className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#5C3A4A]">
            {d.intro.map((line, i) => (
              <p key={i} className={i === 0 ? "font-letter text-base font-semibold text-[#C2255C]" : undefined}>
                {fill(line)}
              </p>
            ))}
          </div>

          <div className="mt-6 rounded-2xl border-2 border-[#F4B6C2] bg-[#FDE8ED]/60 p-4" data-testid="invitation-details">
            <p className="font-heading text-base font-extrabold text-[#A61E4D]">{d.heading}</p>
            <dl className="mt-3 space-y-2 text-sm">
              {[
                ["Date", d.date],
                ["Time", d.time],
                ["Location", d.location],
                ["Dress Code", d.dressCode],
              ].filter(([, value]) => value).map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-4 border-b border-dashed border-[#F4B6C2] pb-2 last:border-none last:pb-0">
                  <dt className="shrink-0 font-bold text-[#854964]">{label}:</dt>
                  <dd className="text-right font-letter text-[#4C1D30]" data-testid={`invitation-${label.toLowerCase().replace(" ", "-")}`}>
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <p className="mt-5 text-right font-letter text-sm italic text-[#854964]">
            {d.signOff}
            <br />
            <span className="font-bold not-italic text-[#A61E4D]">{fill(d.signature)}</span>
          </p>
        </motion.div>

        {/* controls */}
        <div className="mt-7 flex flex-col items-center gap-3 text-center">
          {!accepted ? (
            <Button onClick={accept} className="btn-love h-14 rounded-full px-9 text-base" data-testid="invitation-accept-button">
              {d.acceptButton}
            </Button>
          ) : (
            <>
              <p className="font-pixel text-[11px] text-heart" data-testid="invitation-accepted-message">
                {d.acceptedMessage}
              </p>
              {showLetterButton && (
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}>
                  <Button
                    onClick={() => {
                      playSfx("click");
                      navigate("/letter");
                    }}
                    className="btn-love h-13 rounded-full px-8"
                    data-testid="invitation-letter-button"
                  >
                    {d.letterButton}
                  </Button>
                </motion.div>
              )}
            </>
          )}
          <Button variant="ghost" onClick={() => navigate("/missions")} className="rounded-full text-rose-muted hover:bg-white/70" data-testid="invitation-back-button">
            Back to Missions
          </Button>
        </div>
      </div>
    </FadeIn>
  );
}
