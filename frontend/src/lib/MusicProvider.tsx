import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { appConfig } from "@/config/appConfig";

// ------------------------------------------------------------------
// Persistent background-music provider.
// One <audio> element lives here, OUTSIDE the route tree, so "blue"
// keeps playing across every screen. If the configured file is
// missing, the whole site stays fully functional without music.
// ------------------------------------------------------------------

interface MusicPrefs {
  enabled: boolean;
  volume: number;
  muted: boolean;
}

const KEY = "loveexe.music.v1";

function loadPrefs(): MusicPrefs {
  const defaults: MusicPrefs = { enabled: true, volume: appConfig.music.volume, muted: false };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<MusicPrefs>;
    return {
      enabled: typeof parsed.enabled === "boolean" ? parsed.enabled : defaults.enabled,
      volume: typeof parsed.volume === "number" && parsed.volume >= 0 && parsed.volume <= 1 ? parsed.volume : defaults.volume,
      muted: typeof parsed.muted === "boolean" ? parsed.muted : defaults.muted,
    };
  } catch {
    return defaults;
  }
}

interface MusicContextValue {
  prefs: MusicPrefs;
  playing: boolean;
  missing: boolean;
  autoplayBlocked: boolean;
  setEnabled: (v: boolean) => void;
  setVolume: (v: number) => void;
  toggleMuted: () => void;
  play: () => void;
  pause: () => void;
  /** Temporarily lower the music (gameplay) — call restoreVolume() after. */
  duck: (level: number) => void;
  restoreVolume: () => void;
}

const MusicContext = createContext<MusicContextValue | null>(null);

export function useMusic(): MusicContextValue {
  const v = useContext(MusicContext);
  if (!v) throw new Error("useMusic must be used within MusicProvider");
  return v;
}

export function MusicProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const duckRef = useRef<number | null>(null);
  const autoplayAttemptedRef = useRef(false);
  const [prefs, setPrefs] = useState<MusicPrefs>(loadPrefs);
  const [playing, setPlaying] = useState(false);
  const [missing, setMissing] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  const persist = useCallback((next: MusicPrefs) => {
    setPrefs(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = prefs.muted ? 0 : (duckRef.current ?? prefs.volume);
    if (!prefs.enabled && !el.paused) el.pause();
  }, [prefs]);

  const play = useCallback(() => {
    const el = audioRef.current;
    if (!el || !el.paused) return;
    el.play()
      .then(() => {
        setPlaying(true);
        setAutoplayBlocked(false);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "NotAllowedError") {
          setAutoplayBlocked(true);
          return;
        }
        console.error("Background music could not be played.", error);
      });
  }, []);

  useEffect(() => {
    if (autoplayAttemptedRef.current) return;
    autoplayAttemptedRef.current = true;
    if (prefs.enabled && !prefs.muted) play();
  }, [prefs.enabled, prefs.muted, play]);

  useEffect(() => {
    if (!autoplayBlocked || !prefs.enabled || prefs.muted) return;

    const retryPlayback = () => play();
    window.addEventListener("pointerdown", retryPlayback);
    window.addEventListener("keydown", retryPlayback);
    return () => {
      window.removeEventListener("pointerdown", retryPlayback);
      window.removeEventListener("keydown", retryPlayback);
    };
  }, [autoplayBlocked, prefs.enabled, prefs.muted, play]);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const duck = useCallback(
    (level: number) => {
      duckRef.current = level;
      const el = audioRef.current;
      if (el && !prefs.muted) el.volume = Math.max(0, Math.min(1, level));
    },
    [prefs.muted],
  );

  const restoreVolume = useCallback(() => {
    duckRef.current = null;
    const el = audioRef.current;
    if (el) el.volume = prefs.muted ? 0 : prefs.volume;
  }, [prefs.muted, prefs.volume]);

  const value = useMemo<MusicContextValue>(
    () => ({
      prefs,
      playing,
      missing,
      autoplayBlocked,
      setEnabled: (v) => {
        persist({ ...prefs, enabled: v });
        if (v) play();
      },
      setVolume: (v) => persist({ ...prefs, volume: v }),
      toggleMuted: () => persist({ ...prefs, muted: !prefs.muted }),
      play,
      pause,
      duck,
      restoreVolume,
    }),
    [prefs, playing, missing, autoplayBlocked, persist, play, pause, duck, restoreVolume],
  );

  return (
    <MusicContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        src={appConfig.music.file}
        autoPlay={prefs.enabled && !prefs.muted}
        loop
        preload="auto"
        onError={() => setMissing(true)}
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
    </MusicContext.Provider>
  );
}
