export function SanctuaryArt() {
  // Precision radial degree ticks for outer astrolabe ring
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const angle = i * 5;
    const isMajor = i % 6 === 0;
    const isMid = i % 3 === 0;
    return { angle, isMajor, isMid };
  });

  return (
    <div className="sanctuary-backdrop" aria-hidden="true">
      {/* Soft diffused optical prism washes — restrained, museum-grade */}
      <div className="sanctuary-wash sanctuary-wash--ice" />
      <div className="sanctuary-wash sanctuary-wash--rose" />
      <div className="sanctuary-grain" />

      {/* Right-aligned Liquid-Silver Celestial Astrolabe & Spiked Halo Sculpture */}
      <div className="sanctuary-sculpture-wrap">
        <svg
          className="sanctuary-svg"
          viewBox="0 0 760 760"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="silver-blade" x1="120" y1="80" x2="640" y2="680" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="28%" stopColor="#CFD6E3" />
              <stop offset="52%" stopColor="#4A5568" />
              <stop offset="76%" stopColor="#E5EAF2" />
              <stop offset="100%" stopColor="#1E2430" />
            </linearGradient>

            <linearGradient id="silver-soft" x1="0" y1="0" x2="760" y2="760" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="45%" stopColor="#B8C3D6" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>

            <linearGradient id="ice-prism" x1="180" y1="180" x2="580" y2="580" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#00C4B4" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#7DD3FC" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#E60023" stopOpacity="0.85" />
            </linearGradient>

            <linearGradient id="spear-crimson" x1="30" y1="380" x2="730" y2="380" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E60023" stopOpacity="0" />
              <stop offset="22%" stopColor="#E60023" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#14161D" stopOpacity="0.95" />
              <stop offset="78%" stopColor="#00B8A9" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#00B8A9" stopOpacity="0" />
            </linearGradient>

            <radialGradient id="core-aura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#00C4B4" stopOpacity="0.22" />
              <stop offset="48%" stopColor="#94A3B8" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#F5F5F7" stopOpacity="0" />
            </radialGradient>

            <filter id="chrome-shadow" x="-15%" y="-15%" width="130%" height="130%">
              <feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#181C28" floodOpacity="0.16" />
            </filter>
          </defs>

          {/* Ambient center glow */}
          <circle cx="380" cy="380" r="310" fill="url(#core-aura)" />

          {/* Outer slowly rotating astrolabe ring with precision degree ticks */}
          <g className="astro-spin-slow" style={{ transformOrigin: '380px 380px' }}>
            <circle
              cx="380"
              cy="380"
              r="316"
              stroke="#1A1D24"
              strokeOpacity="0.16"
              strokeWidth="1"
            />
            <circle
              cx="380"
              cy="380"
              r="286"
              stroke="#1A1D24"
              strokeOpacity="0.28"
              strokeWidth="1"
              strokeDasharray="3 7"
            />

            {ticks.map(({ angle, isMajor, isMid }) => {
              const r1 = isMajor ? 290 : isMid ? 298 : 304;
              const r2 = 316;
              return (
                <line
                  key={angle}
                  x1="380"
                  y1={380 - r1}
                  x2="380"
                  y2={380 - r2}
                  stroke={isMajor ? '#E60023' : '#181B22'}
                  strokeOpacity={isMajor ? 0.72 : isMid ? 0.38 : 0.2}
                  strokeWidth={isMajor ? 1.5 : 1}
                  transform={`rotate(${angle} 380 380)`}
                />
              );
            })}
          </g>

          {/* Counter-rotating tilted celestial orbits */}
          <g className="astro-spin-reverse" style={{ transformOrigin: '380px 380px' }}>
            <ellipse
              cx="380"
              cy="380"
              rx="258"
              ry="92"
              stroke="url(#ice-prism)"
              strokeWidth="1.5"
              transform="rotate(-28 380 380)"
            />
            <ellipse
              cx="380"
              cy="380"
              rx="258"
              ry="92"
              stroke="#16181F"
              strokeOpacity="0.26"
              strokeWidth="1.1"
              transform="rotate(34 380 380)"
            />
            <circle cx="606" cy="259" r="5" fill="#00C4B4" />
            <circle cx="154" cy="501" r="4.5" fill="#E60023" />
          </g>

          {/* Horizontal piercing razor axis echoing the dark skull spear */}
          <line
            x1="28"
            y1="380"
            x2="732"
            y2="380"
            stroke="url(#spear-crimson)"
            strokeWidth="2"
          />
          <polygon points="108,380 218,369 202,380 218,391" fill="#E60023" opacity="0.88" />
          <polygon points="652,380 542,372 556,380 542,388" fill="#00B8A9" opacity="0.88" />

          {/* Vertical razor needle */}
          <line
            x1="380"
            y1="44"
            x2="380"
            y2="716"
            stroke="#16181F"
            strokeOpacity="0.18"
            strokeWidth="1"
          />

          {/* Inner sculptural chrome ring */}
          <circle
            cx="380"
            cy="380"
            r="176"
            stroke="url(#silver-blade)"
            strokeWidth="2.5"
          />
          <circle
            cx="380"
            cy="380"
            r="164"
            stroke="#14161D"
            strokeOpacity="0.14"
            strokeWidth="1"
          />

          {/* Centerpiece: Sharp Liquid-Silver 8-Pointed Angelic Star Sculpture */}
          <g filter="url(#chrome-shadow)" className="astro-float">
            {/* Diagonal secondary chrome spikes */}
            <path
              d="M380 210 L402 358 L550 380 L402 402 L380 550 L358 402 L210 380 L358 358 Z"
              fill="url(#silver-soft)"
              transform="rotate(45 380 380)"
            />

            {/* Primary elongated razor liquid-chrome 4-point star */}
            <path
              d="M380 124 C392 290 426 356 636 380 C426 404 392 470 380 636 C368 470 334 404 124 380 C334 356 368 290 380 124 Z"
              fill="url(#silver-blade)"
              stroke="#1B1F29"
              strokeOpacity="0.32"
              strokeWidth="1.2"
            />

            {/* Inner dark obsidian-chrome facet contrast */}
            <path
              d="M380 232 C387 328 404 364 528 380 C404 396 387 432 380 528 C373 432 356 396 232 380 C356 364 373 328 380 232 Z"
              fill="#FFFFFF"
              fillOpacity="0.82"
            />

            {/* Surgical cyan + obsidian center eye */}
            <circle cx="380" cy="380" r="24" fill="#12141B" />
            <circle cx="380" cy="380" r="14" fill="none" stroke="#00D4C4" strokeWidth="2.5" />
            <circle cx="380" cy="380" r="4.5" fill="#E60023" />
          </g>

          {/* Subtle moon phases at top of astrolabe */}
          <g opacity="0.55">
            <circle cx="332" cy="108" r="6" stroke="#181B22" strokeWidth="1.2" />
            <circle cx="356" cy="108" r="6" fill="#181B22" fillOpacity="0.35" />
            <circle cx="380" cy="108" r="6" fill="#181B22" />
            <circle cx="404" cy="108" r="6" fill="#181B22" fillOpacity="0.35" />
            <circle cx="428" cy="108" r="6" stroke="#181B22" strokeWidth="1.2" />
          </g>
        </svg>
      </div>
    </div>
  );
}
