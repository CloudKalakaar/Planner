import React from 'react';
import { THEMES } from '../../themes/themeConfig';
import { ThemeId } from '../../types/planner';

interface Props {
  theme: ThemeId;
  active: boolean;
  onClick: () => void;
}

export const JournalBadgeArt: React.FC<Props> = ({ theme, active, onClick }) => {
  const tokens = THEMES[theme];
  return (
    <button
      type="button"
      onClick={onClick}
      title="Open Journal"
      aria-label="Open Journal"
      className={`group relative w-14 h-14 rounded-full p-1 transition-all duration-300 cursor-pointer shadow-[0_12px_28px_-6px_rgba(16,24,28,0.45)] hover:scale-105 active:scale-95 ${
        active ? 'ring-2 ring-amber-200 scale-105' : 'ring-2 ring-white/75'
      }`}
      style={{ background: tokens.darkCardGradient }}
    >
      <div className="w-full h-full rounded-full overflow-hidden bg-[#F7F1E2] flex items-center justify-center relative">
        <svg viewBox="0 0 64 64" className="w-full h-full">
          {/* Open illustrated notebook */}
          <path d="M12 22 C18 19 26 20 32 24 L32 47 C26 44 18 43 12 46 Z" fill="#FFFDF8" stroke="#6B5A4E" strokeWidth="1.4" />
          <path d="M52 22 C46 19 38 20 32 24 L32 47 C38 44 46 43 52 46 Z" fill="#F9F3E6" stroke="#6B5A4E" strokeWidth="1.4" />
          {/* Lines & seasonal stamp */}
          <circle cx="22" cy="31" r="4.5" fill={tokens.particleColor} opacity="0.82" />
          <line x1="36" y1="28" x2="48" y2="27" stroke="#9B8E82" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="36" y1="33" x2="47" y2="32" stroke="#9B8E82" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="36" y1="38" x2="45" y2="37" stroke="#9B8E82" strokeWidth="1.4" strokeLinecap="round" />
          {/* Brush pen */}
          <path d="M40 16 L51 8 L54 11 L43 19 Z" fill="#3C4A4E" />
          <path d="M37 21 L40 16 L43 19 Z" fill="#C9453B" />
        </svg>
      </div>
      <span className="pointer-events-none absolute -top-8 right-0 px-2 py-0.5 rounded-md bg-slate-900/85 text-white text-[11px] opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
        Journal
      </span>
    </button>
  );
};
