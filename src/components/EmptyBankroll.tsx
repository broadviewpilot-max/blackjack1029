import { t, EMPTY_03 } from '../state/copy';
import type { GameStore, GameView } from '../state/gameStore';

export function EmptyBankroll({ view, store }: { view: GameView; store: GameStore }) {
  const text = view.bankroll === 0 ? t('EMPTY-01') : EMPTY_03(view.bankroll, view.cfg.minBet);
  return (
    <div className="empty-panel" role="group" aria-label={t('EMPTY-02')}>
      <p className="empty-panel__text">{text}</p>
      <button
        type="button"
        className="glass-button glass-button--primary"
        data-focus-target="reset"
        onClick={() => {
          store.resetBankroll();
        }}
      >
        {t('EMPTY-02')}
      </button>
    </div>
  );
}
