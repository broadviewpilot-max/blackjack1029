import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES } from '../config/rules';
import { defaultReshufflePolicy } from './index';

describe('defaultReshufflePolicy (reshuffleAtRemainingFraction = 0.25)', () => {
  it.each([
    [312, 312, false],
    [235, 312, false],
    [79, 312, false],
    [78, 312, true], // exactly 25%
    [77, 312, true],
    [0, 312, true],
    [0, 0, true], // degenerate shoe
  ])('remaining %i of %i -> %s', (remaining, total, expected) => {
    expect(defaultReshufflePolicy({ remaining, total }, DEFAULT_RULES)).toBe(expected);
  });

  it('honours a custom fraction', () => {
    const cfg = { ...DEFAULT_RULES, reshuffleAtRemainingFraction: 0.5 };
    expect(defaultReshufflePolicy({ remaining: 156, total: 312 }, cfg)).toBe(true);
    expect(defaultReshufflePolicy({ remaining: 157, total: 312 }, cfg)).toBe(false);
  });
});
