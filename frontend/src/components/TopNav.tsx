import { Link, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import PixelHeart from "@/components/PixelHeart";
import { completedCount, useQuest } from "@/lib/quest";
import { playSfx } from "@/lib/sfx";
import { buttonVariants } from "@/components/ui/button";

export default function TopNav() {
  const location = useLocation();
  const questState = useQuest();
  const completed = completedCount(questState);

  if (location.pathname === "/") return null;
  const showBack = location.pathname !== "/missions";

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8DEDA] bg-[#FFFCF9]">
      <div className="relative mx-auto flex h-14 max-w-6xl items-center justify-center px-3 sm:px-6">
        <div className="absolute left-3 flex min-w-0 items-center gap-2 sm:left-6">
          {showBack && (
            <Link
              to="/missions"
              onClick={() => playSfx("click")}
              className={buttonVariants({ variant: "ghost", size: "sm" }) + " gap-1 rounded-full text-rose-deep hover:bg-white/70"}
              data-testid="nav-back-to-missions"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Missions</span>
            </Link>
          )}
        </div>

        <Link
          to="/missions"
          className="flex items-center gap-2"
          data-testid="nav-progress"
          aria-label={`Missions completed ${completed} of 3`}
        >
          <span className="hidden font-pixel text-[11px] text-heart sm:inline">Love.exe</span>
          <span className="flex items-center gap-1 rounded-full border border-white/70 bg-white/70 px-2.5 py-1">
            {[0, 1, 2].map((i) => (
              <PixelHeart key={i} size={13} color={i < completed ? "#E64980" : "#E6498030"} />
            ))}
            <span className="ml-1 font-pixel text-[9px] text-rose-deep">{completed}/3</span>
          </span>
        </Link>
      </div>
    </header>
  );
}
