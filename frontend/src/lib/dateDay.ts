import { useEffect, useState } from "react";
import { appConfig } from "@/config/appConfig";

// Where are we relative to the anniversary date (device local time)?
export type DatePhase = "before" | "today" | "after" | "unknown";

const DAY_MS = 86_400_000;

export function datePhase(now: number): DatePhase {
  const target = new Date(appConfig.dateInvitation.dateISO).getTime();
  if (Number.isNaN(target)) return "unknown";
  if (now < target) return "before";
  // "today" = from the countdown hitting zero until the end of that calendar day
  const end = new Date(target);
  end.setHours(24, 0, 0, 0);
  const endMs = Math.max(end.getTime(), target + 1);
  return now < Math.min(endMs, target + DAY_MS) ? "today" : "after";
}

export function targetTime(): number {
  return new Date(appConfig.dateInvitation.dateISO).getTime();
}

/** Ticking clock (1s) for countdown-driven UI. */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(t);
  }, [intervalMs]);
  return now;
}
