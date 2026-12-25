import { useSyncExternalStore } from "react";

// ------------------------------------------------------------------
// Central mission-progress store, persisted in localStorage.
// {
//   "cubeMaster": false,
//   "pingPongChampion": false,
//   "aimTrainer": false
// }
// ------------------------------------------------------------------

export type MissionId = "cubeMaster" | "pingPongChampion" | "aimTrainer";

export interface QuestState {
  cubeMaster: boolean;
  pingPongChampion: boolean;
  aimTrainer: boolean;
  accepted: boolean;
  unlockSeen: boolean;
}

const KEY = "loveexe.quest.v1";
const CUBE_SOLVES_KEY = "loveexe.cube.solves.v1";
const listeners = new Set<() => void>();

const FALLBACK: QuestState = {
  cubeMaster: false,
  pingPongChampion: false,
  aimTrainer: false,
  accepted: false,
  unlockSeen: false,
};

function read(): QuestState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...FALLBACK };
    return { ...FALLBACK, ...(JSON.parse(raw) as Partial<QuestState>) };
  } catch {
    return { ...FALLBACK };
  }
}

let state: QuestState = read();

function write(next: QuestState): void {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable — progress lives for the session only */
  }
  listeners.forEach((l) => l());
}

export const quest = {
  get: (): QuestState => state,
  subscribe(l: () => void): () => void {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  complete(mission: MissionId): void {
    if (!state[mission]) write({ ...state, [mission]: true });
  },
  setAccepted(): void {
    if (!state.accepted) write({ ...state, accepted: true });
  },
  markUnlockSeen(): void {
    if (!state.unlockSeen) write({ ...state, unlockSeen: true });
  },
  reset(): void {
    write({ ...FALLBACK });
    try {
      localStorage.removeItem(CUBE_SOLVES_KEY);
    } catch {
      /* ignore */
    }
  },
};

export function useQuest(): QuestState {
  return useSyncExternalStore(quest.subscribe, quest.get);
}

export function completedCount(s: QuestState): number {
  return (s.cubeMaster ? 1 : 0) + (s.pingPongChampion ? 1 : 0) + (s.aimTrainer ? 1 : 0);
}

export function allComplete(s: QuestState): boolean {
  return s.cubeMaster && s.pingPongChampion && s.aimTrainer;
}

export function hasAnyProgress(s: QuestState): boolean {
  return completedCount(s) > 0 || s.accepted;
}

// ---- Cube solve-set persistence ------------------------------------

export function loadCubeSolves(): number[] {
  try {
    const raw = localStorage.getItem(CUBE_SOLVES_KEY);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(arr)) return [];
    return arr.filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0).slice(0, 5);
  } catch {
    return [];
  }
}

export function saveCubeSolves(solves: number[]): void {
  try {
    localStorage.setItem(CUBE_SOLVES_KEY, JSON.stringify(solves));
  } catch {
    /* ignore */
  }
}

/** Parse a manual time entry: "24.5", "24,5", "1:24.5" → seconds. */
export function parseTimeEntry(raw: string): number | null {
  const text = raw.trim().replace(",", ".");
  if (!text) return null;
  const mm = /^(\d{1,2}):(\d{1,2}(?:\.\d{1,2})?)$/.exec(text);
  if (mm) {
    const seconds = Number(mm[1]) * 60 + Number(mm[2]);
    return seconds > 0 && seconds <= 600 ? Math.round(seconds * 100) / 100 : null;
  }
  const n = Number(text);
  if (!Number.isFinite(n) || n <= 0 || n > 600) return null;
  return Math.round(n * 100) / 100;
}

export function formatSeconds(s: number): string {
  return `${s.toFixed(2)}s`;
}

export function formatClock(ms: number): string {
  const total = Math.max(0, ms);
  const m = Math.floor(total / 60000);
  const s = Math.floor((total % 60000) / 1000);
  const cs = Math.floor((total % 1000) / 10);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}
