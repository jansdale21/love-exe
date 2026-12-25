import { useId } from "react";

// Cute pixel-art heart built from grid cells, with optional gradual fill.
const CELLS: Array<[number, number]> = [
  [1, 0], [2, 0], [4, 0], [5, 0],
  [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1],
  [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2],
  [1, 3], [2, 3], [3, 3], [4, 3], [5, 3],
  [2, 4], [3, 4], [4, 4],
  [3, 5],
];

interface PixelHeartProps {
  size?: number;
  color?: string;
  dimColor?: string;
  /** 0..1 — how much of the heart is filled from the bottom up */
  fill?: number;
  className?: string;
  glow?: boolean;
}

export default function PixelHeart({
  size = 64,
  color = "#E64980",
  dimColor = "rgba(230, 73, 128, 0.16)",
  fill = 1,
  className,
  glow = false,
}: PixelHeartProps) {
  const clipId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const w = 7;
  const h = 6;
  const clipY = h - h * Math.max(0, Math.min(1, fill));

  return (
    <svg
      width={size}
      height={(size * h) / w}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      className={className}
      style={glow ? { filter: `drop-shadow(0 0 ${Math.round(size / 5)}px ${color}66)` } : undefined}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={`heart-fill-${clipId}`}>
          <rect x={-1} y={clipY} width={w + 2} height={h + 1} />
        </clipPath>
      </defs>
      {fill < 1 &&
        CELLS.map(([x, y], i) => (
          <rect key={`dim-${i}`} x={x} y={y} width={1.02} height={1.02} fill={dimColor} />
        ))}
      <g clipPath={`url(#heart-fill-${clipId})`}>
        {CELLS.map(([x, y], i) => (
          <rect key={`full-${i}`} x={x} y={y} width={1.02} height={1.02} fill={color} />
        ))}
      </g>
    </svg>
  );
}
