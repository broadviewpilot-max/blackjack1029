import type { ReshufflePolicy } from '../types';

/** Reshuffle (between rounds only) when remaining / total <= cfg.reshuffleAtRemainingFraction. */
export const defaultReshufflePolicy: ReshufflePolicy = (shoe, cfg) => {
  if (shoe.total <= 0) return true;
  return shoe.remaining / shoe.total <= cfg.reshuffleAtRemainingFraction;
};
