import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import DreamBackground from "@/components/DreamBackground";
import TopNav from "@/components/TopNav";
import MusicPlayer from "@/components/MusicPlayer";
import DateDaySurprise from "@/components/DateDaySurprise";
import { Toaster } from "@/components/ui/sonner";
import { MusicProvider } from "@/lib/MusicProvider";
import { allComplete, useQuest } from "@/lib/quest";
import Welcome from "@/pages/Welcome";
import Dashboard from "@/pages/Dashboard";
import CubeMission from "@/pages/CubeMission";
import PingPongMission from "@/pages/PingPongMission";
import AimMission from "@/pages/AimMission";
import UnlockReveal from "@/pages/UnlockReveal";
import Invitation from "@/pages/Invitation";
import LetterPage from "@/pages/LetterPage";
import Celebration from "@/pages/Celebration";
import Memories from "@/pages/Memories";

/** Reward screens stay sealed until cubeMaster && pingPongChampion && aimTrainer. */
function RequireAllMissions({ children }: { children: ReactNode }) {
  const s = useQuest();
  return allComplete(s) ? <>{children}</> : <Navigate to="/missions" replace />;
}

/** Letter + celebration additionally require the accepted date. */
function RequireAccepted({ children }: { children: ReactNode }) {
  const s = useQuest();
  if (!allComplete(s)) return <Navigate to="/missions" replace />;
  return s.accepted ? <>{children}</> : <Navigate to="/invitation" replace />;
}


export default function App() {
  return (
    <MusicProvider>
      <DreamBackground />
      <div className="relative z-10 min-h-[100dvh] overflow-x-hidden">
        <TopNav />
        <Routes>
          <Route path="/" element={<Welcome />} />
          <Route path="/missions" element={<Dashboard />} />
          <Route path="/mission/cube" element={<CubeMission />} />
          <Route path="/mission/pingpong" element={<PingPongMission />} />
          <Route path="/mission/aim" element={<AimMission />} />
          <Route path="/unlock" element={<RequireAllMissions><UnlockReveal /></RequireAllMissions>} />
          <Route path="/invitation" element={<RequireAllMissions><Invitation /></RequireAllMissions>} />
          <Route path="/letter" element={<RequireAccepted><LetterPage /></RequireAccepted>} />
          <Route path="/celebration" element={<RequireAccepted><Celebration /></RequireAccepted>} />
          <Route path="/memories" element={<RequireAllMissions><Memories /></RequireAllMissions>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <MusicPlayer />
      <DateDaySurprise />
      <Toaster position="bottom-center" richColors />
    </MusicProvider>
  );
}
