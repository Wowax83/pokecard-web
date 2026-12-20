'use client';

interface SparklineProps {
  points: number[];
  width?: number | string;
  height?: number;
  className?: string;
  animate?: boolean;
  dot?: boolean;
}

export default function Sparkline({
  points,
  width = '100%',
  height = 84,
  className,
  animate = true,
  dot = false,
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

  // Catmull-Rom -> kubische Bezier für eine geschwungene Kurve
  const controls: number[][] = []; // [c1x,c1y,c2x,c2y] pro Segment
  let pathD = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    controls.push([c1x, c1y, c2x, c2y]);
    pathD += ` C${c1x},${c1y} ${c2x},${c2y} ${p2[0]},${p2[1]}`;
  }

  // Kurvenlänge approximieren (Bezier abtasten) für die Draw-Animation
  let len = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const [c1x, c1y, c2x, c2y] = controls[i];
    let px = p1[0];
    let py = p1[1];
    for (let s = 1; s <= 16; s++) {
      const t = s / 16;
      const mt = 1 - t;
      const x = mt * mt * mt * p1[0] + 3 * mt * mt * t * c1x + 3 * mt * t * t * c2x + t * t * t * p2[0];
      const y = mt * mt * mt * p1[1] + 3 * mt * mt * t * c1y + 3 * mt * t * t * c2y + t * t * t * p2[1];
      len += Math.hypot(x - px, y - py);
      px = x;
      py = y;
    }
  }

  const up = vals[n - 1] >= vals[0];
  const col = up ? 'var(--gain)' : 'var(--loss)';
  const fillD = `${pathD} L${pts[n - 1][0]},${H} L${pts[0][0]},${H} Z`;
  const gid = `spark-${up ? 'up' : 'down'}`;

  const lineStyle = animate
    ? { strokeDasharray: len, strokeDashoffset: len }
    : undefined;
  const lineClass = animate ? 'sparkline-line' : undefined;
  const fillClass = animate ? 'sparkline-fill' : undefined;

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
      {/* Gradient-Füllfläche (fadet nach der Linie ein) */}
      <path d={fillD} fill={`url(#${gid})`} className={fillClass} />
      {/* Glow (weiche Ausstrahlung) */}
      <path
        d={pathD}
        fill="none"
        stroke={col}
        strokeOpacity="0.22"
        strokeWidth="6"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={lineClass}
        style={lineStyle}
      />
      {/* Haupt-Linie */}
      <path
        d={pathD}
        fill="none"
        stroke={col}
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={lineClass}
        style={lineStyle}
      />
      {/* Endpunkt */}
      {dot && (
        <circle
          cx={pts[n - 1][0]}
          cy={pts[n - 1][1]}
          r={2.5}
          fill={col}
          className={fillClass}
        />
      )}
    </svg>
  );
}
