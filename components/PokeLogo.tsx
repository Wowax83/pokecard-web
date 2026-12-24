import type { CSSProperties } from 'react';

/**
 * PokéScan-Logo: stilisierter Pokéball im Neon-Glass-Stil.
 * Verwendbar überall (Header, Share-Seite, Icons) – skaliert per size.
 */
export default function PokeLogo({
  size = 36,
  className = '',
  glow = true,
  style,
}: {
  size?: number;
  className?: string;
  glow?: boolean;
  style?: CSSProperties;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${
        glow ? 'drop-shadow-[0_0_8px_rgba(46,230,214,0.55)]' : ''
      } ${className}`}
      style={{ width: size, height: size, ...style }}
      aria-hidden
    >
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
        <defs>
          <radialGradient id="pl-bg" cx="38%" cy="28%" r="85%">
            <stop offset="0%" stopColor="#123a4a" />
            <stop offset="100%" stopColor="#040c17" />
          </radialGradient>
          <linearGradient id="pl-ring" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9ffcf0" />
            <stop offset="45%" stopColor="#2ee6d6" />
            <stop offset="100%" stopColor="#0ea5e9" />
          </linearGradient>
          <linearGradient id="pl-top" x1="32" y1="6" x2="32" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#63f5e3" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.16" />
          </linearGradient>
          <linearGradient id="pl-band" x1="6" y1="32" x2="58" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0ea5e9" />
            <stop offset="50%" stopColor="#2ee6d6" />
            <stop offset="100%" stopColor="#9ffcf0" />
          </linearGradient>
          <radialGradient id="pl-btn" cx="38%" cy="32%" r="75%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#a7fbf0" />
            <stop offset="100%" stopColor="#0d9488" />
          </radialGradient>
          <clipPath id="pl-clip">
            <circle cx="32" cy="32" r="26" />
          </clipPath>
        </defs>

        {/* Außenkugel + Neonring */}
        <circle cx="32" cy="32" r="30" fill="url(#pl-bg)" stroke="url(#pl-ring)" strokeWidth="2.4" />
        <circle cx="32" cy="32" r="27.6" stroke="#ffffff" strokeOpacity="0.10" strokeWidth="0.8" />

        <g clipPath="url(#pl-clip)">
          {/* Obere Hälfte (getönt) */}
          <rect x="0" y="0" width="64" height="30" fill="url(#pl-top)" />
          {/* Untere Hälfte (dunkel) */}
          <rect x="0" y="30" width="64" height="34" fill="#06111f" fillOpacity="0.72" />
          {/* Trennband */}
          <rect x="0" y="28.4" width="64" height="7.2" fill="url(#pl-band)" />
          <rect x="0" y="28.4" width="64" height="1.6" fill="#ffffff" opacity="0.28" />
          {/* Glanzbogen oben links */}
          <path
            d="M9.5 24C13 13.5 22.5 8 33 9.5c-9.5 1.5-17 7-21.5 17z"
            fill="#ffffff"
            opacity="0.16"
          />
          {/* Weicher Schatten unten */}
          <ellipse cx="32" cy="55" rx="22" ry="7" fill="#000000" opacity="0.35" />
        </g>

        {/* Mittelknopf */}
        <circle cx="32" cy="32" r="8.4" fill="#050f1c" stroke="url(#pl-ring)" strokeWidth="2.4" />
        <circle cx="32" cy="32" r="4.4" fill="url(#pl-btn)" />
        <circle cx="30.4" cy="30.4" r="1.25" fill="#ffffff" opacity="0.9" />

        {/* Neon-Highlight am Ring */}
        <path
          d="M12.6 14.8A25 25 0 0 1 44.5 9.6"
          stroke="#ffffff"
          strokeOpacity="0.4"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Funke */}
        <path
          d="M50.5 7.5l1.05 2.75L54.3 11.3l-2.75 1.05L50.5 15.1l-1.05-2.75L46.7 11.3l2.75-1.05z"
          fill="#c9fdf7"
          opacity="0.92"
        />
      </svg>
    </span>
  );
}
