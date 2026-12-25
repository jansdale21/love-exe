import { useNavigate } from "react-router-dom";
import PingPongGame from "@/games/pingpong/PingPongGame";
import RacketIcon from "@/components/RacketIcon";
import FadeIn from "@/components/FadeIn";
import { quest } from "@/lib/quest";

export default function PingPongMission() {
  const navigate = useNavigate();
  return (
    <FadeIn className="mx-auto max-w-3xl px-3 pb-28 pt-5 sm:px-6">
      <div className="glass-card mb-5 flex items-center gap-4 p-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/70 bg-white/70">
          <RacketIcon size={42} />
        </div>
        <div className="min-w-0">
          <p className="font-pixel text-[10px] text-pastel-purple-deep">MISSION 02</p>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-rose-deep">Ping Pong Champion</h1>
          <p className="text-sm text-rose-muted">Defeat Love Bot in a first-to-five match.</p>
        </div>
      </div>

      <PingPongGame onWin={() => quest.complete("pingPongChampion")} onReturn={() => navigate("/missions")} />
    </FadeIn>
  );
}
