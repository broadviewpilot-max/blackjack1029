/** Sequencing durations in ms (docs/ux/microinteractions.md, default durations table). Planning targets. */
export interface Timing {
  /** Wait after the deal animation before the hole-card reveal when the round ends at the deal. */
  dealFlight: number;
  preReveal: number;
  flip: number;
  dealerPause: number;
  shuffle: number;
  slowThreshold: number;
  longThreshold: number;
  slowMinDisplay: number;
}
export type MotionMode = 'normal' | 'fast' | 'reduced';

const BASE = { slowThreshold: 300, longThreshold: 3000, slowMinDisplay: 400 };
export const TIMINGS: Record<MotionMode, Timing> = {
  normal: { dealFlight: 700, preReveal: 300, flip: 400, dealerPause: 500, shuffle: 900, ...BASE },
  fast: { dealFlight: 350, preReveal: 150, flip: 200, dealerPause: 250, shuffle: 450, ...BASE },
  reduced: { dealFlight: 0, preReveal: 0, flip: 0, dealerPause: 250, shuffle: 0, ...BASE },
};
/** For tests: no waiting. */
export const INSTANT: Timing = {
  dealFlight: 0, preReveal: 0, flip: 0, dealerPause: 0, shuffle: 0,
  slowThreshold: 300, longThreshold: 3000, slowMinDisplay: 0,
};
