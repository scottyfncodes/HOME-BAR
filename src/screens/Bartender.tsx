import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { cocktail } from '../data/library.ts';
import { servesOf, servingScale } from '../domain/batching.ts';
import type { Cocktail } from '../domain/schema.ts';
import { GLASS_NAMES } from '../domain/search.ts';
import { linesByStep } from '../domain/steps.ts';
import { formatMeasure } from '../domain/units.ts';
import { dispatch, useAppState } from '../store/app.ts';
import { actions } from '../store/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Measure } from '../ui/Measure.tsx';
import { Screen } from '../ui/Screen.tsx';
import { ICE_NAMES, nameOf, plural } from '../ui/words.ts';
import { NotFound } from './NotFound.tsx';
import { withAdjustments } from './Recipe.tsx';

/** Keeps the screen on while a drink is being made, where the browser allows it. */
function useWakeLock(): 'on' | 'off' | 'unsupported' {
  const [status, setStatus] = useState<'on' | 'off' | 'unsupported'>('wakeLock' in navigator ? 'off' : 'unsupported');
  useEffect(() => {
    if (!('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let gone = false;
    const acquire = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen').then((sentinel) => {
        if (gone) { void sentinel.release(); return; }
        lock = sentinel;
        setStatus('on');
        sentinel.addEventListener('release', () => setStatus('off'));
      }).catch(() => setStatus('off'));
    };
    acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', acquire);
      void lock?.release();
    };
  }, []);
  return status;
}

export function Bartender() {
  const c = cocktail(useParams().id);
  return c ? <BartenderPage key={c.id} c={c} /> : <main className="solo"><NotFound what="That recipe" /></main>;
}

function BartenderPage({ c }: { c: Cocktail }) {
  const state = useAppState();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const servings = Math.min(24, Math.max(1, Number.parseInt(params.get('servings') ?? '', 10) || servesOf(c)));
  const lines = useMemo(() => withAdjustments(c, state.adjustments[c.id]), [c, state.adjustments]);
  const perStep = useMemo(() => linesByStep(c.steps, lines), [c, lines]);
  const [step, setStep] = useState(0);
  const [got, setGot] = useState<ReadonlySet<number>>(new Set());
  const awake = useWakeLock();
  const last = c.steps.length;
  const units = state.units;

  const finish = () => {
    dispatch(actions.logMade(c.id, new Date().toISOString()));
    navigate(`/drinks/${c.id}`, { replace: true });
  };
  const toggle = (i: number) => setGot((prev) => {
    const next = new Set(prev);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    return next;
  });

  return (
    <main className="bartender">
      <Screen name="bartender" title={`Making ${c.name}`}>
        <header className="bartender__top">
          <Link className="iconbtn" to={`/drinks/${c.id}`} replace aria-label="Close Bartender Mode"><Icon name="close" /></Link>
          <p className="bartender__name">{c.name}{servings > 1 && <span> · {plural(servings, 'serving')}</span>}</p>
          <p className={`bartender__awake bartender__awake--${awake}`}><Icon name="awake" size={18} />{awake === 'on' ? 'Screen stays on' : awake === 'off' ? 'Screen may dim' : 'Screen may dim in this browser'}</p>
        </header>
        <div className="progress" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={last} aria-valuenow={step}>
          {Array.from({ length: last + 1 }, (_, i) => <span key={i} className={i <= step ? 'is-done' : ''} />)}
        </div>

        <div className="bartender__stage" data-step={step} aria-live="polite">
          {step === 0 ? (
            <>
              <p className="bartender__label">Before you start</p>
              <h1>Gather everything</h1>
              <ul className="gather">
                {lines.map((line, i) => (
                  <li key={i}>
                    <label>
                      <input type="checkbox" checked={got.has(i)} onChange={() => toggle(i)} />
                      <Measure className="gather__amt" text={formatMeasure(line, units, servingScale(c, servings))} />
                      <span className="gather__what">{line.as ?? nameOf(line.ingredient)}{line.optional && <i> optional</i>}</span>
                    </label>
                  </li>
                ))}
              </ul>
              <dl className="gather__kit">
                <div><dt>Glass</dt><dd>{GLASS_NAMES[c.glass]}</dd></div>
                <div><dt>Ice</dt><dd>{ICE_NAMES[c.ice]}</dd></div>
                {c.garnish.length > 0 && <div><dt>Garnish</dt><dd>{c.garnish.map((g) => g.text).join('; ')}</dd></div>}
              </dl>
            </>
          ) : (
            <>
              <p className="bartender__label">Step {step} of {last}</p>
              {perStep[step - 1]!.length > 0 && (
                <ul className="pour">
                  {perStep[step - 1]!.map((i) => (
                    <li key={i}><Measure className="pour__amt" text={formatMeasure(lines[i]!, units, servingScale(c, servings))} /><span>{lines[i]!.as ?? nameOf(lines[i]!.ingredient)}</span></li>
                  ))}
                </ul>
              )}
              <h1 className="bartender__step">{c.steps[step - 1]}</h1>
            </>
          )}
        </div>

        <footer className="bartender__foot">
          <button type="button" className="btn btn--quiet" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>Back</button>
          {step < last
            ? <button type="button" className="btn btn--primary btn--big" data-action="next" onClick={() => setStep((s) => s + 1)}>{step === 0 ? 'Start' : 'Next'}</button>
            : <button type="button" className="btn btn--primary btn--big" data-action="finish" onClick={finish}>Made it</button>}
        </footer>
      </Screen>
      <div id="live" className="vh" role="status" aria-live="polite" />
    </main>
  );
}
