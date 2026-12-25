import { useNavigate } from "react-router-dom";
import { Images, RotateCcw } from "lucide-react";
import MissionCard from "@/components/MissionCard";
import RacketIcon from "@/components/RacketIcon";
import QuestProgressBar from "@/components/QuestProgressBar";
import PixelHeart from "@/components/PixelHeart";
import { GlowingEnvelope, PixelLock } from "@/components/EnvelopeArt";
import FadeIn from "@/components/FadeIn";
import { appConfig } from "@/config/appConfig";
import { completedCount, quest, useQuest, allComplete } from "@/lib/quest";
import { playSfx } from "@/lib/sfx";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";

function MiniCubeIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 44 44" aria-hidden="true">
      <polygon points="22,4 40,13 22,22 4,13" fill="#FFD9E7" stroke="#E64980" strokeWidth="1.5" />
      <polygon points="4,13 22,22 22,42 4,33" fill="#F783AC" stroke="#E64980" strokeWidth="1.5" />
      <polygon points="40,13 22,22 22,42 40,33" fill="#D0BFFF" stroke="#E64980" strokeWidth="1.5" />
    </svg>
  );
}

function PaddleIcon() {
  return <RacketIcon size={42} />;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const questState = useQuest();
  const completed = completedCount(questState);
  const unlocked = allComplete(questState);

  const go = (path: string) => {
    playSfx("click");
    navigate(path);
  };

  return (
    <FadeIn className="mx-auto max-w-5xl px-3 pb-28 pt-6 sm:px-6">
      {/* header */}
      <div className="text-center">
        <h1 className="font-letter text-3xl font-semibold tracking-tight text-rose-deep sm:text-4xl" data-testid="dashboard-title">
          {appConfig.playerOneLabel}&apos;s Quest
        </h1>
        <p className="mt-2 text-sm text-rose-muted sm:text-base">
          Complete all three missions to unlock your secret reward.
        </p>
      </div>

      {/* profile */}
      <div className="glass-card mx-auto mt-6 flex max-w-2xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-6 py-5 sm:justify-between" data-testid="dashboard-profile">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/70 bg-white/70">
            <PixelHeart size={26} />
          </span>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-rose-muted">Player</p>
            <p className="font-heading text-base font-extrabold text-rose-deep">{appConfig.playerOneLabel}</p>
          </div>
        </div>
        <div className="text-center">
          <p className="text-[10px] uppercase tracking-wider text-rose-muted">Rank</p>
          <p className="text-sm font-bold text-heart">My Favorite Player ♡</p>
        </div>
        <div className="text-center">
          <p className="text-[10px] uppercase tracking-wider text-rose-muted">Quest</p>
          <p className="text-sm font-bold text-rose-deep">The 365-Day Quest</p>
        </div>
        <div className="text-center">
          <p className="text-[10px] uppercase tracking-wider text-rose-muted">Missions Completed</p>
          <p className="font-pixel text-sm text-heart" data-testid="dashboard-missions-completed">
            {completed}/3
          </p>
        </div>
      </div>

      {/* progress */}
      <div className="glass-card mx-auto mt-5 max-w-2xl p-5">
        <QuestProgressBar completed={completed} />
      </div>

      {unlocked && (
        <div className="mx-auto mt-5 max-w-2xl rounded-2xl border border-heart/40 bg-heart/10 px-4 py-3 text-center" data-testid="all-missions-complete">
          <p className="font-pixel text-[11px] text-heart">All Missions Complete! ♡</p>
        </div>
      )}

      {/* missions */}
      <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3">
        {appConfig.missions.map((m, i) => (
          <div key={m.id} className="contents">
            <MissionCard
              id={m.id}
              number={m.number}
              title={m.title}
              description={m.description}
              objective={m.objective}
              difficulty={m.difficulty}
              complete={questState[m.id]}
              icon={
                m.id === "cubeMaster" ? (
                  <MiniCubeIcon />
                ) : m.id === "pingPongChampion" ? (
                  <PaddleIcon />
                ) : (
                  <span className="relative">
                    <svg width="38" height="38" viewBox="0 0 40 40" aria-hidden="true">
                      <circle cx="20" cy="20" r="11" fill="none" stroke="#FF5E97" strokeWidth="2.4" />
                      <line x1="20" y1="2" x2="20" y2="11" stroke="#FF5E97" strokeWidth="2.4" />
                      <line x1="20" y1="29" x2="20" y2="38" stroke="#FF5E97" strokeWidth="2.4" />
                      <line x1="2" y1="20" x2="11" y2="20" stroke="#FF5E97" strokeWidth="2.4" />
                      <line x1="29" y1="20" x2="38" y2="20" stroke="#FF5E97" strokeWidth="2.4" />
                      <circle cx="20" cy="20" r="2.4" fill="#FF5E97" />
                    </svg>
                  </span>
                )
              }
              onPlay={() => go(`/mission/${m.id === "cubeMaster" ? "cube" : m.id === "pingPongChampion" ? "pingpong" : "aim"}`)}
            />
          </div>
        ))}
      </div>

      {/* secret envelope */}
      <div className="glass-card relative mx-auto mt-9 max-w-2xl overflow-hidden p-8 text-center" data-testid="locked-envelope-panel">
        {unlocked && <div className="absolute inset-0 bg-baby-pink/30" aria-hidden="true" />}
        <div className={`relative flex justify-center ${unlocked ? "pt-14" : ""}`}>
          <GlowingEnvelope open={unlocked} size={104} testId="dashboard-envelope" />
        </div>
        <h3 className="relative mt-4 font-heading text-xl font-extrabold text-rose-deep">Secret Anniversary Invitation</h3>
        {!unlocked ? (
          <>
            <p className="relative mt-1 text-sm text-rose-muted">&ldquo;Complete all three missions to unlock.&rdquo;</p>
            <div className="relative mt-4 flex items-center justify-center gap-4">
              <PixelLock open={false} size={38} />
              <div className="flex items-center gap-1.5">
                {[0, 1, 2].map((i) => (
                  <PixelHeart key={i} size={16} color={i < completed ? "#E64980" : "#E6498030"} />
                ))}
              </div>
              <span className="font-pixel text-[10px] text-rose-muted">{completed}/3</span>
            </div>
          </>
        ) : (
          <div className="relative mt-4">
            <p className="text-sm text-rose-deep">Your reward is wrapped, sealed and waiting…</p>
            <Button onClick={() => go("/unlock")} className="btn-love mt-3 rounded-full px-7" data-testid="envelope-unlock-button">
              Open Your Secret Invitation ♡
            </Button>
          </div>
        )}
      </div>

      {/* footer utilities */}
      <div className="mx-auto mt-8 flex max-w-2xl flex-wrap items-center justify-center gap-2">
        {unlocked && (
          <Button variant="outline" className="rounded-full" onClick={() => go("/memories")} data-testid="dashboard-memories-button">
            <Images className="mr-1.5 h-4 w-4" /> Our Memories & Collages ♡
          </Button>
        )}
        <Dialog>
          <DialogTrigger
            render={
              <Button variant="ghost" size="sm" className="rounded-full text-rose-muted hover:text-destructive" data-testid="reset-progress-button">
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Reset Progress
              </Button>
            }
          />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reset all progress?</DialogTitle>
              <DialogDescription>
                This erases every completed mission, all saved solve times and your date acceptance. This cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="ghost" className="rounded-full">Keep my progress</Button>} />
              <DialogClose
                render={
                  <Button
                    variant="destructive"
                    className="rounded-full"
                    data-testid="reset-confirm-button"
                    onClick={() => {
                      quest.reset();
                      playSfx("click");
                      toast("Progress reset — a fresh quest awaits ♡");
                    }}
                  >
                    Reset everything
                  </Button>
                }
              />
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </FadeIn>
  );
}
