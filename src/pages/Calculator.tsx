import { useEffect, useMemo, useRef, useState } from 'react';
import { calculateLoad } from '../engine/calculate';
import { useStore } from '../state/store';
import { navigate } from '../ui/router';
import { money } from '../ui/format';
import { missingForDecision, quickWarnings } from '../ui/validation';
import { AdvancedInputs, QuickInputs } from './calculator/Inputs';
import { DecisionBanner, DecisionNumbers, KeyMetrics, Warnings, decisionTone } from './calculator/ResultSummary';
import { GlanceView } from './calculator/GlanceView';
import { DeadheadCard, FuelCard, Negotiation, ProfitBreakdown, ScoreCard, TaxCard, TimeCard } from './calculator/Analysis';

export function CalculatorPage() {
  const { data, draft, draftSaved, saveDraft, newDraft, toggleCompare, compareIds } = useStore();
  const settings = data.settings;
  const r = useMemo(() => calculateLoad(draft, settings), [draft, settings]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [flash, setFlash] = useState('');
  const [glance, setGlance] = useState(false);
  const brokers = useMemo(() => [...new Set(data.loads.map((l) => l.broker.trim()).filter(Boolean))].sort(), [data.loads]);
  const isExisting = data.loads.some((l) => l.id === draft.id);

  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (flashTimer.current && clearTimeout(flashTimer.current)), []);
  const notify = (msg: string) => {
    setFlash(msg);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(''), 2000);
  };

  const save = () => {
    saveDraft();
    notify(isExisting ? 'Load updated' : 'Load saved');
  };

  // Ctrl/Cmd + S saves the load instead of the browser's "Save page".
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Don't silently throw away typed numbers when starting a new load.
  const hasUnsavedWork = isExisting ? !draftSaved : r.revenue.gross > 0 || r.miles.total > 0;
  const startNew = () => {
    if (hasUnsavedWork && !window.confirm('Start a new load? Your current numbers are not saved.')) return;
    newDraft();
    notify('New load — start typing');
  };

  const resultRef = useRef<HTMLElement>(null);
  const missing = missingForDecision(draft, r.revenue.gross);
  const suspectFields = r.ready ? Object.keys(quickWarnings(draft, r.revenue.gross)).length : 0;

  const compare = () => {
    saveDraft();
    if (!compareIds.includes(draft.id)) toggleCompare(draft.id);
    navigate('compare');
  };

  return (
    <div className="calc">
      <div className="page-head calc-head">
        <div>
          <h1>{isExisting ? 'Edit load' : 'New load'}</h1>
          <p className="muted">{isExisting ? (draftSaved ? 'All changes saved' : 'Unsaved changes') : 'Results update as you type'}</p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn big-view-btn" onClick={() => setGlance(true)}>
            ⛶ Big view
          </button>
          <button type="button" className="btn ghost" onClick={startNew}>
            + New
          </button>
        </div>
      </div>

      <section className="area-quick card" aria-label="Quick load input">
        <QuickInputs load={draft} r={r} brokers={brokers} />
      </section>

      <aside className="area-side" aria-label="Result" ref={resultRef}>
        <div className="side-sticky">
          <DecisionBanner r={r} missing={missing} suspectFields={suspectFields} />
          <Warnings r={r} />
          <KeyMetrics r={r} />
          {r.ready && <DecisionNumbers r={r} />}
          <p className="shortcut-tip muted">Tip: Enter moves to the next field · Ctrl/⌘ + S saves</p>
          <div className="actions">
            <button type="button" className="btn primary" onClick={save}>
              {isExisting ? 'Update load' : 'Save load'}
            </button>
            <button type="button" className="btn" onClick={compare} disabled={!r.ready}>
              Compare
            </button>
            <button type="button" className="btn" onClick={() => navigate('whatif')} disabled={!r.ready}>
              What if?
            </button>
          </div>
          {flash && (
            <div className="toast" role="status">
              ✓ {flash}
            </div>
          )}
        </div>
      </aside>

      <section className="area-adv">
        <button type="button" className="btn block outline" aria-expanded={showAdvanced} onClick={() => setShowAdvanced((v) => !v)}>
          {showAdvanced ? '− Hide details' : '+ Add more expenses & details'}
        </button>
        {showAdvanced && <AdvancedInputs load={draft} r={r} />}
      </section>

      <section className="area-analysis">
        <ProfitBreakdown r={r} load={draft} />
        <Negotiation r={r} load={draft} />
        <ScoreCard r={r} />
        <TimeCard r={r} />
        <DeadheadCard r={r} threshold={settings.warnings.deadheadPct} />
        <FuelCard r={r} load={draft} settings={settings} />
        <TaxCard r={r} />
      </section>

      {glance && <GlanceView r={r} onClose={() => setGlance(false)} />}

      {/* Mobile: always-visible verdict while typing; tap to jump to the full result */}
      <button
        type="button"
        className={`mobile-verdict tone-${decisionTone(r.decision.decision)}`}
        aria-label={`Decision ${r.decision.decision ?? 'not available'}. Show full result`}
        onClick={() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
      >
        <span className="mv-decision">{r.decision.decision ?? (missing.length === 1 ? (missing[0] === 'miles' ? 'Need miles' : 'Need rate') : missing.length ? 'Need data' : '—')}</span>
        <span className="mv-item">
          <small>Op. profit</small>
          {money(r.profit.operating)}
        </span>
        <span className="mv-item">
          <small>Economic</small>
          {money(r.profit.economic)}
        </span>
        <span className="mv-item">
          <small>Score</small>
          {r.score?.total ?? '–'}
        </span>
      </button>
    </div>
  );
}
