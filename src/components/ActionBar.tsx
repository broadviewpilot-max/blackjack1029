import { Fragment, useId } from 'react';
import { legalActions } from '../engine';
import {
  t, ACT_DOUBLE, ACT_DOUBLE_NAME, ACT_SPLIT, ACT_SPLIT_NAME, DEAL_AGAIN, DEAL_AGAIN_NAME, DEAL_LABEL,
} from '../state/copy';
import { actionReason, isBettingState, isEmpty, type GameStore, type GameView } from '../state/gameStore';
import type { Action } from '../types';

interface Btn {
  action: Action;
  label: string;
  name?: string;
  key: string;
}

export function ActionBar({ view, store }: { view: GameView; store: GameStore }) {
  const uid = useId();
  const round = view.round;
  const keys = view.settings.shortcuts;

  if (isEmpty(view)) return null;

  // ---- betting / result: one primary Deal button
  if (isBettingState(view) || !round) {
    const again = round?.phase === 'settled';
    let reason: string | null = null;
    if (view.shoePhase === 'shuffling') reason = t('DIS-DEAL-SHUFFLE');
    else if (view.bet < view.cfg.minBet || view.bet > view.bankroll || view.bet > view.cfg.maxBet) reason = t('DIS-DEAL-BET');
    const rid = `${uid}-deal-reason`;
    return (
      <div className="action-bar glass" role="group" aria-label="Actions" data-coach="actions">
        <div className="action-bar__inner">
          <button
            type="button"
            className="glass-button glass-button--primary glass-button--block action-deal"
            data-focus-target="deal"
            aria-label={again ? DEAL_AGAIN_NAME(view.bet) : DEAL_LABEL(view.bet)}
            aria-disabled={reason !== null || undefined}
            aria-describedby={reason ? rid : undefined}
            aria-keyshortcuts={keys ? 'Enter' : undefined}
            onClick={() => (reason ? store.explain(reason) : store.deal())}
          >
            <span>{again ? DEAL_AGAIN(view.bet) : DEAL_LABEL(view.bet)}</span>
            {keys ? <kbd className="glass-button__key" aria-hidden="true">Enter</kbd> : null}
          </button>
          <p className="helper action-bar__reason" id={rid}>{reason ?? ''}</p>
        </div>
      </div>
    );
  }

  // ---- in play: Hit, Stand, Double, Split in fixed positions
  const hand = round.hands[round.activeHand] ?? round.hands[0];
  const cost = hand ? hand.bet : 0;
  const legal = round.phase === 'player-turn' && round.pending === 0 && !view.busy ? legalActions(round) : [];
  const btns: Btn[] = [
    { action: 'hit', label: t('ACT-HIT'), key: 'H' },
    { action: 'stand', label: t('ACT-STAND'), key: 'S' },
    { action: 'double', label: ACT_DOUBLE(cost), name: ACT_DOUBLE_NAME(cost), key: 'D' },
    { action: 'split', label: ACT_SPLIT(cost), name: ACT_SPLIT_NAME(cost), key: 'P' },
  ];
  const playerTurn = round.phase === 'player-turn' && !view.busy;
  const states = btns.map((b) => {
    const enabled = legal.includes(b.action);
    const reason = enabled ? null : actionReason(round, b.action, view.busy);
    return { ...b, enabled, reason };
  });
  const firstEnabled = states.find((s) => s.enabled && (s.action === 'hit' || s.action === 'stand'));
  const focusAction = firstEnabled?.action ?? 'hit';

  // Visible reasons: one line when the whole bar is locked, otherwise one per unavailable action.
  const locked = !playerTurn || legal.length === 0;
  const reasonLines = locked
    ? [view.slow === 'long' ? t('STATUS-DEALING-LONG') : view.slow === 'dealing' ? t('STATUS-DEALING') : (states[0]?.reason ?? t('DIS-BUSY'))]
    : Array.from(new Set(states.filter((s) => !s.enabled && s.reason).map((s) => s.reason as string)));

  const showTip =
    playerTurn && legal.includes('double') && !view.ui.tipDouble ? 'double' : playerTurn && legal.includes('split') && !view.ui.tipSplit ? 'split' : null;

  return (
    <div className="action-bar glass" role="group" aria-label="Actions" data-coach="actions">
      <div className="action-bar__inner">
        <div className="action-grid">
          {states.map((s) => {
            const rid = `${uid}-${s.action}-reason`;
            return (
              <Fragment key={s.action}>
              <button
                type="button"
                className="glass-button action-btn"
                aria-label={s.name}
                aria-disabled={!s.enabled || undefined}
                aria-describedby={!s.enabled && s.reason ? rid : undefined}
                aria-keyshortcuts={keys ? s.key : undefined}
                data-action={s.action}
                data-focus-target={s.action === focusAction ? 'action' : undefined}
                onClick={() => (s.enabled ? store.act(s.action) : s.reason ? store.explain(s.reason) : undefined)}
              >
                <span>{s.label}</span>
                {keys ? <kbd className="glass-button__key" aria-hidden="true">{s.key}</kbd> : null}
              </button>
              {!s.enabled && s.reason ? <span id={rid} className="sr-only">{s.reason}</span> : null}
              </Fragment>
            );
          })}
        </div>
        <div className="action-bar__reasons" data-testid="action-reasons">
          {reasonLines.map((l) => (
            <p className="helper action-bar__reason" key={l}>{l}</p>
          ))}
          {showTip ? (
            <p className="helper action-bar__tip">
              <span>{t(showTip === 'double' ? 'HELP-TIP-DOUBLE' : 'HELP-TIP-SPLIT')}</span>{' '}
              <button type="button" className="glass-button glass-button--sm" onClick={() => store.dismissTip(showTip)}>
                {t('HELP-GOTIT')}
              </button>
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
