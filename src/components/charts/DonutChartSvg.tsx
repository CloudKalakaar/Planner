import React from 'react';

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

interface Props {
  slices: DonutSlice[];
  centerTitle: string;
  centerSub: string;
  size?: number;
  thickness?: number;
  darkText?: boolean;
  trackColor?: string;
}

export const DonutChartSvg: React.FC<Props> = ({
  slices,
  centerTitle,
  centerSub,
  size = 166,
  thickness = 22,
  darkText = false,
  trackColor = 'rgba(0,0,0,0.08)',
}) => {
  const total = slices.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const gapPx = slices.filter((s) => s.value > 0).length > 1 ? 3.5 : 0;

  let cumulativePct = 0;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={thickness}
        />
        {total > 0 &&
          slices
            .filter((s) => s.value > 0)
            .map((slice) => {
              const pct = slice.value / total;
              const segLen = Math.max(0, pct * circumference - gapPx);
              const dashArray = `${segLen} ${circumference}`;
              const dashOffset = -(cumulativePct * circumference);
              cumulativePct += pct;

              return (
                <circle
                  key={slice.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={thickness}
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-500 ease-out"
                />
              );
            })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
        <span
          className={`text-xl sm:text-2xl font-semibold tracking-tight tabular-nums ${
            darkText ? 'text-white' : 'text-slate-800'
          }`}
        >
          {centerTitle}
        </span>
        <span className={`text-[11px] mt-0.5 ${darkText ? 'text-white/75' : 'text-slate-500'}`}>
          {centerSub}
        </span>
      </div>
    </div>
  );
};
