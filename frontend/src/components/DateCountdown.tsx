import { appConfig } from "@/config/appConfig";
import { datePhase, targetTime, useNow } from "@/lib/dateDay";
import PixelHeart from "@/components/PixelHeart";

// Live countdown to the anniversary date (device local time).
export default function DateCountdown() {
  const now = useNow();
  const phase = datePhase(now);
  if (phase === "unknown") return null;

  if (phase === "today") {
    return (
      <div className="glass-card mt-8 w-full max-w-md p-6" data-testid="date-countdown">
        <span className="inline-block">
          <PixelHeart size={32} />
        </span>
        <p className="mt-2 font-pixel text-sm text-heart" data-testid="countdown-today">Today's our date ♡</p>
        <p className="mt-1 text-sm text-rose-deep">{appConfig.dateInvitation.date} — see you soon, love!</p>
      </div>
    );
  }
  if (phase === "after") {
    return (
      <div className="glass-card mt-8 w-full max-w-md p-5" data-testid="date-countdown">
        <p className="font-pixel text-[9px] tracking-wide text-pastel-purple-deep">OUR ANNIVERSARY DATE</p>
        <p className="mt-2 text-sm font-bold text-rose-deep" data-testid="countdown-after">{appConfig.dateInvitation.date} — a memory we'll keep forever ♡</p>
      </div>
    );
  }

  const diff = Math.max(0, targetTime() - now);
  const parts = [
    { label: "Days", value: Math.floor(diff / 86_400_000) },
    { label: "Hours", value: Math.floor((diff / 3_600_000) % 24) },
    { label: "Minutes", value: Math.floor((diff / 60_000) % 60) },
    { label: "Seconds", value: Math.floor((diff / 1000) % 60) },
  ];

  return (
    <div className="glass-card mt-8 w-full max-w-md p-5" data-testid="date-countdown">
      <p className="font-pixel text-[9px] tracking-wide text-pastel-purple-deep">COUNTDOWN TO OUR DATE ♡</p>
      <p className="mt-1 text-sm font-bold text-rose-deep">{appConfig.dateInvitation.date}</p>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {parts.map((p) => (
          <div key={p.label} className="rounded-2xl border border-white/70 bg-white/70 py-2.5">
            <p className="font-pixel text-base text-heart sm:text-lg" data-testid={`countdown-${p.label.toLowerCase()}`}>
              {String(p.value).padStart(2, "0")}
            </p>
            <p className="mt-1 text-[9px] uppercase tracking-wider text-rose-muted">{p.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
