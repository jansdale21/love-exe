import { motion } from "motion/react";
import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { playSfx } from "@/lib/sfx";
import CelebrationBurst from "@/components/CelebrationBurst";
import PixelHeart from "@/components/PixelHeart";
import { Button } from "@/components/ui/button";

export interface VictoryOverlayProps {
  open: boolean;
  tone?: "win" | "lose";
  eyebrow?: string;
  title: string;
  message: ReactNode;
  /** Hidden love note from Player Two, revealed with a tap. */
  note?: string;
  stats?: Array<{ label: string; value: ReactNode }>;
  primaryLabel: string;
  primaryTestId?: string;
  onPrimary: () => void;
  onReturn: () => void;
}

export default function VictoryOverlay({
  open,
  tone = "win",
  eyebrow,
  title,
  message,
  note,
  stats,
  primaryLabel,
  primaryTestId,
  onPrimary,
  onReturn,
}: VictoryOverlayProps) {
  const [noteOpen, setNoteOpen] = useState(false);
  useEffect(() => {
    if (!open) setNoteOpen(false);
  }, [open]);
  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#302230]/65 p-4">
      {tone === "win" && <CelebrationBurst />}
      <motion.div
        initial={{ opacity: 0, scale: 0.85, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 160, damping: 18 }}
        className="glass-card relative w-full max-w-md p-8 text-center"
        data-testid={tone === "win" ? "victory-overlay" : "defeat-overlay"}
      >
        <div className="mx-auto mb-4 flex justify-center">
          <span className={tone === "win" ? "anim-heartbeat inline-block" : "inline-block opacity-80"}>
            <PixelHeart size={72} color={tone === "win" ? "#E64980" : "#B197FC"} glow={tone === "win"} />
          </span>
        </div>

        {eyebrow && <p className="mb-1 font-pixel text-[10px] tracking-wide text-pastel-purple-deep">{eyebrow}</p>}
        <h2 className="font-pixel text-base leading-relaxed text-heart sm:text-lg" data-testid="victory-title">
          {title}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-rose-deep sm:text-base" data-testid="victory-message">
          {message}
        </p>

        {stats && stats.length > 0 && (
          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl border border-white/70 bg-white/70 px-2 py-3">
                <p className="flex items-center justify-center font-pixel text-[13px] text-heart" data-testid={`stat-${s.label.toLowerCase().replaceAll(" ", "-")}`}>
                  {s.value}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-wider text-rose-muted">{s.label}</p>
              </div>
            ))}
          </div>
        )}

        <div className="mt-7 flex flex-col gap-2.5">
          {note && tone === "win" && (
            noteOpen ? (
              <motion.div
                initial={{ opacity: 0, rotateX: -70, y: -6 }}
                animate={{ opacity: 1, rotateX: 0, y: 0 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
                className="mb-1 rounded-2xl border-2 border-dashed border-[#F4B6C2] bg-[#FFFDF7] px-4 py-3 text-left"
                data-testid="victory-love-note"
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#A61E4D]">A secret note from Player Two</p>
                <p className="mt-1 font-letter text-sm italic leading-relaxed text-[#4C1D30]">{note}</p>
              </motion.div>
            ) : (
              <button
                onClick={() => {
                  playSfx("heart");
                  setNoteOpen(true);
                }}
                className="mb-1 flex items-center justify-center gap-2 rounded-2xl border border-heart/30 bg-white/80 px-4 py-3 text-sm font-bold text-heart transition hover:bg-heart/10"
                data-testid="victory-open-note-button"
              >
                <PixelHeart size={16} /> Open your secret note ♡
              </button>
            )
          )}
          <Button onClick={onPrimary} className="btn-love w-full rounded-full py-5 text-base" data-testid={primaryTestId}>
            {primaryLabel}
          </Button>
          <Button
            variant="ghost"
            onClick={onReturn}
            className="w-full rounded-full text-rose-deep hover:bg-white/70"
            data-testid="victory-return-button"
          >
            Return to Missions
          </Button>
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
