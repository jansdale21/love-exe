import type { ReactNode } from "react";
import { Check, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export interface MissionCardProps {
  id: string;
  number: string;
  title: string;
  description: string;
  objective: string;
  difficulty: string;
  complete: boolean;
  icon: ReactNode;
  onPlay: () => void;
}

export default function MissionCard({
  id,
  number,
  title,
  description,
  objective,
  difficulty,
  complete,
  icon,
  onPlay,
}: MissionCardProps) {
  return (
    <div
      className={`glass-card group relative flex flex-col gap-3 p-5 transition-colors duration-200 sm:p-6 ${
        complete ? "ring-2 ring-[#51CF66]/50" : "hover:border-[#D1949E]"
      }`}
      data-testid={`mission-card-${id}`}
    >
      <div className="flex items-start justify-between">
        <span className="font-pixel text-[10px] text-pastel-purple-deep">MISSION {number}</span>
        {complete && (
          <Badge className="gap-1 rounded-full border-none bg-[#51CF66]/90 text-white hover:bg-[#51CF66]/90">
            <Check className="h-3 w-3" /> Mission Complete
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-white/70 bg-white/70">
          {icon}
        </div>
        <div className="min-w-0">
          <h3 className="font-heading text-xl font-extrabold leading-tight tracking-tight text-rose-deep">{title}</h3>
          <p className="mt-0.5 text-sm leading-snug text-rose-muted">{description}</p>
        </div>
      </div>

      <p className="rounded-2xl bg-white/60 px-3 py-2 text-xs leading-relaxed text-rose-deep/90">
        <span className="font-bold text-heart">Objective: </span>
        {objective}
      </p>

      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
        <div className="text-xs text-rose-muted">
          <span className="block text-[10px] uppercase tracking-wider">Difficulty</span>
          <span className="text-sm tracking-widest text-[#B4690E]">{difficulty}</span>
        </div>

        {complete ? (
          <button
            onClick={onPlay}
            className="rounded-full border border-heart/40 bg-white/80 px-4 py-2 text-sm font-bold text-heart transition hover:bg-heart/10"
            data-testid={`replay-mission-${id}`}
          >
            Replay ♡
          </button>
        ) : (
          <button
            onClick={onPlay}
            className="btn-love flex items-center gap-1.5 rounded-full px-4 py-2 text-sm"
            data-testid={`play-mission-${id}`}
          >
            <Play className="h-3.5 w-3.5" /> Play Mission
          </button>
        )}
      </div>
    </div>
  );
}
