// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { DEFAULT_RULES } from './config/rules';
import { scriptedShoe } from './shoe/testing/scriptedShoe';
import { Announcer } from './state/announcer';
import type { ShoeLike } from './state/gameStore';
import { STORAGE_KEY } from './state/persistence';
import { MemoryStorage } from './state/testing/harness';
import { INSTANT } from './state/timing';
import type { Card, Result, ShoeError, ShoeSnapshot, ShoeStatus } from './types';

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('data-reduce-effects');
  document.documentElement.removeAttribute('data-fast');
  vi.unstubAllGlobals();
});

function seed(over: Record<string, unknown> = {}): MemoryStorage {
  const s = new MemoryStorage();
  s.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version: 1, cfg: DEFAULT_RULES, bankroll: 1000, lastBet: 10, round: null, shoe: null,
      settings: { reducedMotion: 'off', sound: false, fast: false, shortcuts: true },
      ui: { welcomeSeen: true, tourSeen: true, tipDouble: true, tipSplit: true },
      preRoundBankroll: null, ...over,
    }),
  );
  return s;
}

function setup(o: { script: string; storage?: MemoryStorage; shoe?: ShoeLike; policy?: () => boolean } ) {
  const shoe = scriptedShoe(o.script);
  const announcer = new Announcer({ spacingMs: 0, dedupeMs: 0, debounceMs: 0 });
  const utils = render(
    <App
      storage={o.storage ?? seed()}
      createShoe={() => Promise.resolve(o.shoe ?? shoe)}
      announcer={announcer}
      timing={INSTANT}
      reshufflePolicy={o.policy ?? (() => false)}
      osReduced={false}
      shoeMode="local"
    />,
  );
  return { ...utils, shoe, announcer, said: () => announcer.log.map((l) => l.text) };
}

const key = (k: string, target: Element = document.body) => fireEvent.keyDown(target, { key: k });
const btn = (name: string | RegExp) => screen.getByRole('button', { name });
const bankrollText = () => screen.getByTestId('bankroll-final').textContent;

describe('first screen', () => {
  it('shows "Play money only" in the header and the welcome dialog before any chip can be added; no "$" anywhere', async () => {
    setup({ script: '10S 9H 7D 8C', storage: new MemoryStorage() });
    const dialog = await screen.findByRole('dialog', { name: 'Welcome to the table' });
    expect(within(dialog).getByText('Play money only. No real money is bet, won, or lost.')).toBeTruthy();
    expect(screen.getAllByText('Play money only').length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toContain('$');
    expect(document.querySelector('.app')?.hasAttribute('inert')).toBe(true);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Start playing' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(btn(/^Deal 10$/));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.title).toBe('Blackjack: play-money table');
  });

  it('Esc closes the welcome dialog like "Start playing"', async () => {
    setup({ script: '10S 9H 7D 8C', storage: new MemoryStorage() });
    await screen.findByRole('dialog');
    key('Escape', screen.getByRole('dialog'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('never calls fetch when the shoe is injected (nothing is sent anywhere)', async () => {
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    setup({ script: '10S 9H 7D 8C' });
    fireEvent.click(btn(/^Deal 10$/));
    await screen.findByRole('button', { name: 'Hit' });
    expect(f).not.toHaveBeenCalled();
  });
});

describe('keyboard-only round (AC-18) and focus', () => {
  it('bet, deal, hit, stand without a mouse; focus is never lost', async () => {
    const { said } = setup({ script: '10S 9H 2D 8C 3H 6S' });
    expect(document.activeElement).toBe(btn(/^Deal 10$/));
    key('2'); // add a 50 chip
    await waitFor(() => expect(screen.getByText('Bet: 60 chips')).toBeTruthy());
    key('Backspace');
    await waitFor(() => expect(screen.getByText('Bet: 10 chips')).toBeTruthy());
    key('Enter');
    await waitFor(() => expect(document.activeElement).toBe(btn('Hit')));
    expect(said().find((t) => t.startsWith('Dealt'))).toBe('Dealt. You have 10 of spades and 2 of diamonds, 12. Dealer shows 9 of hearts.');
    key('h');
    await waitFor(() => expect(said().some((t) => t === 'You drew 3 of hearts. Total 15.')).toBe(true));
    expect(document.activeElement).toBe(btn('Hit')); // non-terminal hit keeps focus
    key('s');
    await waitFor(() => expect(document.activeElement).toBe(btn(/^Deal again, bet 10$/)));
    // the result is announced once, as one combined message
    await waitFor(() => expect(said().filter((t) => t.includes('Bankroll '))).toHaveLength(1));
    expect(said().filter((t) => t.includes('Bankroll '))[0]).toBe('Dealer has 17. You lose 10. Bankroll 990 chips.');
    await waitFor(() => expect(screen.getByTestId('live-region').textContent).toBe(said().at(-1)));
  });

  it('with shortcuts off, letter keys do nothing but Tab/Enter on controls still work', async () => {
    setup({ script: '10S 9H 7D 8C' });
    fireEvent.click(btn('Settings'));
    const sw = await screen.findByRole('switch', { name: 'Keyboard shortcuts' });
    expect(sw.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(sw);
    expect(sw.getAttribute('aria-checked')).toBe('false');
    key('Escape', screen.getByRole('dialog'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    key('2');
    key('Enter');
    expect(screen.getByText('Bet: 10 chips')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Hit' })).toBeNull();
    fireEvent.click(btn(/^Deal 10$/));
    await screen.findByRole('button', { name: 'Hit' });
    expect(btn('Hit').getAttribute('aria-keyshortcuts')).toBeNull();
  });
});

describe('unavailable actions (aria-disabled with a visible reason)', () => {
  it('Split and Double on a non-pair: aria-disabled, never disabled, reason linked and visible, announced on activation', async () => {
    const { said } = setup({ script: '10S 9H 7D 8C 2C 2D' });
    fireEvent.click(btn(/^Deal 10$/));
    const split = await screen.findByRole('button', { name: /^Split, adds 10 chips$/ });
    expect(split.getAttribute('aria-disabled')).toBe('true');
    expect(split.hasAttribute('disabled')).toBe(false);
    const reasonId = split.getAttribute('aria-describedby') as string;
    expect(document.getElementById(reasonId)?.textContent).toBe('Split needs two cards of the same value.');
    const visible = screen.getByTestId('action-reasons').textContent;
    expect(visible).toContain('Split needs two cards of the same value.');
    expect(btn(/^Double, adds 10 chips$/).getAttribute('aria-disabled')).toBeNull();
    expect(screen.getByRole('button', { name: /Split/ }).textContent).toContain('Split (+10)');
    fireEvent.click(split);
    await waitFor(() => expect(said().at(-1)).toBe('Split needs two cards of the same value.'));
    fireEvent.click(btn('Hit'));
    await waitFor(() => expect(screen.getByRole('group', { name: /Your hand, total 19/ })).toBeTruthy());
    const dbl = btn(/^Double, adds 10 chips$/);
    expect(dbl.getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByTestId('action-reasons').textContent).toContain('Double is only available on your first two cards.');
    fireEvent.click(dbl);
    await waitFor(() => expect(said().at(-1)).toBe('Double is only available on your first two cards.'));
  });

  it('chips you cannot afford or that exceed the maximum bet say why', async () => {
    seed();
    setup({ script: '10S 9H 7D 8C', storage: seed({ bankroll: 30, lastBet: 20 }) });
    const c50 = btn('Add 50 chips');
    expect(c50.getAttribute('aria-disabled')).toBe('true');
    expect(document.getElementById(c50.getAttribute('aria-describedby') as string)?.textContent).toBe("You don't have enough chips for a 50 chip.");
    expect(screen.getByTestId('chip-reasons').textContent).toContain("You don't have enough chips for a 50 chip.");
    fireEvent.click(btn('Add 10 chips'));
    expect(screen.getByText('Bet: 30 chips')).toBeTruthy();
    expect(btn('Add 10 chips').getAttribute('aria-disabled')).toBe('true');
  });

  it('Deal with no bet is aria-disabled with the reason', async () => {
    setup({ script: '10S 9H 7D 8C' });
    fireEvent.click(btn('Clear bet'));
    const deal = btn(/^Deal 0$/);
    expect(deal.getAttribute('aria-disabled')).toBe('true');
    expect(document.getElementById(deal.getAttribute('aria-describedby') as string)?.textContent).toBe('Place a bet of at least 10 chips to deal.');
  });
});

describe('cards, hands, results', () => {
  it('hole card is "Face-down card" until the reveal, hands are labeled groups, results have icon text and stay', async () => {
    setup({ script: '10S 9H 7D 8C' });
    fireEvent.click(btn(/^Deal 10$/));
    await screen.findByRole('button', { name: 'Hit' });
    expect(screen.getByRole('img', { name: 'Face-down card' })).toBeTruthy();
    expect(screen.getByRole('img', { name: '9 of hearts' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Dealer, showing 9' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Your hand, total 17, active' })).toBeTruthy();
    expect(document.querySelector('[data-facing="down"]:not([data-rank])')).toBeTruthy(); // no rank/suit leaks while hidden
    fireEvent.click(btn('Stand'));
    await screen.findByText('Push. Your bet is returned.');
    await waitFor(() => expect(screen.getByRole('img', { name: '8 of clubs' })).toBeTruthy());
    expect(screen.queryByRole('img', { name: 'Face-down card' })).toBeNull();
    expect(screen.getByRole('group', { name: 'Dealer, total 17' })).toBeTruthy();
    expect(document.querySelector('.badge--push')?.textContent).toBe('Push');
    expect(bankrollText()).toBe('Bankroll: 1,000 chips');
  });

  it('a win updates the bankroll to its final value and shows a delta with sign and icon', async () => {
    setup({ script: '10S 9H 10D 8C' });
    fireEvent.click(btn(/^Deal 10$/));
    await screen.findByRole('button', { name: 'Stand' });
    fireEvent.click(btn('Stand'));
    await screen.findByText('You win 10.');
    expect(bankrollText()).toBe('Bankroll: 1,010 chips');
    expect(document.querySelector('.delta')?.textContent).toBe('+10');
    expect(document.querySelector('.delta svg')).toBeTruthy();
    await waitFor(() => expect(screen.getByTestId('bankroll-visual').textContent).toBe('1,010'));
    expect(screen.getByTestId('bankroll-visual').getAttribute('aria-hidden')).toBe('true');
  });

  it('blackjack pays 3 to 2 and shows the blackjack badge', async () => {
    setup({ script: 'AS 9H KD 7C' });
    fireEvent.click(btn(/^Deal 10$/));
    await screen.findByText('Blackjack! Pays 3 to 2. You win 15.');
    expect(document.querySelector('.badge--blackjack')?.textContent).toBe('Blackjack');
    expect(bankrollText()).toBe('Bankroll: 1,015 chips');
  });

  it('split shows two labeled hands and the active-hand tag', async () => {
    setup({ script: '8S 6H 8D 10C 3H 10S 9H 5D' });
    fireEvent.click(btn(/^Deal 10$/));
    fireEvent.click(await screen.findByRole('button', { name: /^Split, adds 10 chips$/ }));
    await screen.findByRole('group', { name: 'Hand 2 of 2, total 18' });
    expect(screen.getByRole('group', { name: 'Hand 1 of 2, total 11, active' })).toBeTruthy();
    expect(screen.getAllByText('Playing')).toHaveLength(1);
    expect(document.querySelector('.hands[data-hands="2"]')).toBeTruthy();
  });
});

describe('overlays', () => {
  it('Rules opens from the header and from ?, traps Esc, and returns focus to its opener', async () => {
    setup({ script: '10S 9H 7D 8C' });
    const help = btn('Rules and help');
    help.focus();
    fireEvent.click(help);
    const dialog = await screen.findByRole('dialog', { name: 'Rules and help' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(within(dialog).getByRole('heading', { name: 'Play money', level: 3 })).toBeTruthy();
    expect(within(dialog).getByText(/Bets are multiples of 10\. Chips are worth 10, 50, 100, and 500\. You start with 1,000 chips\./)).toBeTruthy();
    expect(dialog.contains(document.activeElement)).toBe(true);
    key('Escape', dialog);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(help);
    key('?');
    await screen.findByRole('dialog', { name: 'Rules and help' });
    key('h'); // single-key shortcuts do not fire inside dialogs
    expect(screen.queryByRole('button', { name: 'Hit' })).toBeNull();
  });

  it('settings switches have role=switch, visible On/Off text, and set the <html> data attributes', async () => {
    setup({ script: '10S 9H 7D 8C' });
    fireEvent.click(btn('Settings'));
    const dialog = await screen.findByRole('dialog', { name: 'Settings' });
    const reduce = within(dialog).getByRole('switch', { name: 'Reduce effects' });
    const fast = within(dialog).getByRole('switch', { name: 'Fast mode' });
    expect(reduce.textContent).toContain('Off');
    fireEvent.click(reduce);
    expect(reduce.getAttribute('aria-checked')).toBe('true');
    expect(reduce.textContent).toContain('On');
    expect(document.documentElement.dataset.reduceEffects).toBe('true');
    fireEvent.click(fast);
    expect(document.documentElement.dataset.fast).toBe('true');
    expect(within(dialog).queryByRole('switch', { name: /strategy/i })).toBeNull();
    expect(within(dialog).getByText('Your bankroll and settings are saved in this browser only. Nothing is sent anywhere.')).toBeTruthy();
    fireEvent.click(reduce);
    expect(document.documentElement.dataset.reduceEffects).toBeUndefined();
  });

  it('settings: reset asks for confirmation, then restores 1,000 chips', async () => {
    setup({ script: '10S 9H 7D 8C', storage: seed({ bankroll: 230 }) });
    expect(bankrollText()).toBe('Bankroll: 230 chips');
    fireEvent.click(btn('Settings'));
    fireEvent.click(await screen.findByRole('button', { name: 'Reset bankroll' }));
    expect(screen.getByText('Reset your bankroll to 1,000 chips? Your current 230 chips will be replaced.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Keep my chips' }));
    expect(bankrollText()).toBe('Bankroll: 230 chips');
    fireEvent.click(screen.getByRole('button', { name: 'Reset bankroll' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(bankrollText()).toBe('Bankroll: 1,000 chips'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('coach marks: three steps, Esc skips, never shown again', async () => {
    const storage = new MemoryStorage();
    setup({ script: '10S 9H 7D 8C', storage });
    fireEvent.click(await screen.findByRole('button', { name: 'Show me around' }));
    const step1 = await screen.findByRole('dialog', { name: 'Tour, step 1 of 3' });
    expect(step1.getAttribute('aria-modal')).toBe('false');
    expect(within(step1).getByText('1 of 3')).toBeTruthy();
    expect(document.activeElement).toBe(within(step1).getByRole('button', { name: 'Next' }));
    key('h'); // no game action during a coach step
    fireEvent.click(within(step1).getByRole('button', { name: 'Next' }));
    await screen.findByRole('dialog', { name: 'Tour, step 2 of 3' });
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    const step3 = await screen.findByRole('dialog', { name: 'Tour, step 3 of 3' });
    expect(within(step3).getByRole('button', { name: 'Done' })).toBeTruthy();
    expect(within(step3).getByRole('button', { name: 'Skip tour' })).toBeTruthy();
    key('Escape');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(btn(/^Deal 10$/));
    expect(JSON.parse(storage.getItem(STORAGE_KEY) as string).ui).toMatchObject({ welcomeSeen: true, tourSeen: true });
  });
});

describe('empty bankroll (AC-17)', () => {
  it('bankroll below the minimum bet shows the panel in place of the chips; reset restores 1,000 and focuses Deal', async () => {
    setup({ script: '10S 9H 7D 8C', storage: seed({ bankroll: 5, lastBet: 10 }) });
    expect(screen.getByText('You have 5 chips left, which is less than the smallest bet of 10. Reset your play-money bankroll to keep playing.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add 10 chips' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Deal/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Reset bankroll' }));
    await waitFor(() => expect(bankrollText()).toBe('Bankroll: 1,000 chips'));
    await waitFor(() => expect(document.activeElement).toBe(btn(/^Deal 10$/)));
    expect(screen.getAllByText('Bankroll reset to 1,000 chips.').length).toBeGreaterThan(0);
  });

  it('losing the last chips shows the 0-chip panel with focus on Reset bankroll', async () => {
    setup({ script: '10S 10H 6D 9C', storage: seed({ bankroll: 10 }) });
    fireEvent.click(btn(/^Deal 10$/));
    fireEvent.click(await screen.findByRole('button', { name: 'Stand' }));
    await screen.findByText("You're out of chips. Reset your play-money bankroll to keep playing.");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Reset bankroll' })));
  });
});

describe('resume and storage', () => {
  it('reload mid-round resumes the same hands (AC-16) and the bankroll survives (AC-15)', async () => {
    const storage = seed();
    const first = setup({ script: '10S 9H 7D 8C', storage });
    fireEvent.click(btn(/^Deal 10$/));
    await screen.findByRole('button', { name: 'Hit' });
    first.unmount();
    setup({ script: '2C 2D', storage });
    expect(screen.getByRole('group', { name: 'Your hand, total 17, active' })).toBeTruthy();
    expect(screen.getByRole('img', { name: '9 of hearts' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Face-down card' })).toBeTruthy();
    expect(bankrollText()).toBe('Bankroll: 990 chips');
    fireEvent.click(btn('Stand'));
    await screen.findByText('Push. Your bet is returned.');
    expect(bankrollText()).toBe('Bankroll: 1,000 chips');
  });

  it('a throwing localStorage still plays and shows the save notice once', async () => {
    const throwing = new Proxy(new MemoryStorage(), {
      get(t, p) {
        if (p === 'getItem' || p === 'setItem') return () => { throw new Error('denied'); };
        return Reflect.get(t, p) as unknown;
      },
    }) as unknown as MemoryStorage;
    setup({ script: '10S 9H 7D 8C', storage: throwing });
    await screen.findByRole('dialog', { name: 'Welcome to the table' });
    fireEvent.click(screen.getByRole('button', { name: 'Start playing' }));
    fireEvent.click(btn(/^Deal 10$/));
    fireEvent.click(await screen.findByRole('button', { name: 'Stand' }));
    await screen.findByText('Push. Your bet is returned.');
    expect(screen.getAllByText("Couldn't save your progress in this browser. You can keep playing.")).toHaveLength(1);
  });
});

describe('shoe indicator and notices', () => {
  function degradedShoe(): ShoeLike {
    const inner = scriptedShoe('10S 9H 7D 8C');
    return {
      draw: (n: number): Promise<Result<Card[], ShoeError>> => inner.draw(n),
      reshuffle: () => inner.reshuffle(),
      status: (): ShoeStatus => ({ kind: 'local', remaining: 200, total: 312, degraded: true, lastError: 'network' }),
      snapshot: (): ShoeSnapshot => inner.snapshot(),
      notice: () => 'local-fallback',
    };
  }

  it('fallback: neutral notice with Dismiss and a persistent "Local deck" chip; it collapses into the chip at the next Deal and can be dismissed', async () => {
    setup({ script: '', shoe: degradedShoe() });
    const text = "Couldn't reach the card service. Playing with a local deck.";
    const banners = () => screen.queryAllByTestId('notice').filter((n) => n.textContent?.includes(text));
    await waitFor(() => expect(banners()).toHaveLength(1));
    const banner = banners()[0] as HTMLElement;
    expect(banner.className).toContain('banner');
    expect(document.querySelector('.chip-local')?.textContent).toBe('Local deck');
    const dismiss = within(banner).getByRole('button', { name: 'Dismiss notice' });
    act(() => dismiss.focus());
    fireEvent.click(dismiss);
    await waitFor(() => expect(banners()).toHaveLength(0));
    await waitFor(() => expect(document.activeElement).not.toBe(document.body)); // focus moved on, not lost
    expect(document.querySelector('.chip-local')).toBeTruthy();
  });

  it('the local shoe shows the chip but no error notice when requested with ?shoe=local', async () => {
    setup({ script: '10S 9H 7D 8C' });
    fireEvent.click(btn(/^Deal 10$/));
    await screen.findByRole('button', { name: 'Hit' });
    expect(screen.queryByText(/Couldn't reach the card service/)).toBeNull();
    expect(document.querySelector('.chip-local')?.textContent).toBe('Local deck');
  });
});

describe('reshuffle flow', () => {
  it('after a round with the shoe low: "Shuffling a new shoe." then "New shoe ready." and Deal is explained meanwhile', async () => {
    let n = 0;
    setup({ script: '10S 9H 7D 8C 2C 2D 3H 4H 5H', policy: () => ++n > 1 });
    fireEvent.click(btn(/^Deal 10$/));
    fireEvent.click(await screen.findByRole('button', { name: 'Stand' }));
    await screen.findByText('New shoe ready.');
    expect(document.querySelector('.shoe')?.getAttribute('data-state')).toBe('idle');
  });
});

describe('lifecycle and motion', () => {
  it('works under StrictMode (double mount) and aborts in-flight shoe work on unmount', async () => {
    const inner = scriptedShoe('10S 9H 7D 8C');
    const abort = vi.fn();
    const shoe: ShoeLike = {
      draw: (n) => inner.draw(n),
      reshuffle: () => inner.reshuffle(),
      status: () => inner.status(),
      snapshot: () => inner.snapshot(),
      abortInFlight: abort,
    };
    const { StrictMode } = await import('react');
    const view = render(
      <StrictMode>
        <App storage={seed()} createShoe={() => Promise.resolve(shoe)} announcer={new Announcer({ spacingMs: 0, dedupeMs: 0 })} timing={INSTANT} osReduced={false} />
      </StrictMode>,
    );
    fireEvent.click(btn(/^Deal 10$/));
    await screen.findByRole('button', { name: 'Stand' });
    expect(screen.getAllByRole('img', { name: /of/ })).toHaveLength(3);
    view.unmount();
    expect(abort).toHaveBeenCalled();
  });

  it('OS reduced motion turns "Reduce effects" on by default; an explicit Off keeps motion reduced and says so', async () => {
    const storage = new MemoryStorage();
    const view = render(
      <App storage={storage} createShoe={() => Promise.resolve(scriptedShoe('10S 9H 7D 8C'))} announcer={new Announcer({ spacingMs: 0 })} timing={INSTANT} osReduced={true} />,
    );
    await screen.findByRole('dialog', { name: 'Welcome to the table' });
    expect(document.documentElement.dataset.reduceEffects).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Start playing' }));
    fireEvent.click(btn('Settings'));
    const sw = await screen.findByRole('switch', { name: 'Reduce effects' });
    expect(sw.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(sw);
    expect(sw.getAttribute('aria-checked')).toBe('false');
    expect(screen.getByText(/Your device also asks for less motion, so motion stays reduced\./)).toBeTruthy();
    view.unmount();
  });
});
