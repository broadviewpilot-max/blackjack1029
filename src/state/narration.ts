/** Live-region strings (docs/ux/accessibility.md section 6) and result text (docs/microcopy.md section 7). */
import { handValue } from '../engine';
import type { Action, HandResult, RoundState } from '../types';
import * as C from './copy';
import { cardName, listAnd, totalSpeech, valueOfHand } from './format';

const label = (s: RoundState, i: number) => (s.hands.length > 1 ? `Hand ${i + 1}. ` : '');
const lastCard = (s: RoundState, i: number) => {
  const cs = s.hands[i]?.cards ?? [];
  return cs[cs.length - 1];
};

export interface Say {
  id: string;
  text: string;
}

/** SR-10 / SR-10b, from the state right after the 4 deal cards were supplied. */
export function narrateDeal(s: RoundState): Say {
  const hand = s.hands[0];
  const up = s.dealer.cards[0];
  if (!hand || !up) return { id: 'SR-10', text: 'Dealt.' };
  const [c1, c2] = hand.cards;
  const v = valueOfHand(hand);
  const names = c1 && c2 ? `${cardName(c1)} and ${cardName(c2)}` : '';
  if (v.blackjack) return { id: 'SR-10b', text: `Dealt. You have ${names}: blackjack. Dealer shows ${cardName(up)}.` };
  return { id: 'SR-10', text: `Dealt. You have ${names}, ${totalSpeech(v)}. Dealer shows ${cardName(up)}.` };
}

/** Messages for one player action, given the state before and after the action (and its drawn card). */
export function narrateAction(action: Action, before: RoundState, after: RoundState): Say[] {
  const out: Say[] = [];
  const i = before.activeHand;
  const hand = after.hands[i];
  if (!hand) return out;
  const v = valueOfHand(hand);
  const card = lastCard(after, i);
  if (action === 'hit' && card) {
    if (v.bust) {
      out.push({ id: 'SR-11', text: `You drew ${cardName(card)}. ${label(after, i)}Total ${v.total}.` });
      out.push({ id: 'SR-17c', text: `Bust at ${v.total}.` });
    } else if (v.total === 21) out.push({ id: 'SR-11b', text: `You drew ${cardName(card)}. 21. Standing.` });
    else out.push({ id: 'SR-11', text: `You drew ${cardName(card)}. ${label(after, i)}Total ${totalSpeech(v)}.` });
  } else if (action === 'stand') {
    out.push({ id: 'SR-12', text: `${label(after, i)}You stand on ${totalSpeech(v)}.` });
  } else if (action === 'double' && card) {
    if (v.bust) out.push({ id: 'SR-13b', text: `Doubled. You drew ${cardName(card)}. Bust at ${v.total}.` });
    else out.push({ id: 'SR-13', text: `Doubled. Bet is now ${C.fmt(hand.bet)} chips. You drew ${cardName(card)}. Total ${totalSpeech(v)}.` });
  } else if (action === 'split') {
    const parts = [i, i + 1].map((n) => {
      const h = after.hands[n];
      if (!h) return '';
      return `Hand ${n + 1}: ${listAnd(h.cards.map(cardName))}, total ${totalSpeech(valueOfHand(h))}.`;
    });
    const aces = hand.splitAces && after.cfg.splitAcesOneCardOnly ? ' Aces get one card each.' : '';
    out.push({ id: 'SR-20', text: `Split. ${parts.join(' ')}${aces}` });
  }
  // A different hand is now being played (or the first hand after a split).
  if (after.phase === 'player-turn' && after.pending === 0 && after.hands.length > 1 && (after.activeHand !== i || action === 'split')) {
    out.push({ id: 'SR-21', text: `Playing hand ${after.activeHand + 1} of ${after.hands.length}.` });
  }
  return out;
}

export const narrateReveal = (s: RoundState): Say => {
  const hole = s.dealer.cards[1];
  const dv = handValue(s.dealer.cards);
  if (!hole) return { id: 'SR-14', text: 'Dealer reveals a card.' };
  if (dv.blackjack) return { id: 'SR-16b', text: `Dealer reveals ${cardName(hole)}. Dealer has blackjack.` };
  return { id: 'SR-14', text: `Dealer reveals ${cardName(hole)}. Dealer has ${totalSpeech(dv)}.` };
};

export const narrateDealerDraw = (s: RoundState): Say => {
  const c = s.dealer.cards[s.dealer.cards.length - 1];
  const dv = handValue(s.dealer.cards);
  return { id: 'SR-15', text: `Dealer draws ${c ? cardName(c) : 'a card'}. Dealer has ${totalSpeech(dv)}.` };
};

export const narrateDealerEnd = (s: RoundState): Say => {
  const dv = handValue(s.dealer.cards);
  return dv.bust
    ? { id: 'SR-16', text: `Dealer busts at ${dv.total}.` }
    : { id: 'SR-16', text: `Dealer stands on ${dv.total}.` };
};

/** True when the dealer actually played (drew or stood) rather than the round ending on blackjack or all busts. */
export function dealerPlayed(s: RoundState): boolean {
  const dv = handValue(s.dealer.cards);
  if (dv.blackjack) return false;
  return s.hands.some((h) => h.status !== 'busted' && h.status !== 'blackjack');
}

// ---------------------------------------------------------------- results

export interface HandOutcomeView {
  /** Badge text: "Win", "Lose", "Push", "Bust 25", "Blackjack". */
  badge: string;
  /** "win 10", "lose 10", "push", "bust" (RES-HAND `{outcome}`). */
  phrase: string;
}

export interface ResultView {
  /** Visible banner sentence(s). Single hand: the RES-* sentence. Several: the net line. */
  banner: string;
  /** Per-hand lines (RES-HAND), only when more than one hand. */
  lines: string[];
  perHand: HandOutcomeView[];
  /** Net chips for the round (sum of hand nets). */
  net: number;
  /** One combined live-region message (SR-17..19). */
  sr: Say;
}

const amountOf = (r: HandResult): number => Math.abs(r.net);

export function summarizeResult(s: RoundState): ResultView {
  const results = s.results ?? [];
  const dv = handValue(s.dealer.cards);
  const net = results.reduce((a, r) => a + r.net, 0);
  const perHand: HandOutcomeView[] = results.map((r, i) => {
    const total = s.hands[i] ? valueOfHand(s.hands[i] as RoundState['hands'][number]).total : 0;
    switch (r.outcome) {
      case 'blackjack': return { badge: C.t('MISSING-BADGE-BLACKJACK'), phrase: `win ${C.fmt(amountOf(r))}` };
      case 'win': return { badge: C.t('MISSING-BADGE-WIN'), phrase: `win ${C.fmt(amountOf(r))}` };
      case 'push': return { badge: C.t('MISSING-BADGE-PUSH'), phrase: 'push' };
      case 'bust': return { badge: C.TAG_BUST(total), phrase: 'bust' };
      default: return { badge: C.t('MISSING-BADGE-LOSE'), phrase: `lose ${C.fmt(amountOf(r))}` };
    }
  });
  const bank = C.fmt(s.bankroll);

  if (results.length <= 1) {
    const r = results[0];
    const h = s.hands[0];
    const total = h ? valueOfHand(h).total : 0;
    const a = r ? amountOf(r) : 0;
    const dealerBJ = dv.blackjack;
    if (!r) return { banner: '', lines: [], perHand, net, sr: { id: 'SR-17', text: '' } };
    switch (r.outcome) {
      case 'blackjack':
        return { banner: C.RES_BJ(a), lines: [], perHand, net, sr: { id: 'SR-17b', text: `Blackjack. Pays 3 to 2. You win ${C.fmt(a)}. Bankroll ${bank} chips.` } };
      case 'win':
        return dv.bust
          ? { banner: C.RES_WIN_DBUST(dv.total, a), lines: [], perHand, net, sr: { id: 'SR-17d', text: `Dealer busts at ${dv.total}. You win ${C.fmt(a)}. Bankroll ${bank} chips.` } }
          : { banner: C.RES_WIN(a), lines: [], perHand, net, sr: { id: 'SR-17', text: `You win ${C.fmt(a)}. Bankroll ${bank} chips.` } };
      case 'push': {
        const both = dealerBJ && h ? valueOfHand(h).blackjack : false;
        return {
          banner: both ? C.t('RES-BJ-PUSH') : C.t('RES-PUSH'),
          lines: [], perHand, net,
          sr: { id: 'SR-17', text: `Push. Your bet is returned. Bankroll ${bank} chips.` },
        };
      }
      case 'bust':
        return { banner: C.RES_BUST(total, a), lines: [], perHand, net, sr: { id: 'SR-17', text: `Dealer has ${dv.total}. You lose ${C.fmt(a)}. Bankroll ${bank} chips.` } };
      default:
        return dealerBJ
          ? { banner: C.RES_DLR_BJ(a), lines: [], perHand, net, sr: { id: 'SR-19', text: `Dealer has blackjack. You lose ${C.fmt(a)}. Bankroll ${bank} chips.` } }
          : { banner: C.RES_LOSE(dv.total, a), lines: [], perHand, net, sr: { id: 'SR-17', text: `Dealer has ${dv.total}. You lose ${C.fmt(a)}. Bankroll ${bank} chips.` } };
    }
  }

  const lines = perHand.map((p, i) => C.RES_HAND(i + 1, p.phrase));
  const netPhrase = net > 0 ? `you win ${C.fmt(net)}` : net < 0 ? `you lose ${C.fmt(-net)}` : 'even';
  const banner = net > 0 ? C.RES_NET_WIN(net) : net < 0 ? C.RES_NET_LOSE(-net) : C.RES_NET_EVEN;
  return {
    banner,
    lines,
    perHand,
    net,
    sr: { id: 'SR-18', text: `${lines.map((l) => `${l}.`).join(' ')} Net: ${netPhrase}. Bankroll ${bank} chips.` },
  };
}
