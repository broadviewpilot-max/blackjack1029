import { useCountUp } from '../hooks/useCountUp';
import { t, PM05, fmt } from '../state/copy';
import { motionMode, type GameStore, type GameView } from '../state/gameStore';
import { ArrowIcon, GearIcon, HelpIcon, LayersIcon } from './icons';

export function Header({ view, store }: { view: GameView; store: GameStore }) {
  const mode = motionMode(view);
  const display = useCountUp(view.bankroll, mode === 'reduced' ? 0 : mode === 'fast' ? 300 : 600);
  const local = view.shoe?.kind === 'local';
  return (
    <header className="app-header glass">
      <h1 className="brand">{t('MISSING-BRAND')}</h1>
      <span className="status-chip chip-playmoney">{t('PM-01')}</span>
      <div className="bankroll">
        <span className="sr-only" data-testid="bankroll-final">{PM05(view.bankroll)}</span>
        <span className="bankroll__label" aria-hidden="true">{t('MISSING-BANKROLL-LABEL')}</span>
        <span className="bankroll__value" aria-hidden="true" data-testid="bankroll-visual">{fmt(display)}</span>
        <span className="bankroll__unit" aria-hidden="true">{t('MISSING-CHIPS-UNIT')}</span>
        {view.delta !== null ? (
          <span className="delta" data-dir={view.delta > 0 ? 'up' : 'down'}>
            <ArrowIcon up={view.delta > 0} />
            <span>{view.delta > 0 ? `+${fmt(view.delta)}` : `-${fmt(Math.abs(view.delta))}`}</span>
          </span>
        ) : null}
      </div>
      {local ? (
        <span className="status-chip chip-local">
          <LayersIcon />
          {t('SHOE-LOCAL')}
        </span>
      ) : null}
      <div className="header-actions">
        <button type="button" className="glass-button glass-button--icon" aria-label={t('NAV-HELP')} onClick={() => store.openOverlay('rules')}>
          <HelpIcon />
        </button>
        <button type="button" className="glass-button glass-button--icon" aria-label={t('NAV-SETTINGS')} onClick={() => store.openOverlay('settings')}>
          <GearIcon />
        </button>
      </div>
    </header>
  );
}
