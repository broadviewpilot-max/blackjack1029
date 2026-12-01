import { useEffect } from 'react';
import {
  t, HAND_N, HAND_SOFT, TAG_BUST, TAG_STAND, BET_LABEL,
} from '../state/copy';
import { totalSpeech, valueOfHand } from '../state/format';
import type { GameView } from '../state/gameStore';
import type { PlayerHand } from '../types';
import { Hand } from './Hand';

const outcomeClass = { blackjack: 'blackjack', win: 'win', push: 'push', lose: 'lose', bust: 'bust' } as const;

function Tags({ hand, settled, total }: { hand: PlayerHand; settled: boolean; total: number }) {
  const out: string[] = [];
  if (hand.status === 'doubled') out.push(t('TAG-DOUBLED'));
  if (!settled) {
    if (hand.status === 'stood' || hand.status === 'doubled') out.push(total === 21 ? t('TAG-21') : TAG_STAND(total));
  }
  return (
    <>
      {out.map((x) => (
        <span className="tag" key={x}>{x}</span>
      ))}
    </>
  );
}

export function PlayerArea({ view }: { view: GameView }) {
  const round = view.round;
  const hands = round?.hands ?? [];
  const n = hands.length;
  const turn = round?.phase === 'player-turn';
  const activeIndex = turn ? round.activeHand : -1;

  // Keep the active hand visible above the docked action bar (WCAG 2.4.11); the CSS scroll-margin accounts for the bar.
  useEffect(() => {
    if (activeIndex < 0) return;
    document.querySelector<HTMLElement>('.player .hand[data-active="true"]')?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex, n]);

  return (
    <section className="panel player" aria-label={n > 1 ? `${t('HAND-YOU')}s` : t('HAND-YOU')} data-coach="totals">
      <h2 className="sr-only">{n > 1 ? `${t('HAND-YOU')}s` : t('HAND-YOU')}</h2>
      <div className="hands" data-hands={Math.max(1, n)}>
        {n === 0 ? (
          <div className="hand hand--empty" aria-hidden="true">
            <div className="hand__label">{t('HAND-YOU')}</div>
            <div className="hand__cards" />
            <div className="hand__meta" />
          </div>
        ) : (
          hands.map((h, i) => {
            const v = valueOfHand(h);
            const active = turn && i === round?.activeHand;
            const res = view.result && round?.results ? round.results[i] : undefined;
            const per = view.result?.perHand[i];
            const bust = h.status === 'busted' && !res;
            const outcome = res ? outcomeClass[res.outcome] : bust ? 'bust' : undefined;
            const heading = n > 1 ? HAND_N(i + 1, n) : t('HAND-YOU');
            const totalText = h.cards.length === 0 ? null : v.soft ? HAND_SOFT(v.total) : String(v.total);
            const aria = `${heading}, total ${totalSpeech(v)}${active ? ', active' : ''}`;
            return (
              <Hand
                key={i}
                heading={heading}
                ariaLabel={aria}
                cards={h.cards}
                fresh={view.fresh}
                total={totalText}
                active={active}
                outcome={outcome}
                meta={
                  <>
                    <span className="hand__bet">{BET_LABEL(h.bet)}</span>
                    {active ? <span className="tag tag--active">{t('HAND-ACTIVE')}</span> : null}
                    <Tags hand={h} settled={!!res} total={v.total} />
                    {bust ? <span className="badge badge--bust">{TAG_BUST(v.total)}</span> : null}
                    {res && per ? <span className={`badge badge--${outcomeClass[res.outcome]}`}>{per.badge}</span> : null}
                  </>
                }
              />
            );
          })
        )}
      </div>
      {view.result && round?.phase === 'settled' ? (
        <div className="result" data-net={view.result.net === 0 ? 'even' : view.result.net > 0 ? 'up' : 'down'}>
          <p className="result__banner">{view.result.banner}</p>
          {view.result.lines.length > 0 ? (
            <ul className="result__lines">
              {view.result.lines.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

