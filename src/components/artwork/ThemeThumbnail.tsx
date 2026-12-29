import React from 'react';
import { ThemeId } from '../../types/planner';

interface Props {
  theme: ThemeId;
  active: boolean;
  onClick: () => void;
  title: string;
}

export const ThemeThumbnail: React.FC<Props> = ({ theme, active, onClick, title }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={`Switch theme to ${title}`}
      aria-pressed={active}
      className={`relative w-10 h-10 rounded-xl overflow-hidden transition-all duration-200 cursor-pointer shrink-0 ${
        active
          ? 'ring-2 ring-amber-200 scale-105 shadow-md'
          : 'ring-1 ring-white/25 opacity-85 hover:opacity-100 hover:scale-105'
      }`}
    >
      <svg viewBox="0 0 48 48" className="w-full h-full">
        {theme === 'winter' && (
          <>
            <rect width="48" height="48" fill="#E9EFEF" />
            <circle cx="34" cy="14" r="6.5" fill="#CF3B33" />
            <path d="M0 34 Q14 20 26 28 T48 25 L48 48 L0 48 Z" fill="#4B6672" />
            <path d="M0 40 Q18 28 34 38 L48 36 L48 48 L0 48 Z" fill="#2A3E47" />
          </>
        )}
        {theme === 'spring' && (
          <>
            <rect width="48" height="48" fill="#F8E7EC" />
            <circle cx="24" cy="24" r="14" fill="#F4AFC4" opacity="0.85" />
            <circle cx="17" cy="20" r="8" fill="#F8C8D7" />
            <circle cx="30" cy="26" r="8" fill="#EE99B3" />
            <circle cx="24" cy="24" r="3" fill="#B5446B" />
          </>
        )}
        {theme === 'summer' && (
          <>
            <rect width="48" height="48" fill="#CBE4D7" />
            <circle cx="21" cy="24" r="14" fill="none" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.5" />
            <circle cx="21" cy="24" r="8" fill="none" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1.2" />
            <path d="M26 24 C30 19 37 20 40 25 C36 28 30 29 26 24 Z" fill="#D54338" />
            <circle cx="35" cy="34" r="5" fill="#5D9274" />
          </>
        )}
        {theme === 'autumn' && (
          <>
            <rect width="48" height="48" fill="#F7E6C8" />
            <path
              d="M24 9 L28 19 L38 16 L31 24 L37 33 L27 30 L24 39 L21 30 L11 33 L17 24 L10 16 L20 19 Z"
              fill="#D4462A"
            />
          </>
        )}
      </svg>
    </button>
  );
};
