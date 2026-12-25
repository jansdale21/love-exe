import PixelHeart from "@/components/PixelHeart";

// Animated envelope + pixel lock, used by the dashboard, unlock reveal
// and the date invitation screen.

export function GlowingEnvelope({
  open,
  size = 110,
  testId,
  glow = false,
}: {
  open: boolean;
  size?: number;
  testId?: string;
  glow?: boolean;
}) {
  const w = size * 1.5;

  return (
    <div className="relative" style={{ width: w, height: size, perspective: 700 }} data-testid={testId}>
      {/* glow halo */}
      {glow && (
        <div
          className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF5E97]/30 blur-2xl transition-all duration-1000 ${open ? "h-[130%] w-[130%] opacity-100" : "h-[80%] w-[80%] opacity-50"}`}
        />
      )}

      {/* letter sliding out */}
      <div
        className="absolute left-1/2 rounded-lg border border-pink-100 bg-[#FFFDF7] shadow-lg"
        style={{
          width: w * 0.82,
          height: size * 0.72,
          bottom: size * 0.14,
          transform: `translateX(-50%) translateY(${open ? -size * 0.52 : size * 0.06}px)`,
          transition: "transform 1.5s cubic-bezier(.34,1.3,.5,1)",
          zIndex: 2,
        }}
      >
        <div className="space-y-1 p-2">
          <div className="h-1.5 w-3/4 rounded-full bg-pink-200/80" />
          <div className="h-1.5 w-1/2 rounded-full bg-pink-100" />
          <div className="mt-1 flex justify-center">
            <PixelHeart size={13} color="#E64980" />
          </div>
        </div>
      </div>

      {/* envelope back */}
      <div
        className="absolute inset-x-0 bottom-0 rounded-xl"
        style={{ height: "78%", background: "#E9A9B8", zIndex: 1 }}
      />

      {/* front pocket */}
      <div
        className="absolute inset-x-0 bottom-0 rounded-xl"
        style={{
          height: "80%",
          background: "#F0C1C9",
          clipPath: "polygon(0 0, 50% 46%, 100% 0, 100% 100%, 0 100%)",
          boxShadow: "0 6px 12px -8px rgba(69,54,59,.35)",
          zIndex: 3,
        }}
      />

      {/* flap */}
      <div
        className="absolute inset-x-0 top-0"
        style={{
          height: "62%",
          background: "#D77B8C",
          clipPath: "polygon(0 0, 100% 0, 50% 100%)",
          transformOrigin: "top center",
          transform: open ? "rotateX(178deg)" : "rotateX(0deg)",
          transition: "transform 1.6s cubic-bezier(.6,.05,.3,1)",
          zIndex: open ? 0 : 2,
          backfaceVisibility: "hidden",
        }}
      />

      {/* heart seal on the flap tip */}
      <div
        className="absolute left-1/2"
        style={{
          top: "44%",
          zIndex: 5,
          opacity: open ? 0 : 1,
          transform: `translateX(-50%) scale(${open ? 0.4 : 1})`,
          transition: "opacity .5s ease, transform .6s ease",
        }}
      >
        <PixelHeart size={26} color="#E64980" glow />
      </div>
    </div>
  );
}

export function PixelLock({ open, size = 44 }: { open: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className="overflow-visible">
      <g
        style={{
          transform: open ? "translate(7px,-9px) rotate(24deg)" : "translate(0,0)",
          transformOrigin: "16px 26px",
          transition: "transform .9s cubic-bezier(.5,1.6,.4,1), opacity .8s",
          opacity: open ? 0.55 : 1,
        }}
      >
        <path
          d="M15 26 V17 a9 9 0 0 1 18 0 v9"
          stroke="#B4690E"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
      </g>
      <rect x="9" y="24" width="30" height="22" rx="6" fill="#B4690E" />
      <rect x="9" y="24" width="30" height="22" rx="6" fill="url(#lockshine)" />
      <defs>
        <linearGradient id="lockshine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFD43B" stopOpacity="0.55" />
          <stop offset="1" stopColor="#B4690E" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="33" r="3.4" fill="#FFF7F9" />
      <rect x="22.4" y="34" width="3.2" height="7" rx="1.6" fill="#FFF7F9" />
    </svg>
  );
}
