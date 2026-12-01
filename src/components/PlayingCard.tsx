import { memo, useEffect, useState, type AnimationEvent, type CSSProperties } from 'react';
import { cardName, SUIT_WORD } from '../state/format';
import type { Fresh } from '../state/gameStore';
import type { Card } from '../types';
import { t } from '../state/copy';

interface Props {
  /** null while the card is unknown (dealer hole card before the reveal). */
  card: Card | null;
  facing: 'up' | 'down';
  fresh?: Fresh | undefined;
}

const raf = (fn: () => void): number =>
  typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : (setTimeout(fn, 16) as unknown as number);
const caf = (id: number): void => (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(id) : clearTimeout(id));

/**
 * CSS-drawn card, markup per docs/ui/card-markup.md.
 * Reveal: the real face renders with data-facing="down" first; one frame later facing flips to "up" with data-anim="flip".
 */
function PlayingCardImpl({ card, facing, fresh }: Props) {
  const [shown, setShown] = useState<'up' | 'down'>(facing);
  const [flipping, setFlipping] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (facing === shown) return;
    const id = raf(() => {
      setShown(facing);
      setFlipping(facing === 'up');
    });
    return () => caf(id);
  }, [facing, shown]);

  const onEnd = (e: AnimationEvent<HTMLDivElement>) => {
    if (e.animationName === 'card-flip') setFlipping(false);
    else if (e.animationName === 'card-deal' || e.animationName === 'card-slide') setEntered(true);
  };

  const anim = flipping ? 'flip' : fresh && !entered ? fresh.anim : undefined;
  const style = fresh ? ({ '--deal-index': fresh.index } as CSSProperties) : undefined;
  const label = card && shown === 'up' ? cardName(card) : t('HAND-FACEDOWN');
  const rank = card?.rank;
  const suit = card ? SUIT_WORD[card.suit] : undefined;

  return (
    <div
      className="card"
      role="img"
      aria-label={label}
      data-suit={suit}
      data-rank={rank}
      data-facing={shown}
      data-anim={anim}
      style={style}
      onAnimationEnd={onEnd}
    >
      <div className="card__flipper">
        <div className="card__side card__side--front">
          {card && suit && rank ? (
            <>
              <span className="card__corner card__corner--tl" aria-hidden="true">
                <span className="card__rank">{rank}</span>
                <span className={`suit suit--${suit}`} />
              </span>
              <span className="card__center" aria-hidden="true">
                <span className={`suit suit--${suit}`} />
              </span>
              <span className="card__corner card__corner--br" aria-hidden="true">
                <span className="card__rank">{rank}</span>
                <span className={`suit suit--${suit}`} />
              </span>
            </>
          ) : null}
        </div>
        <div className="card__side card__side--back" />
      </div>
    </div>
  );
}

export const PlayingCard = memo(PlayingCardImpl);
