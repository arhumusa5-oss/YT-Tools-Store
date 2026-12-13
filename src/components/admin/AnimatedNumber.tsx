'use client';

import React, { useEffect, useRef, useState } from 'react';
import { playCountTick, playCountFinish } from '@/lib/adminSound';

interface AnimatedNumberProps {
  value: number;
  durationMs?: number;
  prefix?: string;
  suffix?: string;
  formatLocale?: boolean;
}

export function AnimatedNumber({
  value,
  durationMs = 700,
  prefix = '',
  suffix = '',
  formatLocale = true,
}: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState<number>(value);
  const prevValueRef = useRef<number>(0);

  useEffect(() => {
    const startVal = prevValueRef.current;
    const endVal = Number.isFinite(value) ? value : 0;
    if (startVal === endVal) {
      setDisplayValue(endVal);
      return;
    }

    let rafId = 0;
    let lastShown = startVal;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + (endVal - startVal) * eased);
      if (current !== lastShown) {
        lastShown = current;
        if (progress < 1) {
          playCountTick(progress);
        }
      }
      setDisplayValue(current);

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevValueRef.current = endVal;
        playCountFinish();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs]);

  const formatted = formatLocale ? displayValue.toLocaleString() : String(displayValue);
  return (
    <span>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
