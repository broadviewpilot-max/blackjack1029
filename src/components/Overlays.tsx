import { useId, useState } from 'react';
import {
  t, PM05, WEL03, RULES_BETS, SET_RESET_HELP, SET_RESET_CONFIRM,
} from '../state/copy';
import { reduceEffectsOn, type GameStore, type GameView } from '../state/gameStore';
import { Dialog } from './Dialog';
import { CloseIcon } from './icons';

function SheetHeader({ id, title, onClose }: { id: string; title: string; onClose: () => void }) {
  return (
    <div className="sheet__header">
      <h2 id={id} className="sheet__title">{title}</h2>
      <button type="button" className="glass-button glass-button--icon" aria-label={t('NAV-CLOSE')} onClick={onClose}>
        <CloseIcon />
      </button>
    </div>
  );
}

export function WelcomeDialog({ view, store }: { view: GameView; store: GameStore }) {
  const id = useId();
  return (
    <Dialog labelledBy={id} onClose={() => store.closeOverlay()}>
      <h2 id={id} className="sheet__title">{t('WEL-01')}</h2>
      <p className="welcome__money">{t('PM-02')}</p>
      <p className="sheet__text">{t('WEL-02')}</p>
      <p className="sheet__text">{WEL03(view.cfg.startingBankroll)}</p>
      <div className="sheet__buttons">
        <button type="button" className="glass-button glass-button--primary" onClick={() => store.closeOverlay()}>
          {t('WEL-04')}
        </button>
        <button type="button" className="glass-button" onClick={() => store.startTour()}>
          {t('WEL-05')}
        </button>
      </div>
    </Dialog>
  );
}

export function RulesOverlay({ view, store }: { view: GameView; store: GameStore }) {
  const id = useId();
  const cfg = view.cfg;
  const sections: [string, string][] = [
    [t('RULES-GOAL-H'), t('RULES-GOAL')],
    [t('RULES-VALUES-H'), t('RULES-VALUES')],
  ];
  return (
    <Dialog labelledBy={id} onClose={() => store.closeOverlay()}>
      <SheetHeader id={id} title={t('HELP-TITLE')} onClose={() => store.closeOverlay()} />
      <div className="sheet__body">
        {sections.map(([h, b]) => (
          <section key={h}>
            <h3>{h}</h3>
            <p>{b}</p>
          </section>
        ))}
        <section>
          <h3>{t('RULES-OPTIONS-H')}</h3>
          <ul>
            <li>{t('RULES-HIT')}</li>
            <li>{t('RULES-STAND')}</li>
            <li>{t('RULES-DOUBLE')}</li>
            <li>{t('RULES-SPLIT')}</li>
          </ul>
          <p>{t('RULES-ACES')}</p>
          <p>{t('RULES-NONE')}</p>
        </section>
        <section>
          <h3>{t('RULES-DEALER-H')}</h3>
          <p>{t('RULES-DEALER')}</p>
        </section>
        <section>
          <h3>{t('RULES-PAY-H')}</h3>
          <p>{t('RULES-PAY')}</p>
        </section>
        <section>
          <h3>{t('RULES-BETS-H')}</h3>
          <p>{RULES_BETS(cfg.chips, cfg.startingBankroll, cfg.betUnit)}</p>
        </section>
        <section>
          <h3>{t('RULES-SHOE-H')}</h3>
          <p>{t('RULES-SHOE')}</p>
        </section>
        <section>
          <h3>{t('RULES-KEYS-H')}</h3>
          <p>{t('RULES-KEYS')}</p>
        </section>
        <section>
          <h3>{t('RULES-PLAY-H')}</h3>
          <p>{t('PM-03')}</p>
          <p>{t('RULES-STORAGE')}</p>
        </section>
      </div>
      <div className="sheet__buttons">
        <button type="button" className="glass-button" onClick={() => store.startTour()}>
          {t('RULES-TOUR')}
        </button>
        <button type="button" className="glass-button glass-button--primary" onClick={() => store.closeOverlay()}>
          {t('NAV-CLOSE')}
        </button>
      </div>
    </Dialog>
  );
}

function Setting({
  label, help, checked, onChange, extra,
}: { label: string; help: string; checked: boolean; onChange: (on: boolean) => void; extra?: string | undefined }) {
  const id = useId();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={`${id}-l`}
      aria-describedby={`${id}-h`}
      className="setting-row"
      onClick={() => onChange(!checked)}
    >
      <span className="setting-row__text">
        <span id={`${id}-l`} className="setting-row__label">{label}</span>
        <span id={`${id}-h`} className="setting-row__help">{help}{extra ? ` ${extra}` : ''}</span>
      </span>
      <span className="setting-row__state" aria-hidden="true">{checked ? t('SET-ON') : t('SET-OFF')}</span>
      <span className="glass-switch" aria-hidden="true" />
    </button>
  );
}

export function SettingsOverlay({ view, store }: { view: GameView; store: GameStore }) {
  const id = useId();
  const [confirming, setConfirming] = useState(false);
  const reduce = reduceEffectsOn(view);
  const start = view.cfg.startingBankroll;
  return (
    <Dialog labelledBy={id} onClose={() => store.closeOverlay()}>
      <SheetHeader id={id} title={t('SET-TITLE')} onClose={() => store.closeOverlay()} />
      <div className="sheet__body">
        <Setting
          label={t('SET-REDUCE')}
          help={t('SET-REDUCE-HELP')}
          checked={reduce}
          extra={view.osReduced && !reduce ? t('SET-REDUCE-OS') : undefined}
          onChange={(on) => store.setReduceEffects(on)}
        />
        <Setting label={t('SET-FAST')} help={t('SET-FAST-HELP')} checked={view.settings.fast} onChange={(on) => store.setFast(on)} />
        <Setting label={t('SET-KEYS')} help={t('SET-KEYS-HELP')} checked={view.settings.shortcuts} onChange={(on) => store.setShortcuts(on)} />

        <section className="setting-block">
          {confirming ? (
            <div role="group" aria-label={t('SET-RESET')}>
              <p>{SET_RESET_CONFIRM(start, view.bankroll)}</p>
              <div className="sheet__buttons">
                <button
                  type="button"
                  className="glass-button glass-button--primary"
                  onClick={() => {
                    store.resetBankroll();
                    store.closeOverlay();
                  }}
                >
                  {t('SET-RESET-YES')}
                </button>
                <button type="button" className="glass-button" autoFocus onClick={() => setConfirming(false)}>
                  {t('SET-RESET-NO')}
                </button>
              </div>
            </div>
          ) : (
            <>
              <button type="button" className="glass-button" onClick={() => setConfirming(true)}>
                {t('SET-RESET')}
              </button>
              <p className="helper">{SET_RESET_HELP(start)}</p>
            </>
          )}
        </section>
        <section className="setting-block">
          <button type="button" className="glass-button" onClick={() => store.startTour()}>
            {t('SET-TOUR')}
          </button>
        </section>
        <p className="helper">{t('SET-STORAGE')}</p>
        <p className="helper">{PM05(view.bankroll)}</p>
      </div>
      <div className="sheet__buttons">
        <button type="button" className="glass-button glass-button--primary" onClick={() => store.closeOverlay()}>
          {t('SET-CLOSE')}
        </button>
      </div>
    </Dialog>
  );
}
