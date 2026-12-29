import React from 'react';
import { THEMES } from '../../themes/themeConfig';
import { ThemeId } from '../../types/planner';
import { MONTH_SHORT_NAMES, getDayOfYear } from '../../utils/dateUtils';

interface Props {
  theme: ThemeId;
  now: Date;
  onSelectMonth?: (monthIndex: number) => void;
  children?: React.ReactNode;
}

export const HeroSceneArt: React.FC<Props> = ({ theme, now, onSelectMonth, children }) => {
  const tokens = THEMES[theme];
  const { day, totalDays } = getDayOfYear(now);
  const progressPct = Math.min(100, Math.max(0, (day / totalDays) * 100));

  const skyGradient =
    theme === 'winter'
      ? 'linear-gradient(125deg, rgba(244,238,214,0.92) 0%, rgba(242,226,188,0.88) 58%, rgba(226,216,196,0.9) 100%)'
      : theme === 'spring'
      ? 'linear-gradient(125deg, rgba(248,236,216,0.92) 0%, rgba(245,222,208,0.88) 58%, rgba(235,213,218,0.9) 100%)'
      : theme === 'summer'
      ? 'linear-gradient(125deg, rgba(242,243,207,0.92) 0%, rgba(228,238,212,0.88) 58%, rgba(202,228,214,0.9) 100%)'
      : 'linear-gradient(125deg, rgba(246,232,199,0.92) 0%, rgba(244,218,175,0.88) 58%, rgba(234,196,158,0.9) 100%)';

  const foliageColor =
    theme === 'winter'
      ? '#C93434'
      : theme === 'spring'
      ? '#F2A3BB'
      : theme === 'summer'
      ? '#4E8260'
      : '#D74A2B';

  return (
    <div
      className="relative overflow-hidden rounded-[22px] shadow-[0_14px_38px_-14px_rgba(20,30,36,0.25)] border border-white/60 transition-all duration-500"
      style={{ background: skyGradient }}
    >
      {/* Background scenic SVG on the right side */}
      <svg
        viewBox="0 0 920 260"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <defs>
          <radialGradient id="heroSun" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={theme === 'summer' ? '#F3B44B' : '#CE382F'} stopOpacity="0.92" />
            <stop offset="55%" stopColor={theme === 'summer' ? '#F6CA70' : '#E36752'} stopOpacity="0.32" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Sun */}
        <circle cx="660" cy="78" r="68" fill="url(#heroSun)" />
        <circle
          cx="660"
          cy="78"
          r="27"
          fill={theme === 'summer' ? '#E4A843' : '#C7332C'}
          opacity="0.9"
        />

        {/* Three soaring cranes */}
        <g stroke="#2F3B3E" strokeWidth="1.8" fill="none" strokeLinecap="round">
          <path d="M470 116 Q482 104 494 114 Q504 106 514 116" />
          <path d="M518 142 Q528 133 538 140 Q546 134 554 142" />
          <path d="M578 96 Q590 85 602 95 Q612 87 624 97" />
        </g>

        {/* Distant mountain peaks + pagoda */}
        <path
          d="M390 212 Q495 162 595 190 T770 140 T920 175 L920 260 L390 260 Z"
          fill={theme === 'autumn' ? '#8C6B61' : theme === 'spring' ? '#8D7D87' : '#6A7B80'}
          opacity="0.35"
        />
        <path
          d="M570 215 Q685 155 775 110 L860 155 L920 190 L920 260 L570 260 Z"
          fill={theme === 'autumn' ? '#6D524A' : theme === 'spring' ? '#6C5964' : '#4C5E64'}
          opacity="0.48"
        />
        {/* Pagoda silhouette */}
        <g transform="translate(765, 86)" fill="#293539" opacity="0.82">
          <rect x="8" y="34" width="14" height="22" />
          <path d="M2 35 L15 26 L28 35 Z" />
          <path d="M4 25 L15 17 L26 25 Z" />
          <path d="M7 16 L15 9 L23 16 Z" />
          <line x1="15" y1="2" x2="15" y2="10" stroke="#293539" strokeWidth="1.6" />
        </g>

        {/* Top right corner seasonal branch */}
        <path d="M925 8 C860 22 805 45 752 72" stroke="#4D342F" strokeWidth="3.2" fill="none" />
        {[
          [812, 34, 9],
          [842, 46, 11],
          [868, 22, 12],
          [892, 42, 13],
          [785, 58, 8],
          [895, 76, 10],
          [745, 75, 7],
        ].map(([cx, cy, r], idx) => (
          <circle key={idx} cx={cx} cy={cy} r={r} fill={foliageColor} opacity="0.82" />
        ))}
      </svg>

      {/* Greeting + Clock content */}
      <div className="relative z-10 pt-5 sm:pt-7 px-5 sm:px-8 pb-2">
        {children}
      </div>

      {/* Bottom curved hill transition */}
      <div className="relative z-10 mt-2">
        <svg viewBox="0 0 920 26" preserveAspectRatio="none" className="block w-full h-5 sm:h-6">
          <path
            d="M0 14 Q230 2 460 12 T920 8 L920 26 L0 26 Z"
            fill={tokens.heroStripBg}
          />
        </svg>
        <div
          className="px-4 sm:px-7 pt-1 pb-3.5 text-white transition-colors duration-500"
          style={{ background: tokens.heroStripBg }}
        >
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-white/85 mb-1.5">
            <span className="font-medium tracking-wide">
              Day {day} of {totalDays}
            </span>
            <span className="text-white/60">
              {Math.round(progressPct)}% of {now.getFullYear()}
            </span>
          </div>

          {/* 12-Month Interactive Progress Bar */}
          <div className="relative">
            <div className="h-2.5 w-full rounded-sm bg-white/18 overflow-hidden flex">
              {MONTH_SHORT_NAMES.map((m, idx) => {
                const monthStartPct = (idx / 12) * 100;
                const monthEndPct = ((idx + 1) / 12) * 100;
                const fillWithinMonth =
                  progressPct >= monthEndPct
                    ? 100
                    : progressPct <= monthStartPct
                    ? 0
                    : ((progressPct - monthStartPct) / (monthEndPct - monthStartPct)) * 100;

                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onSelectMonth?.(idx)}
                    title={`Jump to ${m}`}
                    className="relative flex-1 h-full border-r border-black/25 last:border-r-0 hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    <span
                      className="block h-full transition-all duration-500"
                      style={{
                        width: `${fillWithinMonth}%`,
                        backgroundColor: tokens.accentGold,
                      }}
                    />
                  </button>
                );
              })}
            </div>
            {/* Needle marker */}
            <div
              className="absolute -top-1 bottom-0 w-0.5 bg-amber-200 shadow-[0_0_8px_rgba(253,230,138,0.9)] pointer-events-none transition-all duration-500"
              style={{ left: `${progressPct}%` }}
            />
          </div>

          <div className="mt-1.5 grid grid-cols-12 text-[9px] sm:text-[11px] text-white/75 select-none">
            {MONTH_SHORT_NAMES.map((m, idx) => (
              <button
                key={m}
                type="button"
                onClick={() => onSelectMonth?.(idx)}
                className={`text-center sm:text-left hover:text-white transition-colors cursor-pointer ${
                  idx === now.getMonth() ? 'text-white font-semibold' : ''
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
