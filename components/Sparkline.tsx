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
  if (!points || points.length < 2) return null;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const n = points.length;
  const W = 100;
  const H = 100;
  const pad = 8;

  const pts = points.map((v, i) => [
    pad + ((W - 2 * pad) * i) / (n - 1),
    H - pad - ((v - min) / range) * (H - 2 * pad),
  ]);

  const up = points[n - 1] >= points[0];
  const col = up ? '#34C48C' : '#E5484D';
  const line = pts.map((p) => `${p[0]},${p[1]}`).join(' ');
  const fill = `${line} ${W - pad},${H - pad} ${pad},${H - pad}`;
  const last = pts[n - 1];
  const gid = up ? 'sparkFill' : 'sparkFillLoss';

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
          <stop offset="0" stopColor={col} stopOpacity="0.5" />
          <stop offset="1" stopColor={col} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={fill} fill={`url(#${gid})`} />
      <polyline
        points={line}
        fill="none"
        stroke={col}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last[0]} cy={last[1]} r="4" fill={col} />
    </svg>
  );
}
