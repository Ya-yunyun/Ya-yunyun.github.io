interface StarSpec {
  top: string;
  left: string;
  size: number;
  delay: string;
  duration: string;
  color: string;
}

const STARS: StarSpec[] = [
  { top: '8%', left: '6%', size: 18, delay: '0s', duration: '3.6s', color: '#F5D0FE' },
  { top: '14%', left: '88%', size: 22, delay: '0.8s', duration: '4.2s', color: '#FF8BD2' },
  { top: '26%', left: '16%', size: 12, delay: '1.4s', duration: '3.1s', color: '#67E8F9' },
  { top: '34%', left: '94%', size: 14, delay: '0.3s', duration: '3.9s', color: '#E2E8F0' },
  { top: '52%', left: '4%', size: 20, delay: '1.9s', duration: '4.5s', color: '#C084FC' },
  { top: '68%', left: '91%', size: 18, delay: '1.1s', duration: '3.7s', color: '#FF8BD2' },
  { top: '82%', left: '11%', size: 15, delay: '2.2s', duration: '4.0s', color: '#67E8F9' },
  { top: '88%', left: '80%', size: 24, delay: '0.5s', duration: '4.8s', color: '#F8FAFC' },
  { top: '44%', left: '49%', size: 13, delay: '1.6s', duration: '3.4s', color: '#F5D0FE' },
];

export function ChromeStar({
  size = 22,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="y2k-chrome-star" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="38%" stopColor="#E2E8F0" />
          <stop offset="68%" stopColor="#F9A8D4" />
          <stop offset="100%" stopColor="#A5F3FC" />
        </linearGradient>
      </defs>
      <path
        d="M32 4C34 21 43 30 60 32C43 34 34 43 32 60C30 43 21 34 4 32C21 30 30 21 32 4Z"
        fill="url(#y2k-chrome-star)"
      />
    </svg>
  );
}

export function Y2KOrbitalEmblem() {
  return (
    <div className="y2k-orbital-emblem" aria-hidden="true">
      <svg width="132" height="132" viewBox="0 0 140 140" fill="none">
        <defs>
          <linearGradient id="orb-chrome" x1="16" y1="12" x2="124" y2="128" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="35%" stopColor="#E2E8F0" />
            <stop offset="70%" stopColor="#FF7AC6" />
            <stop offset="100%" stopColor="#818CF8" />
          </linearGradient>
          <linearGradient id="orb-ring" x1="10" y1="70" x2="130" y2="70" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.15" />
            <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="75%" stopColor="#FF59B4" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#C084FC" stopOpacity="0.2" />
          </linearGradient>
          <radialGradient id="orb-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FF59B4" stopOpacity="0.48" />
            <stop offset="60%" stopColor="#A855F7" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0B0716" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="70" cy="70" r="62" fill="url(#orb-glow)" />

        {/* Tilted Y2K Orbital Rings */}
        <g transform="rotate(-24 70 70)">
          <ellipse
            cx="70"
            cy="70"
            rx="56"
            ry="20"
            stroke="url(#orb-ring)"
            strokeWidth="2.4"
          />
          <circle cx="122" cy="64" r="4.5" fill="#67E8F9" />
        </g>
        <g transform="rotate(28 70 70)">
          <ellipse
            cx="70"
            cy="70"
            rx="52"
            ry="16"
            stroke="rgba(245, 208, 254, 0.45)"
            strokeWidth="1.4"
            strokeDasharray="4 4"
          />
        </g>

        {/* Center Liquid Chrome Star */}
        <path
          d="M70 24C73 51 89 67 116 70C89 73 73 89 70 116C67 89 51 73 24 70C51 67 67 51 70 24Z"
          fill="url(#orb-chrome)"
        />
        <path
          d="M70 43C71.5 57 83 68.5 97 70C83 71.5 71.5 83 70 97C68.5 83 57 71.5 43 70C57 68.5 68.5 57 70 43Z"
          fill="#FFFFFF"
          fillOpacity="0.72"
        />

        {/* Mini Accent Sparkles */}
        <path d="M27 32L29 38L35 40L29 42L27 48L25 42L19 40L25 38L27 32Z" fill="#67E8F9" />
        <path d="M111 94L112.5 99L117.5 100.5L112.5 102L111 107L109.5 102L104.5 100.5L109.5 99L111 94Z" fill="#FF8BD2" />
      </svg>
    </div>
  );
}

export function StarfieldBackdrop() {
  return (
    <div className="y2k-backdrop" aria-hidden="true">
      <div className="y2k-nebula y2k-nebula--pink" />
      <div className="y2k-nebula y2k-nebula--violet" />
      <div className="y2k-nebula y2k-nebula--cyan" />
      <div className="y2k-cyber-grid" />
      {STARS.map((s, idx) => (
        <svg
          key={idx}
          className="y2k-twinkle-star"
          width={s.size}
          height={s.size}
          viewBox="0 0 32 32"
          style={{
            top: s.top,
            left: s.left,
            animationDelay: s.delay,
            animationDuration: s.duration,
          }}
        >
          <path
            d="M16 1C17.2 10.5 21.5 14.8 31 16C21.5 17.2 17.2 21.5 16 31C14.8 21.5 10.5 17.2 1 16C10.5 14.8 14.8 10.5 16 1Z"
            fill={s.color}
          />
        </svg>
      ))}
    </div>
  );
}
