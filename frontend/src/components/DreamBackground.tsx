import { useMemo } from "react";

// Fixed romantic backdrop: dreamy gradient (on body), floating hearts,
// glowing stars and sparkles. Purely decorative — pointer-events none.

interface Floater {
  left: string;
  top: string;
  size: number;
  delay: string;
  duration: string;
  opacity: number;
  color: string;
  drift: string;
}

function makeFloaters(count: number, seed: number): Floater[] {
  // Deterministic pseudo-random so React strict-mode remounts look identical.
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  const colors = ["#F783AC", "#E64980", "#B197FC", "#74C0FC", "#D0BFFF"];
  return Array.from({ length: count }, (_, i) => ({
    left: `${(rand() * 96 + 2).toFixed(1)}%`,
    top: `${(rand() * 92 + 4).toFixed(1)}%`,
    size: Math.round(rand() * 18 + 12),
    delay: `${(rand() * 8).toFixed(1)}s`,
    duration: `${(rand() * 7 + 7).toFixed(1)}s`,
    opacity: 0.35 + rand() * 0.4,
    color: colors[i % colors.length],
    drift: `${(rand() * 40 - 20).toFixed(0)}px`,
  }));
}

function HeartGlyph({ size, color, opacity }: { size: number; color: string; opacity: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ opacity }} aria-hidden="true">
      <path
        d="M12 21s-7.5-4.9-10-9.2C.4 8.9 1.7 5 5.2 4.3 7.4 3.9 9.5 4.9 12 7.6c2.5-2.7 4.6-3.7 6.8-3.3 3.5.7 4.8 4.6 3.2 7.5C19.5 16.1 12 21 12 21z"
        fill={color}
      />
    </svg>
  );
}

export default function DreamBackground() {
  const hearts = useMemo(() => makeFloaters(12, 1234567), []);
  const stars = useMemo(() => makeFloaters(20, 9876543), []);
  const sparkles = useMemo(() => makeFloaters(8, 5555555), []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* soft glow blobs */}
      <div className="absolute -top-32 right-[-10%] h-[420px] w-[420px] rounded-full bg-pastel-purple/40 blur-3xl" />
      <div className="absolute bottom-[-15%] left-[-8%] h-[380px] w-[380px] rounded-full bg-sky-dream/50 blur-3xl" />
      <div className="absolute top-1/3 left-1/2 h-[300px] w-[300px] -translate-x-1/2 rounded-full bg-baby-pink/50 blur-3xl" />

      {/* glowing stars */}
      {stars.map((st, i) => (
        <span
          key={`star-${i}`}
          className="anim-twinkle absolute rounded-full"
          style={{
            left: st.left,
            top: st.top,
            width: st.size / 6 + 2,
            height: st.size / 6 + 2,
            background: i % 3 === 0 ? "#FFD43B" : "#FFFFFF",
            boxShadow: `0 0 ${st.size / 3}px ${i % 3 === 0 ? "rgba(255,212,59,.9)" : "rgba(255,255,255,.9)"}`,
            animationDelay: st.delay,
            animationDuration: st.duration,
            opacity: st.opacity,
          }}
        />
      ))}

      {/* floating hearts */}
      {hearts.map((h, i) => (
        <span
          key={`heart-${i}`}
          className="anim-float absolute"
          style={
            {
              left: h.left,
              top: h.top,
              animationDelay: h.delay,
              animationDuration: h.duration,
              "--drift": h.drift,
            } as React.CSSProperties
          }
        >
          <HeartGlyph size={h.size} color={h.color} opacity={h.opacity} />
        </span>
      ))}

      {/* sparkles */}
      {sparkles.map((sp, i) => (
        <svg
          key={`sparkle-${i}`}
          className="anim-sparkle absolute"
          style={{ left: sp.left, top: sp.top, animationDelay: sp.delay, animationDuration: `${(i % 4) + 3}s` }}
          width={sp.size / 1.6}
          height={sp.size / 1.6}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M12 0 L14.2 9.8 L24 12 L14.2 14.2 L12 24 L9.8 14.2 L0 12 L9.8 9.8 Z" fill={i % 2 ? "#E64980" : "#B197FC"} opacity={0.7} />
        </svg>
      ))}
    </div>
  );
}
