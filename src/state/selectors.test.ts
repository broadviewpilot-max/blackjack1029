import { describe, expect, it } from 'vitest';
import { motionMode, reduceEffectsOn } from './gameStore';

const v = (reducedMotion: 'system' | 'on' | 'off', fast: boolean, osReduced: boolean) => ({
  settings: { reducedMotion, sound: false as const, fast, shortcuts: true },
  osReduced,
});

describe('motion mode (microinteractions.md section 0)', () => {
  it('Reduced overrides Fast; the OS flag is always respected', () => {
    expect(motionMode(v('off', false, false))).toBe('normal');
    expect(motionMode(v('off', true, false))).toBe('fast');
    expect(motionMode(v('on', true, false))).toBe('reduced');
    expect(motionMode(v('off', true, true))).toBe('reduced');
    expect(motionMode(v('system', false, true))).toBe('reduced');
  });
  it('the Reduce effects switch follows the OS only until the player chooses', () => {
    expect(reduceEffectsOn(v('system', false, true))).toBe(true);
    expect(reduceEffectsOn(v('system', false, false))).toBe(false);
    expect(reduceEffectsOn(v('off', false, true))).toBe(false);
    expect(reduceEffectsOn(v('on', false, false))).toBe(true);
  });
});
