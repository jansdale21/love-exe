import { useState } from "react";
import { ChevronDown, Music2, Pause, Play, Volume2, VolumeX } from "lucide-react";
import PixelHeart from "@/components/PixelHeart";
import { useMusic } from "@/lib/MusicProvider";
import { playSfx } from "@/lib/sfx";
import { appConfig } from "@/config/appConfig";

// Compact floating music player for "blue" by yung kai.
// Collapses to a tiny disc on small screens so it never covers game controls.

export default function MusicPlayer() {
  const music = useMusic();
  const { prefs, playing, missing, autoplayBlocked } = music;
  const [collapsed, setCollapsed] = useState(true);

  const togglePlay = () => {
    playSfx("click");
    if (playing) music.pause();
    else music.play();
  };

  return (
    <div className="fixed bottom-3 right-3 z-50 sm:bottom-5 sm:right-5" data-testid="music-player">
      {collapsed ? (
        <div className="relative flex items-center gap-2 rounded-full border border-pink-300/40 bg-[#2D2030] py-1.5 pl-1.5 pr-2 text-white shadow-lg">
          <button
            onClick={() => {
              playSfx("click");
              setCollapsed(false);
            }}
            className="flex items-center gap-2 rounded-full transition hover:opacity-90"
            aria-label="Expand music player"
            data-testid="music-player-expand"
          >
            <span className="vinyl h-9 w-9 shrink-0" style={{ animationPlayState: playing ? "running" : "paused" }}>
              <span className="vinyl-label" />
            </span>
            <span className="hidden min-w-0 text-left leading-tight sm:block">
              <span className="block text-xs font-bold" data-testid="music-title">{appConfig.music.title}</span>
              <span className="block text-[10px] text-[#D6C7E8]" data-testid="music-artist">{appConfig.music.artist}</span>
            </span>
          </button>
          <span className={`anim-wave hidden h-3 items-end gap-[2px] sm:flex ${playing ? "" : "wave-paused"}`} aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="w-[2px] rounded-full bg-[#FF85B2]" style={{ animationDelay: `${i * 0.12}s` }} />
            ))}
          </span>
          <button
            onClick={togglePlay}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-heart text-white transition hover:opacity-90"
            aria-label={playing ? "Pause music" : "Play music"}
            data-testid="music-play-button-mini"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 translate-x-[1px]" />}
          </button>
          {playing && (
            <span className="absolute -left-1 -top-2 anim-float" style={{ ["--drift"]: "-6px" } as React.CSSProperties}>
              <PixelHeart size={14} color="#FF85B2" />
            </span>
          )}
        </div>
      ) : (
        <div className="w-[248px] rounded-2xl border border-pink-300/30 bg-[#2D2030] p-4 text-white shadow-xl sm:w-[268px]">
          <div className="flex items-center gap-3">
            {/* vinyl */}
            <span className="relative shrink-0">
              <span className="vinyl h-14 w-14" style={{ animationPlayState: playing ? "running" : "paused" }}>
                <span className="vinyl-label" />
              </span>
              {playing && (
                <span className="absolute -right-2 -top-2 anim-float" style={{ ["--drift"]: "5px" } as React.CSSProperties}>
                  <PixelHeart size={15} color="#FF85B2" />
                </span>
              )}
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <Music2 className="h-3.5 w-3.5 shrink-0 text-[#FF85B2]" />
                <p className="truncate text-sm font-bold leading-tight" data-testid="music-title">
                  {appConfig.music.title}
                </p>
              </div>
              <p className="truncate text-xs text-[#D6C7E8]" data-testid="music-artist">
                {appConfig.music.artist}
              </p>
              {/* waveform */}
              <span className={`anim-wave mt-1.5 flex h-3 items-end gap-[3px] ${playing ? "" : "wave-paused"}`} aria-hidden="true">
                {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                  <span key={i} className="w-[3px] rounded-full bg-[#FF85B2]" style={{ animationDelay: `${i * 0.12}s` }} />
                ))}
              </span>
              {missing && (
                <p className="mt-1 text-[10px] leading-tight text-[#D6C7E8]/80" data-testid="music-missing-hint">
                  Add your audio file at {appConfig.music.file} to hear it ♡
                </p>
              )}
              {autoplayBlocked && !missing && (
                <p className="mt-1 text-[10px] leading-tight text-[#D6C7E8]/80" data-testid="music-autoplay-hint">
                  Your browser blocked autoplay. Tap or press a key to start the music.
                </p>
              )}
            </div>

            <button
              onClick={() => {
                playSfx("click");
                setCollapsed(true);
              }}
              className="self-start rounded-full p-1 text-[#D6C7E8] transition hover:bg-white/10 hover:text-white"
              aria-label="Collapse music player"
              data-testid="music-player-collapse"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={togglePlay}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-heart text-white transition hover:opacity-90"
              aria-label={playing ? "Pause music" : "Play music"}
              data-testid="music-play-button"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-[1px]" />}
            </button>
            <button
              onClick={() => {
                playSfx("click");
                music.toggleMuted();
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/85 transition hover:bg-white/10"
              aria-label={prefs.muted ? "Unmute music" : "Mute music"}
              aria-pressed={prefs.muted}
              data-testid="music-mute-button"
            >
              {prefs.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={prefs.volume}
              onChange={(e) => music.setVolume(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer accent-[#FF85B2]"
              aria-label="Music volume"
              data-testid="music-volume-slider"
            />
          </div>
        </div>
      )}
    </div>
  );
}
