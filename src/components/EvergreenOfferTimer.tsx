'use client';

import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

interface EvergreenOfferTimerProps {
  storageKey?: string;
  durationHours?: number;
  variant?: 'bar' | 'card';
}

function formatPart(n: number): string {
  return String(Math.max(0, n)).padStart(2, '0');
}

export default function EvergreenOfferTimer({
  storageKey = 'weespaces_kerala_pricelock_deadline',
  durationHours = 24,
  variant = 'bar',
}: EvergreenOfferTimerProps) {
  const [remainingMs, setRemainingMs] = useState<number | null>(null);

  useEffect(() => {
    const durationMs = durationHours * 60 * 60 * 1000;
    let deadline = 0;

    try {
      const saved = Number(localStorage.getItem(storageKey) || '0');
      const now = Date.now();
      // Keep persistent per-visitor window; renew only if missing or expired > 6h ago
      if (saved > now) {
        deadline = saved;
      } else if (saved > 0 && now - saved < 6 * 60 * 60 * 1000) {
        deadline = now + 15 * 60 * 1000; // Grace 15-min extension on immediate revisit
        localStorage.setItem(storageKey, String(deadline));
      } else {
        deadline = now + durationMs;
        localStorage.setItem(storageKey, String(deadline));
      }
    } catch {
      deadline = Date.now() + durationMs;
    }

    const tick = () => {
      setRemainingMs(Math.max(0, deadline - Date.now()));
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [storageKey, durationHours]);

  const totalSeconds = remainingMs === null ? durationHours * 3600 - 1 : Math.floor(remainingMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (variant === 'card') {
    return (
      <div className="inline-flex items-center gap-2.5 bg-red-500/15 border border-red-400/40 rounded-xl px-3.5 py-2 text-xs text-white">
        <Clock className="w-4 h-4 text-accent shrink-0 animate-pulse" />
        <span className="font-bold text-white/90">Price-Lock Window Ends In:</span>
        <span className="font-mono font-black text-accent tracking-wider">
          {formatPart(hours)}h : {formatPart(minutes)}m : {formatPart(seconds)}s
        </span>
      </div>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 bg-navy text-white px-2.5 py-0.5 rounded-md font-mono text-xs font-black tracking-wider">
      <Clock className="w-3.5 h-3.5 text-accent" />
      {formatPart(hours)}:{formatPart(minutes)}:{formatPart(seconds)}
    </span>
  );
}
