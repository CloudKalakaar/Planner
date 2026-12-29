import React from 'react';
import { ThemeTokens } from '../../themes/themeConfig';

interface Props {
  title: string;
  tokens: ThemeTokens;
  rightSlot?: React.ReactNode;
}

export const PageHeading: React.FC<Props> = ({ title, tokens, rightSlot }) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
      <div>
        <h1
          className="font-display text-3xl sm:text-4xl font-medium tracking-tight leading-none transition-colors duration-300"
          style={{ color: tokens.headingColor }}
        >
          {title}
        </h1>
        {/* Painted watercolor brush-stroke underline matching the video */}
        <svg viewBox="0 0 140 10" className="w-28 h-2.5 mt-1" aria-hidden="true">
          <path
            d="M3 6 Q48 2 118 5.5 Q132 6 137 4.5"
            fill="none"
            stroke={tokens.underlineColor}
            strokeWidth="2.6"
            strokeLinecap="round"
            opacity="0.82"
          />
          <path
            d="M12 8 Q62 5.5 96 7.5"
            fill="none"
            stroke={tokens.underlineColor}
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.4"
          />
        </svg>
      </div>
      {rightSlot && <div className="flex flex-wrap items-center gap-2">{rightSlot}</div>}
    </div>
  );
};
