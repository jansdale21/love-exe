import { useSyncExternalStore } from "react";
import type { CollageDesign } from "@/collage/templates";

// "Collage Collection" — saved on this device only (localStorage).
const KEY = "loveexe.collages.v1";
const listeners = new Set<() => void>();

function read(): CollageDesign[] {
  try {
    const raw = localStorage.getItem(KEY);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(arr) ? (arr as CollageDesign[]) : [];
  } catch {
    return [];
  }
}

let state: CollageDesign[] = read();

function write(next: CollageDesign[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    return false;
  }
  state = next;
  listeners.forEach((l) => l());
  return true;
}

export const collages = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  /** Insert or update; newest first. Returns false if device storage is full. */
  save(design: CollageDesign): boolean {
    const rest = state.filter((c) => c.id !== design.id);
    return write([design, ...rest]);
  },
  remove(id: string) {
    write(state.filter((c) => c.id !== id));
  },
};

export function useCollages(): CollageDesign[] {
  return useSyncExternalStore(collages.subscribe, collages.get);
}
