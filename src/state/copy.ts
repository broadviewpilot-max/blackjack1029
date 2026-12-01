/**
 * Visible strings, keyed by the IDs in docs/microcopy.md. Do not invent copy here.
 * Strings marked MISSING are not in the microcopy doc; they are listed in the hand-off
 * so the UX Designer can add or replace them.
 */
const nf = new Intl.NumberFormat('en-US');
export const fmt = (n: number): string => nf.format(n);

export const COPY = {
  'PM-01': 'Play money only',
  'PM-02': 'Play money only. No real money is bet, won, or lost.',
  'PM-03': "Chips in this game are play money. They have no cash value and can't be bought, sold, or withdrawn.",
  'PM-04': 'Blackjack: play-money table',
  'WEL-01': 'Welcome to the table',
  'WEL-02': 'Beat the dealer by getting closer to 21 without going over.',
  'WEL-04': 'Start playing',
  'WEL-05': 'Show me around',
  'COACH-01': 'Pick chips to set your bet, then press Deal.',
  'COACH-02': "On your turn you can Hit, Stand, Double, or Split. Options you can't use say why.",
  'COACH-03': 'Your total shows under your cards. Closest to 21 without going over wins.',
  'COACH-NEXT': 'Next',
  'COACH-DONE': 'Done',
  'COACH-SKIP': 'Skip tour',
  'HELP-TIP-DOUBLE': 'Double: add a bet equal to your current bet, take one more card, and your turn ends.',
  'HELP-TIP-SPLIT': 'Split: your matching cards become two hands, each with its own bet.',
  'HELP-GOTIT': 'Got it',
  'NAV-HELP': 'Rules and help',
  'NAV-SETTINGS': 'Settings',
  'NAV-SKIP': 'Skip to table',
  'NAV-CLOSE': 'Close',
  'BET-REMOVE': 'Remove last chip',
  'BET-CLEAR': 'Clear bet',
  'ACT-HIT': 'Hit',
  'ACT-STAND': 'Stand',
  'DIS-HIT-ACES': 'Split aces get one card each.',
  'DIS-DOUBLE-CARDS': 'Double is only available on your first two cards.',
  'DIS-DOUBLE-ACES': "Split aces get one card each, so you can't double.",
  'DIS-SPLIT-PAIR': 'Split needs two cards of the same value.',
  'DIS-SPLIT-MAX': 'You can have up to 4 hands.',
  'DIS-DEAL-BET': 'Place a bet of at least 10 chips to deal.',
  'DIS-DEAL-SHUFFLE': 'Shuffling a new shoe. Deal will be ready in a moment.',
  'DIS-BUSY': 'Dealing...',
  'STATUS-DEALER': 'Dealer is playing.',
  'STATUS-DEALING': 'Dealing...',
  'STATUS-DEALING-LONG': 'Still dealing...',
  'HAND-DEALER': 'Dealer',
  'HAND-YOU': 'Your hand',
  'HAND-ACTIVE': 'Playing',
  'HAND-FACEDOWN': 'Face-down card',
  'TAG-DOUBLED': 'Doubled',
  'TAG-21': '21',
  'SHOE-LOCAL': 'Local deck',
  'RES-PUSH': 'Push. Your bet is returned.',
  'RES-BJ-PUSH': 'Both have blackjack. Push. Your bet is returned.',
  'SHOE-SHUFFLING': 'Shuffling a new shoe.',
  'SHOE-READY': 'New shoe ready.',
  'ERR-01': "Couldn't reach the card service. Playing with a local deck.",
  'ERR-03': 'That deck expired. Starting a fresh shoe.',
  'ERR-04': "You're offline. Playing with a local deck.",
  'ERR-05': "Couldn't save your progress in this browser. You can keep playing.",
  'ERR-06': 'Card service is back. New shoe from the service.',
  'ERR-07': 'Something went wrong. Your bet is safe. Press Deal to start a new round.',
  'NOTICE-02': 'Your last round was interrupted. Your bet was returned.',
  'NOTICE-DISMISS': 'Dismiss',
  'EMPTY-01': "You're out of chips. Reset your play-money bankroll to keep playing.",
  'EMPTY-02': 'Reset bankroll',
  'HELP-TITLE': 'Rules and help',
  'RULES-GOAL-H': 'Goal',
  'RULES-GOAL': "Get a hand total closer to 21 than the dealer's, without going over 21. Going over is a bust and loses.",
  'RULES-VALUES-H': 'Card values',
  'RULES-VALUES':
    'Cards 2 to 10 count their number. Jack, queen, and king count 10. An ace counts 1 or 11, whichever is better for the hand. A hand with an ace counted as 11 is "soft".',
  'RULES-OPTIONS-H': 'Your options',
  'RULES-HIT': 'Hit: take another card.',
  'RULES-STAND': 'Stand: keep your hand and end your turn.',
  'RULES-DOUBLE':
    'Double: on the first two cards of any hand, double your bet, take exactly one more card, and your turn ends. You can also double after a split.',
  'RULES-SPLIT':
    'Split: if your first two cards have the same value, split them into two hands. The second hand gets a bet equal to the first. You can split up to 3 times, for 4 hands in total.',
  'RULES-ACES':
    "Split aces get one card each, and you can't hit or double them. A 21 after a split counts as 21, not blackjack.",
  'RULES-NONE': 'Insurance and surrender are not offered.',
  'RULES-DEALER-H': 'The dealer',
  'RULES-DEALER':
    'The dealer draws until reaching 17 or more and stands on all 17s, including soft 17. If the dealer has blackjack, the round ends right away.',
  'RULES-PAY-H': 'Payouts',
  'RULES-PAY':
    'A win pays 1 to 1. Blackjack (an ace and a 10-value card as your first two cards) pays 3 to 2. A tie is a push: your bet is returned.',
  'RULES-BETS-H': 'Bets and chips',
  'RULES-SHOE-H': 'The shoe',
  'RULES-SHOE': 'The game uses 6 decks. When 25% or less of the cards remain, a new shuffled shoe is used for the next round.',
  'RULES-KEYS-H': 'Keyboard shortcuts',
  'RULES-KEYS':
    '1, 2, 3, 4: add a 10, 50, 100, or 500 chip. Backspace: remove last chip. C: clear bet. R: repeat last bet. Enter: deal. H: hit. S: stand. D: double. P: split. ?: this help. Comma: settings. Esc: close. You can turn shortcuts off in Settings.',
  'RULES-PLAY-H': 'Play money',
  'RULES-STORAGE': 'Your bankroll and settings are saved in this browser only.',
  'RULES-TOUR': 'Replay tour',
  'SET-TITLE': 'Settings',
  'SET-REDUCE': 'Reduce effects',
  'SET-REDUCE-HELP': 'Turns off blur, glow, and most motion.',
  'SET-REDUCE-OS': 'Your device also asks for less motion, so motion stays reduced.',
  'SET-FAST': 'Fast mode',
  'SET-FAST-HELP': 'Shorter animations. Cards still show in order.',
  'SET-KEYS': 'Keyboard shortcuts',
  'SET-KEYS-HELP': 'Single-key shortcuts such as H, S, D, and P. Tab and Enter always work.',
  'SET-ON': 'On',
  'SET-OFF': 'Off',
  'SET-RESET': 'Reset bankroll',
  'SET-RESET-YES': 'Reset',
  'SET-RESET-NO': 'Keep my chips',
  'SET-TOUR': 'Replay tour',
  'SET-STORAGE': 'Your bankroll and settings are saved in this browser only. Nothing is sent anywhere.',
  'SET-CLOSE': 'Close',
  // ---- MISSING from docs/microcopy.md (reported in the hand-off) ----
  'MISSING-BRAND': 'Blackjack',
  'MISSING-BANKROLL-LABEL': 'Bankroll',
  'MISSING-CHIPS-UNIT': 'chips',
  'MISSING-BET-PLACEHOLDER': 'Place your bet',
  'MISSING-BADGE-WIN': 'Win',
  'MISSING-BADGE-LOSE': 'Lose',
  'MISSING-BADGE-PUSH': 'Push',
  'MISSING-BADGE-BLACKJACK': 'Blackjack',
  'MISSING-SHOE-LABEL': 'Shoe',
  'MISSING-LIVE-PLAYING': 'Playing',
  'MISSING-DEALER-SHOWING': 'showing',
  'MISSING-CLEAR-RESULT': 'Result',
  'MISSING-TOUR-TITLE': 'Tour',
} as const;

export type CopyId = keyof typeof COPY;
export const t = (id: CopyId): string => COPY[id];

// ---- Strings with placeholders ----
export const PM05 = (amount: number) => `Bankroll: ${fmt(amount)} chips`;
export const WEL03 = (amount: number) => `You start with ${fmt(amount)} chips. Rules are one tap away.`;
export const COACH_STEP = (n: number, total: number) => `${n} of ${total}`;
export const COACH_NAME = (n: number, total: number) => `Tour, step ${n} of ${total}`;
export const BET_LABEL = (amount: number) => `Bet: ${fmt(amount)} chips`;
export const BET_CHIP = (value: number) => `Add ${fmt(value)} chips`;
export const BET_SPOT_REMOVE = (bet: number) => `Bet: ${fmt(bet)} chips. Remove last chip.`;
export const DEAL_LABEL = (bet: number) => `Deal ${fmt(bet)}`;
export const DEAL_AGAIN = (bet: number) => `Deal again ${fmt(bet)}`;
export const DEAL_AGAIN_NAME = (bet: number) => `Deal again, bet ${fmt(bet)}`;
export const ACT_DOUBLE = (amount: number) => `Double (+${fmt(amount)})`;
export const ACT_DOUBLE_NAME = (amount: number) => `Double, adds ${fmt(amount)} chips`;
export const ACT_SPLIT = (amount: number) => `Split (+${fmt(amount)})`;
export const ACT_SPLIT_NAME = (amount: number) => `Split, adds ${fmt(amount)} chips`;
export const DIS_DOUBLE_FUNDS = (amount: number) => `You need ${fmt(amount)} more chips to double.`;
export const DIS_SPLIT_FUNDS = (amount: number) => `You need ${fmt(amount)} more chips to split.`;
export const DIS_CHIP_FUNDS = (value: number) => `You don't have enough chips for a ${fmt(value)} chip.`;
/** MISSING: no microcopy string exists for the maximum bet. */
export const DIS_CHIP_MAX = (max: number) => `Bets are limited to ${fmt(max)} chips.`;
export const HAND_N = (n: number, total: number) => `Hand ${n} of ${total}`;
export const TAG_STAND = (total: number) => `Stand ${total}`;
export const TAG_BUST = (total: number) => `Bust ${total}`;
export const HAND_SHOWING = (total: string) => `Showing ${total}`;
export const HAND_SOFT = (total: number) => `Soft ${total}`;
export const RES_WIN = (a: number) => `You win ${fmt(a)}.`;
export const RES_WIN_DBUST = (dealer: number, a: number) => `Dealer busts at ${dealer}. You win ${fmt(a)}.`;
export const RES_LOSE = (dealer: number, a: number) => `Dealer has ${dealer}. You lose ${fmt(a)}.`;
export const RES_BUST = (total: number, a: number) => `Bust at ${total}. You lose ${fmt(a)}.`;
export const RES_BJ = (a: number) => `Blackjack! Pays 3 to 2. You win ${fmt(a)}.`;
export const RES_DLR_BJ = (a: number) => `Dealer has blackjack. You lose ${fmt(a)}.`;
export const RES_HAND = (n: number, outcome: string) => `Hand ${n}: ${outcome}`;
export const RES_NET_WIN = (a: number) => `Net: you win ${fmt(a)} this round.`;
export const RES_NET_LOSE = (a: number) => `Net: you lose ${fmt(a)} this round.`;
export const RES_NET_EVEN = 'Net: even this round.';
export const RES_DELTA = (net: number) => (net > 0 ? `+${fmt(net)}` : `-${fmt(Math.abs(net))}`);
export const NOTICE_01 = (amount: number) => `Welcome back. Your bankroll is ${fmt(amount)} chips.`;
export const EMPTY_03 = (amount: number, min: number) =>
  `You have ${fmt(amount)} chips left, which is less than the smallest bet of ${fmt(min)}. Reset your play-money bankroll to keep playing.`;
export const EMPTY_DONE = (amount: number) => `Bankroll reset to ${fmt(amount)} chips.`;
export const RULES_BETS = (chips: readonly number[], start: number, unit: number) =>
  `Bets are multiples of ${unit}. Chips are worth ${chips
    .slice(0, -1)
    .map(fmt)
    .join(', ')}, and ${fmt(chips[chips.length - 1] ?? 0)}. You start with ${fmt(start)} chips.`;
export const SET_RESET_HELP = (amount: number) => `Sets your play-money bankroll back to ${fmt(amount)} chips.`;
export const SET_RESET_CONFIRM = (amount: number, current: number) =>
  `Reset your bankroll to ${fmt(amount)} chips? Your current ${fmt(current)} chips will be replaced.`;
