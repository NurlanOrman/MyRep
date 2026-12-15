import { useEffect, useRef } from 'react';
import type { LoadResult } from '../../engine/calculate';
import { money, rate } from '../../ui/format';
import { decisionTone } from './ResultSummary';

type WakeLockSentinelLike = { release: () => Promise<void> };

/**
 * Full-screen, high-contrast result for a quick look from the cab (when parked):
 * huge decision, profit, rate per mile and the minimum rate to accept.
 * Keeps the screen awake while open where the browser supports it.
 */
export function GlanceView({ r, onClose }: { r: LoadResult; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const d = r.decision.decision;

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    let lock: WakeLockSentinelLike | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLockSentinelLike> } };
    nav.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => undefined);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      void lock?.release().catch(() => undefined);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return (
    <div className={`glance tone-${decisionTone(d)}`} role="dialog" aria-modal="true" aria-label="Big view of the result">
      <div className="glance-decision">{d ?? 'Need data'}</div>
      <div className="glance-headline">{r.decision.headline}</div>
      <div className="glance-grid">
        <div>
          <span>Profit</span>
          <strong>{money(r.profit.operating)}</strong>
        </div>
        <div>
          <span>Per loaded mile</span>
          <strong>{r.ready ? rate(r.perMile.grossPerLoaded) : '—'}</strong>
        </div>
        <div>
          <span>Min. rate</span>
          <strong>{r.ready ? money(r.breakEven.minimumRounded) : '—'}</strong>
        </div>
        <div>
          <span>Score</span>
          <strong>{r.score?.total ?? '—'}</strong>
        </div>
      </div>
      <button ref={closeRef} type="button" className="glance-close" onClick={onClose}>
        Close
      </button>
    </div>
  );
}
