import { motion } from "motion/react";
import PixelHeart from "@/components/PixelHeart";

// Quest progress bar with the four official progress states.
const STATES = ["Quest Started", "One Mission Completed", "Almost There!", "Secret Invitation Unlocked!"];

export default function QuestProgressBar({ completed }: { completed: number }) {
  const pct = (completed / 3) * 100;

  return (
    <div className="w-full" data-testid="quest-progress-bar">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="font-pixel text-[10px] tracking-wide text-heart sm:text-xs" data-testid="quest-progress-state">
          {STATES[Math.min(completed, 3)]}
        </span>
        <span className="font-pixel text-[10px] text-rose-deep sm:text-xs" data-testid="quest-progress-count">
          {completed}/3
        </span>
      </div>

      <div className="relative h-3 w-full overflow-hidden rounded-full border border-[#E8DEDA] bg-[#F0E9E6]">
        <motion.div
          className="relative h-full rounded-full bg-heart"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ type: "spring", stiffness: 60, damping: 14 }}
        />

        {/* step hearts */}
        <div className="absolute inset-0 flex items-center justify-around px-6">
          {[0, 1, 2].map((i) => (
            <PixelHeart key={i} size={14} color={i < completed ? "#FFFFFF" : "#C9B8B8"} />
          ))}
        </div>
      </div>
    </div>
  );
}
