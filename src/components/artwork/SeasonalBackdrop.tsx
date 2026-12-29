import React from 'react';
import { THEMES } from '../../themes/themeConfig';
import { ThemeId } from '../../types/planner';

interface Props {
  theme: ThemeId;
  ambientMotion: boolean;
}

const PARTICLES = [
  { left: '16%', dur: '16s', delay: '-2s', size: 11 },
  { left: '34%', dur: '21s', delay: '-8s', size: 9 },
  { left: '52%', dur: '18s', delay: '-5s', size: 12 },
  { left: '68%', dur: '23s', delay: '-12s', size: 10 },
  { left: '84%', dur: '17s', delay: '-3s', size: 11 },
  { left: '92%', dur: '20s', delay: '-14s', size: 8 },
];

export const SeasonalBackdrop: React.FC<Props> = ({ theme, ambientMotion }) => {
  const tokens = THEMES[theme];

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none transition-all duration-700"
      style={{ background: tokens.pageBgGradient }}
    >
      {/* Soft misty watercolor radial washes */}
      <div
        className="absolute -top-24 left-1/3 w-[68vw] h-[55vh] rounded-full blur-3xl opacity-70 transition-colors duration-700"
        style={{
          background:
            theme === 'winter'
              ? 'radial-gradient(circle, rgba(252,248,236,0.9), transparent 70%)'
              : theme === 'spring'
              ? 'radial-gradient(circle, rgba(255,233,240,0.9), transparent 70%)'
              : theme === 'summer'
              ? 'radial-gradient(circle, rgba(246,247,204,0.85), transparent 70%)'
              : 'radial-gradient(circle, rgba(250,219,165,0.88), transparent 70%)',
        }}
      />

      {/* Full-screen serene landscape SVG */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full opacity-95 transition-opacity duration-700"
      >
        <defs>
          <radialGradient id="sunGlowBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={theme === 'summer' ? '#FFF8D6' : '#CF4339'} stopOpacity="0.88" />
            <stop offset="55%" stopColor={theme === 'summer' ? '#F7EEB8' : '#E06855'} stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="mistLayer" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.18" />
          </linearGradient>
        </defs>

        {/* Sun / Light disc */}
        {theme !== 'summer' && (
          <g opacity={theme === 'spring' ? 0.55 : 0.72}>
            <circle cx="1015" cy="180" r="105" fill="url(#sunGlowBg)" />
            <circle cx="1015" cy="180" r="36" fill="#CA3E34" opacity="0.82" />
          </g>
        )}

        {/* Distant mountain silhouettes */}
        {theme !== 'summer' ? (
          <>
            <path
              d="M0 640 Q180 510 390 595 T840 540 T1240 480 L1440 530 L1440 900 L0 900 Z"
              fill={
                theme === 'winter'
                  ? '#8FA4AB'
                  : theme === 'spring'
                  ? '#B9A9B5'
                  : '#9A857C'
              }
              opacity="0.32"
            />
            <path
              d="M-60 720 Q210 580 480 690 T960 630 T1480 675 L1480 900 L-60 900 Z"
              fill={
                theme === 'winter'
                  ? '#5B747E'
                  : theme === 'spring'
                  ? '#8D6F80'
                  : '#6F4C42'
              }
              opacity="0.36"
            />
            {/* Water reflection band */}
            <rect x="0" y="690" width="1440" height="210" fill="url(#mistLayer)" />
          </>
        ) : (
          /* Summer Koi Pond Water & Distant Mist Hills */
          <>
            <path
              d="M0 320 Q230 245 480 295 T960 265 T1440 240 L1440 420 L0 420 Z"
              fill="#B3CBB8"
              opacity="0.45"
            />
            <path
              d="M0 375 Q300 320 620 365 T1220 325 L1440 345 L1440 900 L0 900 Z"
              fill="#9CC4B5"
              opacity="0.52"
            />
            {/* Pond shimmer horizontal strokes */}
            <g stroke="#FFFFFF" strokeOpacity="0.42" strokeWidth="2.5" strokeLinecap="round">
              <line x1="360" y1="530" x2="430" y2="530" />
              <line x1="650" y1="740" x2="760" y2="740" />
              <line x1="480" y1="810" x2="540" y2="810" />
              <line x1="900" y1="620" x2="970" y2="620" />
            </g>
            {/* Concentric ripples */}
            <g fill="none" stroke="#FFFFFF" strokeOpacity="0.48" strokeWidth="1.5">
              <ellipse cx="640" cy="655" rx="34" ry="11" className={ambientMotion ? 'animate-ripple' : ''} />
              <ellipse cx="640" cy="655" rx="64" ry="20" opacity="0.55" />
              <ellipse cx="640" cy="655" rx="96" ry="30" opacity="0.28" />
            </g>
            {/* Animated swimming koi fish */}
            <g className={ambientMotion ? 'animate-koi' : ''}>
              <g transform="translate(730, 515) rotate(-14)">
                <path d="M-38 0 C-18 -14 14 -12 36 0 C14 12 -18 14 -38 0 Z" fill="#F8F9F7" />
                <path d="M-38 0 L-54 -11 L-48 0 L-54 11 Z" fill="#F0F3F1" opacity="0.88" />
                <circle cx="-6" cy="-2" r="7" fill="#D54338" />
                <circle cx="11" cy="2" r="5.5" fill="#D54338" />
                <circle cx="24" cy="-1" r="4" fill="#2A3032" />
              </g>
              <g transform="translate(1060, 665) rotate(12)">
                <path d="M-34 0 C-15 -11 15 -10 34 0 C15 10 -15 11 -34 0 Z" fill="#F7F8F6" />
                <path d="M-34 0 L-49 -10 L-44 0 L-49 10 Z" fill="#E8ECE9" opacity="0.88" />
                <circle cx="6" cy="0" r="6" fill="#2E3638" />
                <circle cx="20" cy="-2" r="5" fill="#D84638" />
              </g>
              <g transform="translate(1155, 620) rotate(-25)">
                <path d="M-28 0 C-12 -9 12 -9 28 0 C12 9 -12 9 -28 0 Z" fill="#E89A3C" />
                <path d="M-28 0 L-40 -8 L-35 0 L-40 8 Z" fill="#EEB15E" opacity="0.88" />
              </g>
            </g>
            {/* Lily pads & lotus blooms bottom right */}
            <g transform="translate(1160, 740)">
              <ellipse cx="0" cy="40" rx="74" ry="26" fill="#6E9A7F" opacity="0.82" />
              <ellipse cx="110" cy="65" rx="88" ry="30" fill="#5D8A70" opacity="0.85" />
              <ellipse cx="-85" cy="95" rx="68" ry="22" fill="#77A387" opacity="0.78" />
              <ellipse cx="170" cy="18" rx="62" ry="22" fill="#7CA88B" opacity="0.78" />
              {/* Pink lotus flowers */}
              <g transform="translate(115, -18)">
                <path d="M0 -34 C14 -16 14 4 0 12 C-14 4 -14 -16 0 -34 Z" fill="#F29EB5" />
                <path d="M-20 -24 C-4 -14 0 6 -8 14 C-24 10 -28 -8 -20 -24 Z" fill="#F6B8C9" />
                <path d="M20 -24 C28 -8 24 10 8 14 C0 6 4 -14 20 -24 Z" fill="#EB87A3" />
                <circle cx="0" cy="-2" r="5" fill="#F4D56D" />
              </g>
              <g transform="translate(195, -45) scale(0.76)">
                <path d="M0 -34 C14 -16 14 4 0 12 C-14 4 -14 -16 0 -34 Z" fill="#F4A8BD" />
                <path d="M-20 -24 C-4 -14 0 6 -8 14 C-24 10 -28 -8 -20 -24 Z" fill="#F9C5D3" />
                <path d="M20 -24 C28 -8 24 10 8 14 C0 6 4 -14 20 -24 Z" fill="#EC8BA7" />
              </g>
            </g>
          </>
        )}

        {/* Top-Right Seasonal Foliage Branch */}
        {theme === 'winter' && (
          <g transform="translate(1030, -10)">
            <path d="M410 40 C320 65 245 105 160 155" stroke="#4D3735" strokeWidth="5" fill="none" strokeLinecap="round" />
            <path d="M285 88 C265 40 230 22 195 10" stroke="#4D3735" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M350 62 C335 120 350 170 385 210" stroke="#4D3735" strokeWidth="3" fill="none" strokeLinecap="round" />
            {[
              [220, 40, 14, '#CC3333'],
              [255, 65, 16, '#D94545'],
              [190, 130, 13, '#C93030'],
              [315, 72, 18, '#D74141'],
              [355, 110, 15, '#CC3333'],
              [385, 45, 17, '#DF5353'],
              [285, 115, 12, '#C83737'],
              [365, 175, 14, '#D94848'],
            ].map(([cx, cy, r, col], idx) => (
              <g key={idx} transform={`translate(${cx}, ${cy})`}>
                <circle cx="0" cy="0" r={Number(r)} fill={String(col)} opacity="0.88" />
                <circle cx="3" cy="-2" r={Number(r) * 0.45} fill="#F8A8A8" opacity="0.45" />
                <circle cx="0" cy="0" r="2.2" fill="#F9E0A2" />
              </g>
            ))}
          </g>
        )}

        {theme === 'spring' && (
          <g transform="translate(1010, -10)">
            <path d="M430 35 C340 55 250 100 155 150" stroke="#5D3E45" strokeWidth="5.5" fill="none" strokeLinecap="round" />
            <path d="M290 85 C255 38 220 20 185 8" stroke="#5D3E45" strokeWidth="3" fill="none" strokeLinecap="round" />
            {[
              [210, 36, 17, '#F5AFC4'],
              [248, 62, 19, '#F7C2D2'],
              [290, 74, 21, '#F19BB6'],
              [340, 58, 22, '#F8CDD9'],
              [385, 48, 20, '#F3A7BE'],
              [350, 108, 18, '#F6BFD0'],
              [185, 132, 15, '#F4A9BF'],
              [405, 115, 17, '#F8CED9'],
            ].map(([cx, cy, r, col], idx) => (
              <g key={idx} transform={`translate(${cx}, ${cy})`}>
                <circle cx="0" cy="0" r={Number(r)} fill={String(col)} opacity="0.9" />
                <circle cx="0" cy="0" r={Number(r) * 0.35} fill="#FCECF1" opacity="0.7" />
                <circle cx="0" cy="0" r="2.2" fill="#D45B7F" />
              </g>
            ))}
          </g>
        )}

        {theme === 'summer' && (
          <g transform="translate(1030, -20)" fill="#4D7858" opacity="0.78">
            <path d="M390 10 C340 65 305 130 285 205" stroke="#456A4E" strokeWidth="3" fill="none" />
            <path d="M340 15 C280 55 230 115 200 175" stroke="#456A4E" strokeWidth="2.5" fill="none" />
            {[
              [310, 75, -28],
              [290, 105, -20],
              [325, 115, 25],
              [275, 145, -18],
              [245, 92, -35],
              [220, 125, -25],
              [255, 125, 22],
              [355, 55, 28],
            ].map(([x, y, rot], idx) => (
              <ellipse key={idx} cx={x} cy={y} rx="22" ry="5.5" transform={`rotate(${rot} ${x} ${y})`} />
            ))}
          </g>
        )}

        {theme === 'autumn' && (
          <g transform="translate(1020, -10)">
            <path d="M420 40 C330 62 245 102 165 148" stroke="#53322A" strokeWidth="5" fill="none" strokeLinecap="round" />
            {[
              [220, 46, '#D6482B', 1],
              [275, 68, '#E0682E', 1.15],
              [325, 52, '#C83725', 1.2],
              [375, 42, '#DE542B', 1.1],
              [350, 106, '#E48135', 1],
              [295, 114, '#CE3D27', 0.95],
              [195, 122, '#DE6030', 0.9],
            ].map(([x, y, fill, s], idx) => (
              <path
                key={idx}
                d="M0 -18 L5 -6 L17 -10 L9 0 L15 11 L4 7 L0 16 L-4 7 L-15 11 L-9 0 L-17 -10 L-5 -6 Z"
                fill={String(fill)}
                opacity="0.88"
                transform={`translate(${x}, ${y}) scale(${s}) rotate(${idx * 23})`}
              />
            ))}
          </g>
        )}
      </svg>

      {/* Ambient drifting particles (snow, sakura petals, maple leaves) */}
      {ambientMotion && theme !== 'summer' && (
        <div className="absolute inset-0 overflow-hidden">
          {PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="animate-drift absolute top-0 rounded-full"
              style={
                {
                  left: p.left,
                  width: theme === 'winter' && idx % 2 === 0 ? p.size * 0.65 : p.size,
                  height: theme === 'winter' && idx % 2 === 0 ? p.size * 0.65 : p.size * 0.72,
                  backgroundColor: idx % 2 === 0 ? tokens.particleColor : tokens.particleSecondary,
                  opacity: 0.7,
                  borderRadius: theme === 'autumn' ? '2px 10px 2px 10px' : '9999px 0 9999px 9999px',
                  '--dur': p.dur,
                  '--delay': p.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};
