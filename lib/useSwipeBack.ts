'use client';

import { useRef } from 'react';

// Swipe von links nach rechts = eine Ebene zurück (wie der Back-Button).
export default function useSwipeBack(onBack: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    start.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (!start.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.current.x;
    const dy = t.clientY - start.current.y;
    start.current = null;
    // Nur nach rechts (dx > 0), horizontal dominant (kein Scroll-Konflikt),
    // genug Distanz (60px), damit versehentliches Wischen nicht zündet.
    if (dx > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      onBack();
    }
  };

  return { onTouchStart, onTouchEnd };
}
