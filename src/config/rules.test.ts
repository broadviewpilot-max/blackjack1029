import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES } from './rules';

describe('DEFAULT_RULES', () => {
  it('has bets aligned to the bet unit and a full chip set', () => {
    expect(DEFAULT_RULES.minBet % DEFAULT_RULES.betUnit).toBe(0);
    expect(DEFAULT_RULES.maxBet % DEFAULT_RULES.betUnit).toBe(0);
    expect(DEFAULT_RULES.chips.every((c) => c % DEFAULT_RULES.betUnit === 0)).toBe(true);
  });
});
