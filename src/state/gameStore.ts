/**
 * GameStore: the only place where engine, shoe, persistence and announcements meet (architecture.md).
 * Plain TypeScript (no React) so it can be tested directly; `useGame` wraps it with useSyncExternalStore.
 *
 * Round loop: newRound -> while state.pending > 0 { shoe.draw(pending) -> supply } -> player actions
 * (apply, then drain pending again, dealer turn included) -> settled -> persist.
 */
import { DEFAULT_RULES } from '../config/rules';
import { apply, defaultReshufflePolicy, legalActions, newRound, supply } from '../engine';
import type {
  Action, Card, ReshufflePolicy, Result, RoundState, RuleConfig, ShoeError, ShoeProvider, ShoeSnapshot, ShoeStatus,
} from '../types';
import type { Announce } from './announcer';
import * as C from './copy';
import { decompose } from './format';
import {
  dealerPlayed, narrateAction, narrateDeal, narrateDealerDraw, narrateDealerEnd, narrateReveal, summarizeResult,
  type ResultView, type Say,
} from './narration';
import {
  DEFAULT_SETTINGS, DEFAULT_UI, getDefaultStorage, loadStored, saveStored, type Persisted,
} from './persistence';
import { TIMINGS, type MotionMode, type Timing } from './timing';

/** ShoeProvider plus the optional extras of FallbackShoe. */
export type ShoeLike = ShoeProvider & {
  notice?: () => 'api' | 'local-fallback';
  abortInFlight?: () => void;
};

export interface GameOptions {
  storage?: Storage | null;
  /** Build the shoe (restoring from `snapshot` when given). Default: src/shoe createShoe. */
  createShoe: (snapshot: ShoeSnapshot | null) => Promise<ShoeLike>;
  announce?: Announce;
  /** Fixed timing (tests) or a function. Default: derived from settings and the OS reduced-motion flag. */
  timing?: Timing;
  reshufflePolicy?: ReshufflePolicy;
  rules?: RuleConfig;
  online?: () => boolean;
  /** Override the OS reduced-motion flag (tests). */
  osReduced?: boolean;
}

export type Overlay = null | 'welcome' | 'rules' | 'settings';
export type ShoePhase = 'idle' | 'shuffling' | 'ready';
export interface Notice { id: string; text: string; until: 'dismiss' | 'deal' }
export type FocusTarget = 'action' | 'deal' | 'reset';
export interface Fresh { anim: 'deal' | 'slide'; index: number }

export interface GameView {
  settings: Persisted['settings'];
  ui: Persisted['ui'];
  osReduced: boolean;
  overlay: Overlay;
  tourStep: number | null;
  /** Unwagered chips (equals round.bankroll while a round exists). */
  bankroll: number;
  chips: number[];
  bet: number;
  lastBet: number;
  round: RoundState | null;
  holeUp: boolean;
  fresh: Record<string, Fresh>;
  busy: boolean;
  slow: null | 'dealing' | 'long';
  shoe: { kind: 'api' | 'local'; remaining: number; total: number; degraded: boolean } | null;
  shoePhase: ShoePhase;
  notices: Notice[];
  /** Set when the player may read the outcome (after the dealer sequence). */
  result: ResultView | null;
  delta: number | null;
  focus: { target: FocusTarget | null; seq: number };
  cfg: RuleConfig;
}

class Cancelled extends Error {}
class DrawFailed extends Error {
  constructor(public readonly reason: ShoeError | 'engine') {
    super(`draw failed: ${reason}`);
  }
}

const sleepMs = (ms: number) => (ms > 0 ? new Promise<void>((r) => setTimeout(r, ms)) : Promise.resolve());
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

// ---------------------------------------------------------------- selectors

export function reduceEffectsOn(v: Pick<GameView, 'settings' | 'osReduced'>): boolean {
  const m = v.settings.reducedMotion;
  return m === 'on' || (m === 'system' && v.osReduced);
}
export function motionMode(v: Pick<GameView, 'settings' | 'osReduced'>): MotionMode {
  if (v.osReduced || reduceEffectsOn(v)) return 'reduced';
  return v.settings.fast ? 'fast' : 'normal';
}
export function isBettingState(v: GameView): boolean {
  return !v.busy && (v.round === null || (v.round.phase === 'settled' && v.result !== null));
}
export function isEmpty(v: GameView): boolean {
  return (v.round === null || (v.round.phase === 'settled' && v.result !== null)) && v.bankroll < v.cfg.minBet;
}

/** Reason an action is unavailable on the active hand (docs/ux/flows.md 3.3), or null when legal. */
export function actionReason(round: RoundState, action: Action, busy: boolean): string | null {
  if (busy || round.phase === 'dealing') return C.t('DIS-BUSY');
  if (round.phase === 'dealer-turn' || round.phase === 'settled') return C.t('STATUS-DEALER');
  if (round.pending > 0) return C.t('DIS-BUSY');
  const h = round.hands[round.activeHand];
  if (!h) return C.t('STATUS-DEALER');
  if (legalActions(round).includes(action)) return null;
  switch (action) {
    case 'hit':
      return C.t('DIS-HIT-ACES');
    case 'stand':
      return null;
    case 'double':
      if (h.splitAces && round.cfg.splitAcesOneCardOnly) return C.t('DIS-DOUBLE-ACES');
      if (h.cards.length !== 2) return C.t('DIS-DOUBLE-CARDS');
      return C.DIS_DOUBLE_FUNDS(h.bet - round.bankroll);
    case 'split': {
      const key = (c: Card) => (round.cfg.splitRule === 'same-rank' ? c.rank : c.rank === 'A' ? 'A' : ['10', 'J', 'Q', 'K'].includes(c.rank) ? '10' : c.rank);
      const [a, b] = h.cards;
      if (h.cards.length !== 2 || !a || !b || key(a) !== key(b)) return C.t('DIS-SPLIT-PAIR');
      if (h.splitAces && !round.cfg.resplitAces) return C.t('DIS-SPLIT-PAIR');
      if (round.hands.length >= round.cfg.maxHands) return C.t('DIS-SPLIT-MAX');
      return C.DIS_SPLIT_FUNDS(h.bet - round.bankroll);
    }
  }
}

function freshFor(prev: RoundState, next: RoundState): Record<string, Fresh> {
  const out: Record<string, Fresh> = {};
  if (prev.phase === 'dealing') {
    const h = next.hands[0];
    const order = [h?.cards[0], next.dealer.cards[0], h?.cards[1], next.dealer.cards[1]];
    order.forEach((c, i) => {
      if (c) out[c.id] = { anim: 'deal', index: i };
    });
    return out;
  }
  const seen = new Set<string>([...prev.dealer.cards, ...prev.hands.flatMap((h) => h.cards)].map((c) => c.id));
  const added = [...next.hands.flatMap((h) => h.cards), ...next.dealer.cards].filter((c) => !seen.has(c.id));
  const dealerDraw = prev.phase === 'dealer-turn';
  const burst = !dealerDraw && (added.length > 1 || next.hands.some((h) => h.status === 'doubled' && added.some((c) => h.cards.includes(c))));
  added.forEach((c, i) => {
    out[c.id] = { anim: burst ? 'deal' : 'slide', index: burst && added.length > 1 ? i : 0 };
  });
  return out;
}

// ---------------------------------------------------------------- store

export class GameStore {
  private view: GameView;
  private readonly listeners = new Set<() => void>();
  private readonly storage: Storage | null;
  private readonly cfg: RuleConfig;
  private readonly policy: ReshufflePolicy;
  private readonly say: Announce;
  private readonly fixedTiming: Timing | null;
  private readonly isOnline: () => boolean;
  private readonly opts: GameOptions;

  private shoe: ShoeLike | null = null;
  private shoePromise: Promise<ShoeLike> | null = null;
  private shoeSnapshotCache: ShoeSnapshot | null;
  private epoch = 0;
  private started = false;
  private announcedInitial = false;
  private queued: { kind: 'deal' } | { kind: 'act'; action: Action } | null = null;
  private preRoundBankroll: number | null = null;
  private noticeSeq = 0;
  private shown = new Set<string>();
  private wasDegraded = false;
  private mql: MediaQueryList | null = null;
  private initialSay: Say[] = [];

  constructor(opts: GameOptions) {
    this.opts = opts;
    this.cfg = opts.rules ?? DEFAULT_RULES;
    this.policy = opts.reshufflePolicy ?? defaultReshufflePolicy;
    this.say = opts.announce ?? (() => undefined);
    this.fixedTiming = opts.timing ?? null;
    this.isOnline = opts.online ?? (() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
    this.storage = opts.storage === undefined ? getDefaultStorage() : opts.storage;
    const os =
      opts.osReduced ??
      (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false);

    const loaded = loadStored(this.storage, this.cfg);
    const cfg = this.cfg;
    const notices: Notice[] = [];
    const addNotice = (id: string, text: string, until: Notice['until'] = 'dismiss') => notices.push({ id: `n${++this.noticeSeq}-${id}`, text, until });

    let bankroll = cfg.startingBankroll;
    let lastBet = cfg.minBet;
    let round: RoundState | null = null;
    let settings = { ...DEFAULT_SETTINGS };
    let ui = { ...DEFAULT_UI };
    let shoeSnap: ShoeSnapshot | null = null;
    let overlay: Overlay = 'welcome';

    if (loaded.kind === 'ok') {
      const d = loaded.data;
      settings = d.settings;
      ui = d.ui;
      shoeSnap = d.shoe;
      lastBet = d.lastBet;
      overlay = ui.welcomeSeen ? null : 'welcome';
      if (d.roundInvalid) {
        bankroll = d.refundBankroll;
        addNotice('interrupted', C.t('NOTICE-02'));
        this.initialSay.push({ id: 'SR-34', text: C.t('NOTICE-02') });
      } else {
        bankroll = d.bankroll;
        round = d.round;
      }
      if ((!round || round.phase === 'settled') && bankroll >= cfg.minBet) {
        addNotice('welcome-back', C.NOTICE_01(bankroll));
        this.initialSay.push({ id: 'SR-35', text: C.NOTICE_01(bankroll) });
      }
    } else if (loaded.kind === 'unavailable') {
      addNotice('storage', C.t('ERR-05'));
      this.shown.add('ERR-05');
      this.initialSay.push({ id: 'SR-37', text: C.t('ERR-05') });
    }
    this.shoeSnapshotCache = shoeSnap;

    const live = round && round.phase !== 'settled' ? round : null;
    if (live) this.preRoundBankroll = live.bankroll + live.hands.reduce((a, h) => a + h.bet, 0);
    const cap = Math.min(lastBet, cfg.maxBet, Math.floor((round ? round.bankroll : bankroll) / cfg.betUnit) * cfg.betUnit);
    const chips = cap >= cfg.minBet ? decompose(cap, cfg.chips) : [];
    const result = round && round.phase === 'settled' ? summarizeResult(round) : null;

    this.view = {
      settings,
      ui,
      osReduced: os,
      overlay,
      tourStep: null,
      bankroll: round ? round.bankroll : bankroll,
      chips,
      bet: sum(chips),
      lastBet,
      round,
      holeUp: round ? round.dealer.holeRevealed : false,
      fresh: {},
      busy: false,
      slow: null,
      shoe: null,
      shoePhase: 'idle',
      notices,
      result,
      delta: null,
      focus: { target: null, seq: 0 },
      cfg,
    };
    if (loaded.kind === 'empty' || loaded.kind === 'corrupt') this.persistQuiet();
  }

  // ------------------------------------------------------------ subscription

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getView = (): GameView => this.view;

  private commit(patch: Partial<GameView>): void {
    this.view = { ...this.view, ...patch };
    for (const l of [...this.listeners]) l();
  }

  // ------------------------------------------------------------ lifecycle

  start(): void {
    if (this.started) return;
    this.started = true;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function' && this.opts.osReduced === undefined) {
      this.mql = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.mql.addEventListener?.('change', this.onOsChange);
    }
    if (!this.announcedInitial) {
      this.announcedInitial = true;
      for (const s of this.initialSay) this.say(s.id, s.text);
    }
    void this.ensureShoe().then(
      () => undefined,
      () => undefined,
    );
    const r = this.view.round;
    if (this.view.overlay === null) this.requestFocus(r && r.phase === 'player-turn' ? 'action' : 'deal');
    if (r && r.phase !== 'settled' && (r.pending > 0 || r.phase === 'dealer-turn')) void this.resume(r);
  }

  /** Cancel in-flight work (unmount). Reversible with start(). */
  dispose(): void {
    this.started = false;
    this.epoch++;
    this.queued = null;
    this.mql?.removeEventListener?.('change', this.onOsChange);
    this.mql = null;
    try {
      this.shoe?.abortInFlight?.();
    } catch {
      /* ignore */
    }
    if (this.view.busy || this.view.slow) this.view = { ...this.view, busy: false, slow: null };
  }

  private onOsChange = (e: MediaQueryListEvent): void => this.commit({ osReduced: e.matches });

  // ------------------------------------------------------------ helpers

  private timing(): Timing {
    return this.fixedTiming ?? TIMINGS[motionMode(this.view)];
  }
  private check(ep: number): void {
    if (ep !== this.epoch) throw new Cancelled();
  }
  private async wait(ms: number, ep: number): Promise<void> {
    if (ms > 0) await sleepMs(ms);
    this.check(ep);
  }
  private sayAll(items: Say[]): void {
    for (const s of items) this.say(s.id, s.text);
  }
  private requestFocus(target: FocusTarget): void {
    this.commit({ focus: { target, seq: this.view.focus.seq + 1 } });
  }
  private addNotice(key: string, text: string, until: Notice['until'] = 'dismiss'): void {
    this.commit({ notices: [...this.view.notices, { id: `n${++this.noticeSeq}-${key}`, text, until }] });
  }
  private setBusy(b: boolean): void {
    if (this.view.busy !== b) this.commit({ busy: b });
  }

  // ------------------------------------------------------------ persistence

  private snapshotForSave(): ShoeSnapshot | null {
    try {
      if (this.shoe) this.shoeSnapshotCache = this.shoe.snapshot();
    } catch {
      /* keep the last good snapshot */
    }
    return this.shoeSnapshotCache;
  }

  private persistQuiet(): boolean {
    const v = this.view;
    const live = v.round && v.round.phase !== 'settled';
    const data: Persisted = {
      version: 1,
      cfg: this.cfg,
      bankroll: v.round ? v.round.bankroll : v.bankroll,
      lastBet: v.bet > 0 ? v.bet : v.lastBet,
      round: v.round,
      shoe: this.snapshotForSave(),
      settings: v.settings,
      ui: v.ui,
      preRoundBankroll: live ? this.preRoundBankroll : null,
    };
    return saveStored(this.storage, data);
  }

  private persist(): void {
    if (!this.persistQuiet() && !this.shown.has('ERR-05')) {
      this.shown.add('ERR-05');
      this.addNotice('storage', C.t('ERR-05'));
      this.say('SR-37', C.t('ERR-05'));
    }
  }

  // ------------------------------------------------------------ shoe

  private ensureShoe(): Promise<ShoeLike> {
    if (this.shoe) return Promise.resolve(this.shoe);
    if (!this.shoePromise) {
      this.shoePromise = this.opts.createShoe(this.shoeSnapshotCache).then((s) => {
        this.shoe = s;
        this.syncShoe();
        return s;
      });
    }
    return this.shoePromise;
  }

  /** Mirror shoe status into the view; raise the fallback / service-back notices once. */
  private syncShoe(): void {
    const s = this.shoe;
    if (!s) return;
    const st: ShoeStatus = s.status();
    this.commit({ shoe: { kind: st.kind, remaining: st.remaining, total: st.total, degraded: st.degraded } });
    const degraded = st.degraded && (s.notice ? s.notice() === 'local-fallback' : true);
    if (degraded && !this.wasDegraded && !this.shown.has('fallback')) {
      this.shown.add('fallback');
      const offline = !this.isOnline();
      const id = offline ? 'ERR-04' : 'ERR-01';
      this.addNotice('fallback', C.t(id), 'deal');
      this.say(offline ? 'SR-32' : 'SR-31', C.t(id));
    }
    if (!degraded && this.wasDegraded && !this.shown.has('back')) {
      this.shown.add('back');
      this.addNotice('back', C.t('ERR-06'), 'deal');
      this.say('SR-33', C.t('ERR-06'));
    }
    this.wasDegraded = degraded;
  }

  private async drawCards(count: number, ep: number): Promise<Card[]> {
    const done = this.startSlow(ep);
    let r: Result<Card[], ShoeError>;
    try {
      const shoe = await this.ensureShoe();
      this.check(ep);
      r = await shoe.draw(count);
    } finally {
      await done();
    }
    this.check(ep);
    this.syncShoe();
    if (!r.ok) throw new DrawFailed(r.error);
    return r.value;
  }

  /** MI-16: "Dealing..." after 300 ms, "Still dealing..." after 3 s, minimum display 400 ms. */
  private startSlow(ep: number): () => Promise<void> {
    const t = this.timing();
    let shownAt = 0;
    const t1 = setTimeout(() => {
      if (ep !== this.epoch) return;
      shownAt = Date.now();
      this.commit({ slow: 'dealing' });
      this.say('SR-28', C.t('STATUS-DEALING'));
    }, t.slowThreshold);
    const t2 = setTimeout(() => {
      if (ep !== this.epoch) return;
      if (!shownAt) shownAt = Date.now();
      this.commit({ slow: 'long' });
      this.say('SR-29', C.t('STATUS-DEALING-LONG'));
    }, t.longThreshold);
    return async () => {
      clearTimeout(t1);
      clearTimeout(t2);
      if (!shownAt) return;
      const left = t.slowMinDisplay - (Date.now() - shownAt);
      if (left > 0) await sleepMs(left);
      if (ep === this.epoch) this.commit({ slow: null });
    };
  }

  private async reshuffleShoe(ep: number): Promise<void> {
    this.commit({ shoePhase: 'shuffling' });
    this.say('SR-25', C.t('SHOE-SHUFFLING'));
    const shoe = await this.ensureShoe();
    this.check(ep);
    const [r] = await Promise.all([shoe.reshuffle(), sleepMs(this.timing().shuffle)]);
    this.check(ep);
    this.syncShoe();
    if (!r.ok) throw new DrawFailed(r.error);
    this.commit({ shoePhase: 'ready' });
    this.say('SR-26', C.t('SHOE-READY'));
    this.persist();
  }

  private needsReshuffle(): boolean {
    const s = this.shoe;
    if (!s) return false;
    const st = s.status();
    return this.policy({ remaining: st.remaining, total: st.total }, this.cfg);
  }

  // ------------------------------------------------------------ betting

  private canEditBet(): boolean {
    return isBettingState(this.view);
  }

  addChip(value: number): void {
    const v = this.view;
    if (!this.canEditBet()) {
      if (v.busy) this.say('SR-30', C.t('DIS-BUSY'));
      return;
    }
    if (!this.cfg.chips.includes(value)) return;
    if (v.bet + value > v.bankroll) return void this.say('SR-30', C.DIS_CHIP_FUNDS(value));
    if (v.bet + value > this.cfg.maxBet) return void this.say('SR-30', C.DIS_CHIP_MAX(this.cfg.maxBet));
    const chips = [...v.chips, value];
    this.commit({ chips, bet: sum(chips) });
    this.say('SR-01', `Bet ${C.fmt(sum(chips))} chips.`, { debounce: true });
    this.persist();
  }

  removeChip(): void {
    const v = this.view;
    if (!this.canEditBet() || v.chips.length === 0) return;
    const chips = v.chips.slice(0, -1);
    this.commit({ chips, bet: sum(chips) });
    this.say('SR-02', `Chip removed. Bet ${C.fmt(sum(chips))} chips.`, { debounce: true });
    this.persist();
  }

  clearBet(): void {
    if (!this.canEditBet() || this.view.chips.length === 0) return;
    this.commit({ chips: [], bet: 0 });
    this.say('SR-03', 'Bet cleared.');
    this.persist();
  }

  /** R: set the bet to the previous round's bet (lowered if the bankroll no longer covers it). */
  rebet(): void {
    const v = this.view;
    if (!this.canEditBet()) return;
    const want = Math.min(v.lastBet, this.cfg.maxBet, Math.floor(v.bankroll / this.cfg.betUnit) * this.cfg.betUnit);
    if (want < this.cfg.minBet) return void this.say('SR-30', C.DIS_CHIP_FUNDS(this.cfg.minBet));
    const chips = decompose(want, this.cfg.chips);
    this.commit({ chips, bet: want });
    this.say('SR-04', `Bet set to ${C.fmt(want)} chips.`);
    this.persist();
  }

  // ------------------------------------------------------------ round

  deal(): void {
    void this.dealAsync();
  }

  async dealAsync(opts: { silent?: boolean } = {}): Promise<void> {
    const v = this.view;
    if (v.busy) {
      this.queued = { kind: 'deal' };
      return;
    }
    if (v.round && v.round.phase !== 'settled') return;
    if (isEmpty(v)) return;
    if (v.shoePhase === 'shuffling') {
      if (!opts.silent) this.say('SR-30', C.t('DIS-DEAL-SHUFFLE'));
      return;
    }
    if (v.bet < this.cfg.minBet || v.bet > v.bankroll || v.bet > this.cfg.maxBet) {
      if (!opts.silent) this.say('SR-30', C.t('DIS-DEAL-BET'));
      return;
    }
    const nr = newRound(this.cfg, v.bankroll, v.bet);
    if (!nr.ok) {
      if (!opts.silent) this.say('SR-30', C.t('DIS-DEAL-BET'));
      return;
    }
    const ep = this.epoch;
    this.setBusy(true);
    try {
      this.preRoundBankroll = v.bankroll;
      let state = nr.value;
      this.commit({
        round: state,
        bankroll: state.bankroll,
        lastBet: v.bet,
        holeUp: false,
        fresh: {},
        result: null,
        delta: null,
        shoePhase: 'idle',
        notices: v.notices.filter((n) => n.until !== 'deal'),
      });
      this.requestFocus('action');
      this.persist();
      await this.ensureShoe();
      this.check(ep);
      if (this.needsReshuffle()) await this.reshuffleShoe(ep);
      state = await this.drawInto(state, ep);
      this.say(narrateDeal(state).id, narrateDeal(state).text);
      await this.continueRound(state, ep, true);
    } catch (e) {
      this.handleError(e, ep);
    } finally {
      this.endFlow(ep);
    }
  }

  act(action: Action): void {
    void this.actAsync(action);
  }

  async actAsync(action: Action, opts: { silent?: boolean } = {}): Promise<void> {
    const v = this.view;
    const round = v.round;
    if (v.busy) {
      this.queued = { kind: 'act', action };
      return;
    }
    if (!round || round.phase === 'settled') return;
    const reason = actionReason(round, action, false);
    if (reason !== null) {
      if (!opts.silent) this.say('SR-30', reason);
      return;
    }
    const ep = this.epoch;
    this.setBusy(true);
    try {
      const applied = apply(round, action);
      if (!applied.ok) return;
      let state = applied.value;
      this.commit({ round: state, bankroll: state.bankroll });
      this.persist();
      if (state.pending > 0 && state.phase === 'player-turn') state = await this.drawInto(state, ep);
      this.sayAll(narrateAction(action, round, state));
      await this.continueRound(state, ep, false);
    } catch (e) {
      this.handleError(e, ep);
    } finally {
      this.endFlow(ep);
    }
  }

  private endFlow(ep: number): void {
    if (ep !== this.epoch) return;
    this.setBusy(false);
    const q = this.queued;
    this.queued = null;
    if (!q) return;
    if (q.kind === 'deal') void this.dealAsync({ silent: true });
    else void this.actAsync(q.action, { silent: true });
  }

  /** Draw exactly state.pending cards and supply them. */
  private async drawInto(state: RoundState, ep: number): Promise<RoundState> {
    const cards = await this.drawCards(state.pending, ep);
    const r = supply(state, cards);
    if (!r.ok) throw new DrawFailed('engine');
    const next = r.value;
    this.commit({ round: next, bankroll: next.bankroll, fresh: { ...this.view.fresh, ...freshFor(state, next) } });
    this.persist();
    return next;
  }

  /** After a player step or the deal: wait for input, or run the reveal, dealer draws and settlement. */
  private async continueRound(start: RoundState, ep: number, fromDeal: boolean): Promise<void> {
    let state = start;
    if (state.phase === 'player-turn' && state.pending === 0) {
      this.persist();
      return;
    }
    const t = () => this.timing();
    if (state.dealer.holeRevealed && !this.view.holeUp) {
      if (fromDeal) await this.wait(t().dealFlight, ep);
      await this.wait(t().preReveal, ep);
      this.commit({ holeUp: true });
      const s = narrateReveal(state);
      this.say(s.id, s.text);
      await this.wait(t().flip, ep);
    }
    while (state.pending > 0) {
      await this.wait(t().dealerPause, ep);
      state = await this.drawInto(state, ep);
      const s = narrateDealerDraw(state);
      this.say(s.id, s.text);
    }
    if (dealerPlayed(state)) {
      const s = narrateDealerEnd(state);
      this.say(s.id, s.text);
    }
    await this.finalize(state, ep);
  }

  private async finalize(state: RoundState, ep: number): Promise<void> {
    const res = summarizeResult(state);
    const cfg = this.cfg;
    const bank = state.bankroll;
    const cap = Math.min(state.initialBet, cfg.maxBet, Math.floor(bank / cfg.betUnit) * cfg.betUnit);
    const chips = cap >= cfg.minBet ? decompose(cap, cfg.chips) : [];
    const empty = bank < cfg.minBet;
    this.preRoundBankroll = null;
    this.say(res.sr.id, res.sr.text);
    this.commit({
      round: state,
      result: res,
      delta: res.net !== 0 ? res.net : null,
      bankroll: bank,
      lastBet: state.initialBet,
      chips,
      bet: sum(chips),
    });
    if (empty) this.say('SR-36', C.t('EMPTY-01'));
    // The Deal / Reset control only exists once the flow is no longer busy, so release first, then move focus.
    // Chips stay usable while a new shoe is prepared (S1f).
    this.setBusy(false);
    this.requestFocus(empty ? 'reset' : 'deal');
    this.persist();
    if (this.needsReshuffle()) {
      try {
        await this.reshuffleShoe(ep);
      } catch (e) {
        if (e instanceof Cancelled) throw e;
        if (ep === this.epoch) this.commit({ shoePhase: 'idle' });
      }
    }
  }

  private async resume(state: RoundState): Promise<void> {
    if (this.view.busy) return;
    const ep = this.epoch;
    this.setBusy(true);
    try {
      let s = state;
      if (s.pending > 0 && s.phase !== 'dealer-turn') s = await this.drawInto(s, ep);
      await this.continueRound(s, ep, false);
    } catch (e) {
      this.handleError(e, ep);
    } finally {
      this.endFlow(ep);
    }
  }

  /** ERR-07: the round cannot continue. Return every chip wagered and go back to betting. */
  private handleError(e: unknown, ep: number): void {
    if (e instanceof Cancelled || ep !== this.epoch) return;
    const v = this.view;
    const refund = this.preRoundBankroll ?? (v.round ? v.round.bankroll + v.round.hands.reduce((a, h) => a + h.bet, 0) : v.bankroll);
    this.preRoundBankroll = null;
    const cfg = this.cfg;
    const cap = Math.min(v.lastBet, cfg.maxBet, Math.floor(refund / cfg.betUnit) * cfg.betUnit);
    const chips = cap >= cfg.minBet ? decompose(cap, cfg.chips) : [];
    this.commit({ round: null, bankroll: refund, chips, bet: sum(chips), holeUp: false, fresh: {}, result: null, delta: null, slow: null, busy: false });
    this.addNotice('error', C.t('ERR-07'));
    this.say('SR-30', C.t('ERR-07'));
    this.requestFocus('deal');
    this.persist();
    if (typeof console !== 'undefined' && !(e instanceof DrawFailed)) console.error(e);
  }

  // ------------------------------------------------------------ bankroll reset

  resetBankroll(): void {
    this.epoch++;
    this.queued = null;
    this.preRoundBankroll = null;
    const start = this.cfg.startingBankroll;
    this.commit({
      round: null,
      bankroll: start,
      chips: [this.cfg.minBet],
      bet: this.cfg.minBet,
      lastBet: this.cfg.minBet,
      holeUp: false,
      fresh: {},
      result: null,
      delta: null,
      busy: false,
      slow: null,
      shoePhase: 'idle',
      notices: this.view.notices.filter((n) => n.until !== 'deal' && !n.id.endsWith('-welcome-back')),
    });
    this.addNotice('reset', C.EMPTY_DONE(start), 'deal');
    this.say('SR-27', `Bankroll reset to ${C.fmt(start)} chips.`);
    this.requestFocus('deal');
    this.persist();
  }

  // ------------------------------------------------------------ UI state

  dismissNotice(id: string): void {
    this.commit({ notices: this.view.notices.filter((n) => n.id !== id) });
  }

  openOverlay(o: 'rules' | 'settings'): void {
    if (this.view.overlay === 'welcome') return;
    this.commit({ overlay: o, tourStep: null });
  }

  /** Close the topmost overlay. Welcome closes as "Start playing". */
  closeOverlay(): void {
    const o = this.view.overlay;
    if (!o) return;
    if (o === 'welcome') {
      this.commit({ overlay: null, ui: { ...this.view.ui, welcomeSeen: true } });
      this.requestFocus('deal');
      this.persist();
      return;
    }
    this.commit({ overlay: null });
  }

  startTour(): void {
    const ui = this.view.ui.welcomeSeen ? this.view.ui : { ...this.view.ui, welcomeSeen: true };
    this.commit({ overlay: null, tourStep: 1, ui });
    this.say('SR-41', this.tourSr(1));
    this.persist();
  }
  private tourSr(n: number): string {
    return `Tour, step ${n} of 3. ${C.t(n === 1 ? 'COACH-01' : n === 2 ? 'COACH-02' : 'COACH-03')}`;
  }
  nextTour(): void {
    const n = this.view.tourStep;
    if (n === null) return;
    if (n >= 3) return this.endTour();
    this.commit({ tourStep: n + 1 });
    this.say('SR-41', this.tourSr(n + 1));
  }
  endTour(): void {
    if (this.view.tourStep === null) return;
    this.commit({ tourStep: null, ui: { ...this.view.ui, tourSeen: true } });
    this.requestFocus('deal');
    this.persist();
  }

  dismissTip(kind: 'double' | 'split'): void {
    this.commit({ ui: { ...this.view.ui, [kind === 'double' ? 'tipDouble' : 'tipSplit']: true } });
    this.persist();
  }

  private setting(name: string, patch: Partial<Persisted['settings']>, on: boolean): void {
    this.commit({ settings: { ...this.view.settings, ...patch } });
    this.say('SR-40', `${name} ${on ? 'on' : 'off'}.`);
    this.persist();
  }
  setReduceEffects(on: boolean): void {
    this.setting(C.t('SET-REDUCE'), { reducedMotion: on ? 'on' : 'off' }, on);
  }
  setFast(on: boolean): void {
    this.setting(C.t('SET-FAST'), { fast: on }, on);
  }
  setShortcuts(on: boolean): void {
    this.setting(C.t('SET-KEYS'), { shortcuts: on }, on);
  }

  /** Announce why an aria-disabled control did nothing (SR-30). */
  explain(reason: string): void {
    this.say('SR-30', reason);
  }
}
