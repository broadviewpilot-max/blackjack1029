import { useRef } from 'react';
import { nextTabbableAfter } from '../lib/focus';
import { t } from '../state/copy';
import type { GameStore, GameView, Notice } from '../state/gameStore';

function Banner({ notice, store }: { notice: Notice; store: GameStore }) {
  const ref = useRef<HTMLDivElement>(null);
  const dismiss = (btn: HTMLButtonElement) => {
    const next = nextTabbableAfter(btn, ref.current);
    store.dismissNotice(notice.id);
    requestAnimationFrame(() => {
      const target = next && document.contains(next) ? next : document.querySelector<HTMLElement>('[data-focus-target="deal"]');
      target?.focus();
    });
  };
  return (
    <div className="banner glass-strong" ref={ref} data-testid="notice">
      <i className="banner__icon" aria-hidden="true" />
      <p className="banner__text">{notice.text}</p>
      <button type="button" className="glass-button glass-button--sm banner__action" aria-label={`${t('NOTICE-DISMISS')} notice`} onClick={(e) => dismiss(e.currentTarget)}>
        {t('NOTICE-DISMISS')}
      </button>
    </div>
  );
}

/** Notices (at most 2, newest below) and the one-line status text. Visual only: announcements use the live region. */
export function StatusArea({ view, store }: { view: GameView; store: GameStore }) {
  let status = '';
  if (view.slow === 'long') status = t('STATUS-DEALING-LONG');
  else if (view.slow === 'dealing') status = t('STATUS-DEALING');
  else if (view.busy && view.round && (view.round.phase === 'dealer-turn' || view.round.phase === 'settled')) status = t('STATUS-DEALER');
  else if (view.shoePhase === 'shuffling') status = t('SHOE-SHUFFLING');
  else if (view.shoePhase === 'ready') status = t('SHOE-READY');
  const notices = view.notices.slice(-2);
  return (
    <div className="status-area">
      {notices.map((n) => (
        <Banner key={n.id} notice={n} store={store} />
      ))}
      <p className="status-line" data-testid="status-line">{status}</p>
    </div>
  );
}
