import { Fragment, useId } from 'react';
import { isBettingState, isEmpty, type GameStore, type GameView } from '../state/gameStore';
import {
  t, BET_CHIP, BET_LABEL, BET_SPOT_REMOVE, DIS_CHIP_FUNDS, DIS_CHIP_MAX, fmt,
} from '../state/copy';
import { EmptyBankroll } from './EmptyBankroll';

function StaticChip({ value, i, land }: { value: number; i: number; land?: boolean }) {
  return (
    <span
      className={`chip chip--sm chip--${value} chip--static`}
      data-anim={land ? 'land' : undefined}
      style={{ '--i': i } as React.CSSProperties}
      aria-hidden="true"
    >
      <span className="chip__face">{value}</span>
    </span>
  );
}

/** Reason a chip cannot be added now, or null. */
export function chipReason(view: GameView, value: number): string | null {
  if (view.busy) return t('DIS-BUSY');
  if (view.bet + value > view.bankroll) return DIS_CHIP_FUNDS(value);
  if (view.bet + value > view.cfg.maxBet) return DIS_CHIP_MAX(view.cfg.maxBet);
  return null;
}

export function BetArea({ view, store }: { view: GameView; store: GameStore }) {
  const uid = useId();
  const betting = isBettingState(view);
  const empty = isEmpty(view);
  const stack = view.chips.slice(-8);
  const reasons = view.cfg.chips.map((c) => ({ c, r: chipReason(view, c) }));
  const lines = Array.from(new Set(reasons.filter((x) => x.r && (betting || view.busy)).map((x) => x.r as string)));
  const locked = !betting;

  // While a round is being played the tray has nothing to do: show only the bet on the table.
  if (locked && !empty) {
    return (
      <section className="panel bet bet--compact" aria-label={BET_LABEL(view.bet)} data-coach="bet">
        <div className="bet__row">
          <div className="bet-spot panel--dashed" aria-hidden="true">
            <span className="chip-stack">
              {stack.map((c, i) => (
                <StaticChip key={i} value={c} i={i} />
              ))}
            </span>
          </div>
          <p className="bet__label">{BET_LABEL(view.bet)}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="panel bet" aria-label={BET_LABEL(view.bet)} data-coach="bet">
      <div className="bet__row">
        <div className="bet__spot-wrap">
          {view.chips.length > 0 ? (
            <button
              type="button"
              className="bet-spot panel--dashed"
              aria-label={BET_SPOT_REMOVE(view.bet)}
              aria-disabled={locked || undefined}
              onClick={() => (locked ? store.explain(t('DIS-BUSY')) : store.removeChip())}
            >
              <span className="chip-stack">
                {stack.map((c, i) => (
                  <StaticChip key={i} value={c} i={i} land={i === stack.length - 1} />
                ))}
              </span>
            </button>
          ) : (
            <div className="bet-spot bet-spot--empty panel--dashed">
              <span className="bet-spot__hint">{t('MISSING-BET-PLACEHOLDER')}</span>
            </div>
          )}
          <p className="bet__label">{BET_LABEL(view.bet)}</p>
        </div>

        {empty ? (
          <EmptyBankroll view={view} store={store} />
        ) : (
          <div className="bet__tray">
            <div className="chip-tray" role="group" aria-label="Chips">
              {reasons.map(({ c, r }) => {
                const disabled = r !== null;
                const rid = `${uid}-chip-${c}`;
                return (
                  <Fragment key={c}>
                  <button
                    type="button"
                    className={`chip chip--sm chip--${c}`}
                    aria-label={BET_CHIP(c)}
                    aria-disabled={disabled || undefined}
                    aria-describedby={disabled ? rid : undefined}
                    aria-keyshortcuts={view.settings.shortcuts ? String(view.cfg.chips.indexOf(c) + 1) : undefined}
                    onClick={() => (disabled ? store.explain(r) : store.addChip(c))}
                  >
                    <span className="chip__face">{fmt(c)}</span>
                  </button>
                  {disabled ? <span id={rid} className="sr-only">{r}</span> : null}
                  </Fragment>
                );
              })}
            </div>
            <button
              type="button"
              className="glass-button glass-button--sm"
              aria-disabled={locked || view.chips.length === 0 || undefined}
              onClick={() => (locked ? store.explain(t('DIS-BUSY')) : store.clearBet())}
            >
              {t('BET-CLEAR')}
            </button>
          </div>
        )}
      </div>
      {!empty && lines.length > 0 ? (
        <div className="bet__reasons" data-testid="chip-reasons">
          {lines.map((l) => (
            <p className="helper" key={l}>{l}</p>
          ))}
        </div>
      ) : null}
    </section>
  );
}
