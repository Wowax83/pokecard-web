'use client';

export default function BackButton({
  onClick,
  label,
}: {
  onClick: () => void;
  label?: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label || 'Zurück'}
      className="mb-3 flex items-center gap-1.5 text-2xl font-bold leading-none text-[#34C4A4]"
    >
      <span aria-hidden>←</span>
      {label ? <span className="text-base font-semibold">{label}</span> : null}
    </button>
  );
}
