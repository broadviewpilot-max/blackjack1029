import { useEffect, useLayoutEffect, useRef } from 'react';
import { t, COACH_NAME, COACH_STEP } from '../state/copy';
import type { GameStore } from '../state/gameStore';

const STEPS = [
  { anchor: 'bet', text: 'COACH-01' },
  { anchor: 'actions', text: 'COACH-02' },
  { anchor: 'totals', text: 'COACH-03' },
] as const;

/** MI-18: non-modal popover next to a real control. Never auto-advances; Esc skips; never covers its anchor. */
export function CoachMarks({ step, store }: { step: number; store: GameStore }) {
  const ref = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const def = STEPS[step - 1] ?? STEPS[0];
  const last = step >= STEPS.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        store.endTour();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [store]);

  useEffect(() => {
    next.current?.focus();
  }, [step]);

  useLayoutEffect(() => {
    const pop = ref.current;
    const anchor = document.querySelector<HTMLElement>(`[data-coach="${def.anchor}"]`);
    anchor?.classList.add('coach-target');
    const place = () => {
      if (!pop || !anchor) return;
      const a = anchor.getBoundingClientRect();
      const w = Math.min(320, window.innerWidth - 24);
      const h = pop.offsetHeight;
      const gap = 14;
      const vh = window.innerHeight;
      let top: number;
      let placement: 'above' | 'below';
      if (a.bottom + gap + h <= vh - 8) {
        top = a.bottom + gap;
        placement = 'below';
      } else if (a.top - gap - h >= 8) {
        top = a.top - gap - h;
        placement = 'above';
      } else {
        // Neither side fits: dock at the top, under the header, away from the anchor.
        top = 72;
        placement = 'below';
      }
      const left = Math.max(12, Math.min(a.left + a.width / 2 - w / 2, window.innerWidth - w - 12));
      pop.style.width = `${w}px`;
      pop.style.top = `${top}px`;
      pop.style.left = `${left}px`;
      pop.dataset.placement = placement;
      const arrow = Math.max(16, Math.min(a.left + a.width / 2 - left - 7, w - 30));
      pop.style.setProperty('--arrow-x', `${arrow}px`);
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      anchor?.classList.remove('coach-target');
    };
  }, [def.anchor, step]);

  return (
    <div className="coach" role="dialog" aria-modal="false" aria-label={COACH_NAME(step, STEPS.length)} ref={ref}>
      <p className="coach__step">{COACH_STEP(step, STEPS.length)}</p>
      <p className="coach__body coach__body--main">{t(def.text)}</p>
      <div className="coach__actions">
        <button type="button" className="glass-button glass-button--sm" onClick={() => store.endTour()}>
          {t('COACH-SKIP')}
        </button>
        <button type="button" className="glass-button glass-button--sm glass-button--primary" ref={next} onClick={() => store.nextTour()}>
          {last ? t('COACH-DONE') : t('COACH-NEXT')}
        </button>
      </div>
    </div>
  );
}
