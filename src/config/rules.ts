import type { RuleConfig } from '../types';

export const DEFAULT_RULES: RuleConfig = {
  deckCount: 6,
  dealerHitsSoft17: false,
  dealerPeeks: true,
  blackjackPayout: { num: 3, den: 2 },
  doubleOn: 'any-two',
  doubleAfterSplit: true,
  maxHands: 4,
  splitRule: 'same-value',
  resplitAces: false,
  splitAcesOneCardOnly: true,
  insurance: false,
  surrender: false,
  betUnit: 10,
  chips: [10, 50, 100, 500],
  minBet: 10,
  maxBet: 500,
  startingBankroll: 1000,
  reshuffleAtRemainingFraction: 0.25,
};
