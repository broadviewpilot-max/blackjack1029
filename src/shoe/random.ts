/**
 * Uniform integer sources for shuffling.
 * Play uses crypto.getRandomValues with rejection sampling (no modulo bias).
 * A seeded generator exists for tests only.
 */

/** Returns an integer in [0, maxExclusive). */
export type RandomInt = (maxExclusive: number) => number;

const TWO_32 = 0x100000000;

function assertMax(max: number): void {
  if (!Number.isInteger(max) || max < 1 || max > TWO_32) {
    throw new RangeError(`maxExclusive must be an integer in [1, 2^32], got ${max}`);
  }
}

/** Reduce raw 32-bit words to [0, max) without modulo bias. */
function sample(max: number, next32: () => number): number {
  assertMax(max);
  const limit = TWO_32 - (TWO_32 % max);
  for (;;) {
    const x = next32();
    if (x < limit) return x % max;
  }
}

export const cryptoRandomInt: RandomInt = (max) => {
  const buf = new Uint32Array(1);
  return sample(max, () => {
    globalThis.crypto.getRandomValues(buf);
    return buf[0] ?? 0;
  });
};

/** Deterministic generator (mulberry32 words + rejection sampling). Tests only. */
export function seededRandomInt(seed: number): RandomInt {
  let a = seed >>> 0;
  const next32 = (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
  return (max) => sample(max, next32);
}

/** Fisher-Yates, in place. */
export function shuffleInPlace<T>(items: T[], rng: RandomInt): void {
  for (let i = items.length - 1; i > 0; i--) {
    const j = rng(i + 1);
    const a = items[i] as T;
    items[i] = items[j] as T;
    items[j] = a;
  }
}
