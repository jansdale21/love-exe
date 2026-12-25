// Two crossed table-tennis rackets (red + black rubber, wooden handles) and a ball.
export default function RacketIcon({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" aria-hidden="true">
      <g transform="rotate(-28 15 18)">
        <rect x="12.5" y="25" width="5" height="13" rx="2" fill="#C68B4E" stroke="#9A6535" strokeWidth="0.8" />
        <ellipse cx="15" cy="16" rx="9.5" ry="10.5" fill="#D9A867" />
        <ellipse cx="15" cy="16" rx="8.3" ry="9.3" fill="#D6336C" />
      </g>
      <g transform="rotate(28 29 20)">
        <rect x="26.5" y="27" width="5" height="13" rx="2" fill="#C68B4E" stroke="#9A6535" strokeWidth="0.8" />
        <ellipse cx="29" cy="18" rx="9.5" ry="10.5" fill="#D9A867" />
        <ellipse cx="29" cy="18" rx="8.3" ry="9.3" fill="#2B2733" />
      </g>
      <circle cx="22" cy="6" r="3.6" fill="#FFF4E6" stroke="#FF922B" strokeWidth="1.2" />
    </svg>
  );
}
