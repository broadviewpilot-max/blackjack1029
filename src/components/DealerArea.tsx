import { handValue } from '../engine';
import { t, HAND_SHOWING, HAND_SOFT } from '../state/copy';
import { totalSpeech } from '../state/format';
import type { GameView } from '../state/gameStore';
import { Hand } from './Hand';

export function DealerArea({ view }: { view: GameView }) {
  const round = view.round;
  const cards = round?.dealer.cards ?? [];
  const hidden = round !== null && !view.holeUp && cards.length > 1 ? 1 : -1;
  const shoeState = view.shoePhase === 'shuffling' ? 'shuffling' : 'idle';

  let total: string | null = null;
  let aria = t('HAND-DEALER');
  if (cards.length > 0) {
    const visible = hidden === 1 ? cards.slice(0, 1) : cards;
    const v = handValue(visible);
    const text = v.soft ? HAND_SOFT(v.total) : String(v.total);
    total = hidden === 1 ? HAND_SHOWING(text) : text;
    aria = hidden === 1 ? `${t('HAND-DEALER')}, showing ${totalSpeech(v)}` : `${t('HAND-DEALER')}, total ${totalSpeech(v)}`;
  }

  return (
    <section className="panel dealer" aria-label={t('HAND-DEALER')}>
      <h2 className="sr-only">{t('HAND-DEALER')}</h2>
      <div className="dealer__row">
        <div className="hands" data-hands="1">
          {cards.length > 0 ? (
            <Hand
              heading={t('HAND-DEALER')}
              ariaLabel={aria}
              cards={cards}
              hiddenIndex={hidden}
              fresh={view.fresh}
              total={total}
              outcome={undefined}
            />
          ) : (
            <div className="hand hand--empty" aria-hidden="true">
              <div className="hand__label">{t('HAND-DEALER')}</div>
              <div className="hand__cards" />
              <div className="hand__meta" />
            </div>
          )}
        </div>
        <div className="shoe" data-state={shoeState} aria-hidden="true" />
      </div>
    </section>
  );
}
