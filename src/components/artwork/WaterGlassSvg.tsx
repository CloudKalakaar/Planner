import React from 'react';

interface Props {
  cups: number;
  goal: number;
  pouring?: boolean;
  compact?: boolean;
}

export const WaterGlassSvg: React.FC<Props> = ({
  cups,
  goal,
  pouring = false,
  compact = false,
}) => {
  const ratio = Math.min(1, Math.max(0, goal > 0 ? cups / goal : 0));
  const bottomY = 132;
  const topY = 30;
  const fillHeight = ratio * (bottomY - topY);
  const waterTopY = bottomY - fillHeight;
  const amp = pouring ? 4.5 : 2.2;

  return (
    <svg
      viewBox="0 0 130 155"
      className={compact ? 'w-26 h-30 mx-auto' : 'w-30 h-36 sm:w-34 sm:h-42 mx-auto'}
      aria-label={`Water intake ${cups} of ${goal} cups`}
    >
      <defs>
        <clipPath id="realisticGlassClip">
          <path d="M25 22 L105 22 L93 133 C92 140 38 140 37 133 Z" />
        </clipPath>
        <linearGradient id="waterBackGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8FD4F2" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#3B94C4" stopOpacity="0.86" />
        </linearGradient>
        <linearGradient id="waterFrontGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6DC4EB" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#2A7FB0" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="pourStreamGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#B8E7FA" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#4FAFD9" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="crystalGlassTint" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
          <stop offset="22%" stopColor="#F0F8FC" stopOpacity="0.24" />
          <stop offset="76%" stopColor="#D6E8F0" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.62" />
        </linearGradient>
      </defs>

      {/* Soft glass base shadow */}
      <ellipse cx="65" cy="142" rx="30" ry="4.5" fill="#1E3947" opacity="0.12" />

      {/* Outer glass back wall */}
      <path
        d="M23 20 L107 20 L95 135 C93 142 37 142 35 135 Z"
        fill="url(#crystalGlassTint)"
        stroke="#ADC1CA"
        strokeWidth="1.5"
      />

      {/* Animated pouring stream from upper right into surface */}
      {pouring && (
        <g>
          {/* Smooth natural curved stream tapering toward impact point */}
          <path
            d={`M98 -4 Q74 10 66 ${Math.max(24, waterTopY + 3)}`}
            fill="none"
            stroke="url(#pourStreamGrad)"
            strokeWidth="4.5"
            strokeLinecap="round"
            className="animate-pour-arc"
          />
          <path
            d={`M98 -4 Q74 10 66 ${Math.max(24, waterTopY + 3)}`}
            fill="none"
            stroke="#E6F7FF"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.85"
          />
        </g>
      )}

      {/* Fluid water column clipped inside glass */}
      <g clipPath="url(#realisticGlassClip)">
        {ratio > 0 && (
          <g
            style={{
              transform: `translateY(${waterTopY}px)`,
              transition: 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Back wave layer (slower, lighter) */}
            <g className={pouring ? 'animate-wave-fast-b' : 'animate-wave-b'}>
              <path
                d={`M0 0 Q30 ${-amp} 60 0 T120 0 T180 0 T240 0 T300 0 L300 150 L0 150 Z`}
                fill="url(#waterBackGrad)"
              />
            </g>

            {/* Front wave layer (faster, richer) */}
            <g className={pouring ? 'animate-wave-fast-a' : 'animate-wave-a'}>
              <path
                d={`M0 2 Q30 ${amp + 2} 60 2 T120 2 T180 2 T240 2 T300 2 L300 150 L0 150 Z`}
                fill="url(#waterFrontGrad)"
              />
            </g>

            {/* Rising natural micro-bubbles when glass has water */}
            {ratio > 0.08 && (
              <g fill="#E5F7FF">
                <circle
                  cx="48"
                  cy={Math.min(95, fillHeight * 0.72)}
                  r="1.9"
                  className="animate-bubble"
                  style={{ '--bdur': '3.1s', '--bdelay': '0s' } as React.CSSProperties}
                />
                <circle
                  cx="67"
                  cy={Math.min(100, fillHeight * 0.8)}
                  r="2.4"
                  className="animate-bubble"
                  style={{ '--bdur': '2.4s', '--bdelay': '-0.9s' } as React.CSSProperties}
                />
                <circle
                  cx="80"
                  cy={Math.min(88, fillHeight * 0.65)}
                  r="1.6"
                  className="animate-bubble"
                  style={{ '--bdur': '3.6s', '--bdelay': '-1.7s' } as React.CSSProperties}
                />
              </g>
            )}
          </g>
        )}

        {/* Impact splash droplets + surface ripple on pour */}
        {pouring && (
          <g transform={`translate(66, ${Math.max(24, waterTopY + 1)})`}>
            <ellipse
              cx="0"
              cy="1"
              rx="14"
              ry="3.2"
              fill="none"
              stroke="#E6F8FF"
              strokeWidth="1.5"
              className="animate-ripple"
            />
            <circle
              cx="-4"
              cy="-2"
              r="2.1"
              fill="#BCEBFF"
              className="animate-splash-drop"
              style={{ '--dx': '-12px', '--dy': '-14px' } as React.CSSProperties}
            />
            <circle
              cx="3"
              cy="-2"
              r="1.8"
              fill="#D4F2FF"
              className="animate-splash-drop"
              style={{ '--dx': '10px', '--dy': '-16px', animationDelay: '0.12s' } as React.CSSProperties}
            />
            <circle
              cx="0"
              cy="-3"
              r="1.5"
              fill="#FFFFFF"
              className="animate-splash-drop"
              style={{ '--dx': '2px', '--dy': '-19px', animationDelay: '0.24s' } as React.CSSProperties}
            />
          </g>
        )}
      </g>

      {/* Measurement tick marks */}
      <g stroke="#8098A4" strokeWidth="1.2" strokeLinecap="round" opacity="0.72">
        <line x1="84" y1="42" x2="93" y2="42" />
        <line x1="85" y1="58" x2="91" y2="58" />
        <line x1="82" y1="74" x2="90" y2="74" />
        <line x1="83" y1="90" x2="89" y2="90" />
        <line x1="81" y1="106" x2="88" y2="106" />
        <line x1="80" y1="120" x2="86" y2="120" />
      </g>

      {/* Crystal glass rim & specular refraction strips */}
      <ellipse cx="65" cy="20" rx="42" ry="5.6" fill="none" stroke="#B6C8D1" strokeWidth="1.5" />
      <path d="M31 30 L40 124" stroke="#FFFFFF" strokeOpacity="0.62" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M38 35 L45 118" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
};
