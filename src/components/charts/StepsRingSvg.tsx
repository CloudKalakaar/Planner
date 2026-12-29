import React from 'react';
import { ThemeTokens } from '../../themes/themeConfig';

interface Props {
  steps: number;
  goal: number;
  tokens: ThemeTokens;
  subLabel?: string;
  size?: number;
}

export const StepsRingSvg: React.FC<Props> = ({
  steps,
  goal,
  tokens,
  subLabel,
  size = 152,
}) => {
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(1, Math.max(0, goal > 0 ? steps / goal : 0));
  const dashOffset = circumference * (1 - pct);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={tokens.ringTrack}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={tokens.ringAccent}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
        <span className="text-2xl sm:text-3xl font-semibold tracking-tight leading-none text-white tabular-nums">
          {steps.toLocaleString()}
        </span>
        <span className="mt-1.5 text-[11px] text-white/75 leading-tight">
          {subLabel ?? `of ${goal.toLocaleString()} steps`}
        </span>
      </div>
    </div>
  );
};
