import { useEffect, useMemo, useState } from "react";
import PixelHeart from "@/components/PixelHeart";

// Romantic celebration: heart confetti raining over the screen.
// Remount (or change `key`) to fire a fresh burst.

interface Piece {
  kind: "heart" | "confetti";
  left: number;
  size: number;
  delay: number;
  duration: number;
  color: string;
  drift: number;
  spin: number;
}

const COLORS = ["#E64980", "#F783AC", "#B197FC", "#74C0FC", "#FFD43B", "#FF5E97"];

export default function CelebrationBurst({
  count = 44,
  duration = 4600,
  gentle = false,
}: {
  count?: number;
  duration?: number;
  gentle?: boolean;
}) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setVisible(false), duration);
    return () => clearTimeout(t);
  }, [duration]);

  const pieces = useMemo<Piece[]>(() => {
    let s = Math.floor(Math.random() * 2147483000) + 1;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    return Array.from({ length: gentle ? Math.min(count, 20) : count }, (_, i) => ({
      kind: i % 3 === 0 ? "heart" : "confetti",
      left: rand() * 100,
      size: 6 + rand() * (i % 3 === 0 ? 16 : 8),
      delay: rand() * 1.6,
      duration: 2.6 + rand() * 2.2,
      color: COLORS[i % COLORS.length],
      drift: (rand() * 2 - 1) * 120,
      spin: rand() > 0.5 ? 540 : -540,
    }));
  }, [count, gentle]);

  if (!visible) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden="true">
      {pieces.map((p, i) =>
        p.kind === "heart" ? (
          <span
            key={i}
            className="confetti-piece absolute top-0"
            style={
              {
                left: `${p.left}%`,
                animationDuration: `${p.duration}s`,
                animationDelay: `${p.delay}s`,
                "--drift": `${p.drift}px`,
                "--spin": `${p.spin}deg`,
              } as React.CSSProperties
            }
          >
            <PixelHeart size={p.size + 6} color={p.color} />
          </span>
        ) : (
          <span
            key={i}
            className="confetti-piece absolute top-0 rounded-[2px]"
            style={
              {
                left: `${p.left}%`,
                width: p.size,
                height: p.size * 0.55,
                background: p.color,
                animationDuration: `${p.duration}s`,
                animationDelay: `${p.delay}s`,
                "--drift": `${p.drift}px`,
                "--spin": `${p.spin}deg`,
              } as React.CSSProperties
            }
          />
        ),
      )}
    </div>
  );
}
