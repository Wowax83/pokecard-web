'use client';

interface SparklineProps {
  points: number[];
  width?: number | string;
  height?: number;
  className?: string;
}

export default function Sparkline({
  points,
  width = '100%',
  height = 84,
  className,
}: SparklineProps) {
  const vals = (points || []).filter((v) => v > 0);
  if (vals.length < 2) return null;

  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const range = max - min;
  const n = vals.length;
  const W = 100;
  const H = 100;
  const pad = 8;

  // Automatische Höhen-Skalierung: Linie füllt die Höhe, flache Linien werden zentriert
  const getY = (v: number) => {
    if (range <= 0) return H / 2;
    const t = (v - min) / range;
    return H - pad - t * (H - 2 * pad);
  };

  const pts = vals.map((v, i) => [
    pad + ((W - 2 * pad) * i) / (n - 1),
    getY(v),
  ]);

  const up = vals[n - 1] >= vals[0];
  const col = up ? '#34C48C' : '#E5484D';
  const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ');
  const fillD = `${pathD} L${pts[n - 1][0]},${H} L${pts[0][0]},${H} Z`;
  const gid = `spark-${up ? 'up' : 'down'}`;

  return (
    <svg
      className={className}
      width={width}
      height={height}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={col} stopOpacity="0.35" />
          <stop offset="1" stopColor={col} stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Gradient-Füllfläche */}
      <path d={fillD} fill={`url(#${gid})`} />
      {/* Glow (weiche Ausstrahlung) */}
      <path
        d={pathD}
        fill="none"
        stroke={col}
        strokeOpacity="0.22"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Haupt-Linie */}
      <path
        d={pathD}
        fill="none"
        stroke={col}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
