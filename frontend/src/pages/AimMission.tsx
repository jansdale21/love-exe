import { useNavigate } from "react-router-dom";
import AimTrainer from "@/games/aim/AimTrainer";
import FadeIn from "@/components/FadeIn";
import { quest } from "@/lib/quest";

export default function AimMission() {
  const navigate = useNavigate();
  return (
    <FadeIn className="mx-auto max-w-3xl px-3 pb-28 pt-5 sm:px-6">
      <div className="glass-card mb-5 flex items-center gap-4 p-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/70 bg-white/70">
          <svg width="38" height="38" viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="20" r="11" fill="none" stroke="#FF5E97" strokeWidth="2.4" />
            <line x1="20" y1="2" x2="20" y2="11" stroke="#FF5E97" strokeWidth="2.4" />
            <line x1="20" y1="29" x2="20" y2="38" stroke="#FF5E97" strokeWidth="2.4" />
            <line x1="2" y1="20" x2="11" y2="20" stroke="#FF5E97" strokeWidth="2.4" />
            <line x1="29" y1="20" x2="38" y2="20" stroke="#FF5E97" strokeWidth="2.4" />
            <circle cx="20" cy="20" r="2.4" fill="#FF5E97" />
          </svg>
        </div>
        <div className="min-w-0">
          <p className="font-pixel text-[10px] text-pastel-purple-deep">MISSION 03</p>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-rose-deep">Aim Trainer</h1>
          <p className="text-sm text-rose-muted">Hit the zooming Love Bot 20 times within 20 seconds.</p>
        </div>
      </div>

      <AimTrainer onWin={() => quest.complete("aimTrainer")} onReturn={() => navigate("/missions")} />
    </FadeIn>
  );
}
