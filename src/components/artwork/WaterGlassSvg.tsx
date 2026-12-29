import React from 'react';

interface Props {
  cups: number;
  goal: number;
  pouring?: boolean;
  compact?: boolean;
}

export const WaterGlassSvg: React.FC<Props> = ({ cups, goal, pouring = false, compact = false }) => {
  const ratio = Math.min(1, Math.max(0, goal > 0 ? cups / goal : 0));
  // Glass interior: y goes from 24 (top rim) to 132 (bottom)
  const bottomY = 130;
  const topY = 30;
  const fillHeight = ratio * (bottomY - topY);
  const waterTopY = bottomY - fillHeight;

  return (
    <svg
      viewBox="0 0 120 150"
      className={compact ? 'w-24 h-28 mx-auto' : 'w-28 h-36 sm:w-32 sm:h-40 mx-auto'}
      aria-label={`Water intake ${cups} of ${goal} cups`}
    >
      <defs>
        <clipPath id="glassClip">
          <path d="M22 22 L98 22 L87 132 C86 138 34 138 33 132 Z" />
        </clipPath>
        <linearGradient id="waterFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8FD0EE" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#4FA9D4" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id="glassTint" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
          <stop offset="30%" stopColor="#EFF6F9" stopOpacity="0.32" />
          <stop offset="85%" stopColor="#DCE8EE" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.65" />
        </linearGradient>
      </defs>

      {/* Glass body backdrop */}
      <path
        d="M20 20 L100 20 L88 134 C86 141 34 141 32 134 Z"
        fill="url(#glassTint)"
        stroke="#B8C8CF"
        strokeWidth="1.6"
      />

      {/* Water inside glass */}
      <g clipPath="url(#glassClip)">
        <rect
          x="16"
          y={waterTopY}
          width="88"
          height={fillHeight + 16}
          fill="url(#waterFill)"
          className="transition-all duration-500 ease-out"
        />
        {ratio > 0 && (
          <ellipse
            cx="60"
            cy={waterTopY}
            rx="34"
            ry="4.5"
            fill="#B7E4F7"
            opacity="0.9"
            className="transition-all duration-500 ease-out"
          />
        )}
      </g>

      {/* Pouring stream when recently incremented */}
      {pouring && (
        <path
          d="M62 2 Q60 45 60 112"
          fill="none"
          stroke="#72C4EA"
          strokeWidth="3.5"
          strokeLinecap="round"
          className="animate-pour"
        />
      )}

      {/* Measurement tick marks */}
      <g stroke="#8EA4AE" strokeWidth="1.2" strokeLinecap="round" opacity="0.72">
        <line x1="78" y1="42" x2="86" y2="42" />
        <line x1="79" y1="58" x2="85" y2="58" />
        <line x1="76" y1="74" x2="84" y2="74" />
        <line x1="77" y1="90" x2="83" y2="90" />
        <line x1="75" y1="106" x2="82" y2="106" />
        <line x1="75" y1="120" x2="80" y2="120" />
      </g>

      {/* Glass rim ellipse & highlight */}
      <ellipse cx="60" cy="20" rx="40" ry="5.5" fill="none" stroke="#B6C6CD" strokeWidth="1.5" />
      <path d="M29 30 L37 124" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
};
