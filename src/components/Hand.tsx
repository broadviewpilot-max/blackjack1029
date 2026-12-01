import type { ReactNode } from 'react';
import type { Fresh } from '../state/gameStore';
import type { Card } from '../types';
import { PlayingCard } from './PlayingCard';

export interface HandProps {
  heading: string;
  ariaLabel: string;
  cards: Card[];
  /** Index of a card drawn face-down (dealer hole card) while hidden; -1 for none. */
  hiddenIndex?: number;
  fresh: Record<string, Fresh>;
  total: string | null;
  active?: boolean;
  outcome?: 'win' | 'lose' | 'push' | 'bust' | 'blackjack' | undefined;
  meta?: ReactNode;
  coach?: string;
}

/** One hand: label, cards (overlapping), total pill, and whatever meta (bet, tags, result badge) the caller adds. */
export function Hand({ heading, ariaLabel, cards, hiddenIndex = -1, fresh, total, active, outcome, meta, coach }: HandProps) {
  const dense = cards.length >= 7 ? 'max' : cards.length >= 5 ? 'true' : undefined;
  return (
    <div
      className="hand"
      role="group"
      aria-label={ariaLabel}
      data-active={active ? 'true' : undefined}
      data-outcome={outcome}
      data-dense={dense}
      data-coach={coach}
    >
      <div className="hand__label" aria-hidden="true">{heading}</div>
      <div className="hand__cards">
        {cards.map((c, i) => (
          <PlayingCard key={c.id} card={i === hiddenIndex ? null : c} facing={i === hiddenIndex ? 'down' : 'up'} fresh={fresh[c.id]} />
        ))}
      </div>
      <div className="hand__meta">
        {total !== null ? <span className="total">{total}</span> : null}
        {meta}
      </div>
    </div>
  );
}
