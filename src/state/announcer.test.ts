import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Announcer } from './announcer';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Announcer (live-region queue)', () => {
  it('speaks the first message at once and queues the rest at least 300 ms apart, in order', async () => {
    const a = new Announcer();
    const spoken: string[] = [];
    a.subscribe((t) => spoken.push(t));
    a.say('SR-10', 'one');
    a.say('SR-11', 'two');
    a.say('SR-12', 'three');
    expect(spoken).toEqual(['one']);
    await vi.advanceTimersByTimeAsync(299);
    expect(spoken).toEqual(['one']);
    await vi.advanceTimersByTimeAsync(1);
    expect(spoken).toEqual(['one', 'two']);
    await vi.advanceTimersByTimeAsync(300);
    expect(spoken).toEqual(['one', 'two', 'three']);
  });

  it('drops the same message within 1 s but never drops a different queued one', async () => {
    const a = new Announcer();
    a.say('SR-15', 'Dealer draws 5.');
    a.say('SR-15', 'Dealer draws 5.');
    a.say('SR-15', 'Dealer draws 6.');
    await vi.advanceTimersByTimeAsync(2000);
    expect(a.log.map((l) => l.text)).toEqual(['Dealer draws 5.', 'Dealer draws 6.']);
    a.say('SR-15', 'Dealer draws 5.'); // more than 1 s later: allowed again
    await vi.advanceTimersByTimeAsync(10);
    expect(a.log).toHaveLength(3);
  });

  it('debounces chip messages by 400 ms and speaks only the last', async () => {
    const a = new Announcer();
    a.say('SR-01', 'Bet 10 chips.', { debounce: true });
    await vi.advanceTimersByTimeAsync(200);
    a.say('SR-01', 'Bet 60 chips.', { debounce: true });
    await vi.advanceTimersByTimeAsync(200);
    a.say('SR-01', 'Bet 160 chips.', { debounce: true });
    await vi.advanceTimersByTimeAsync(399);
    expect(a.log).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(a.log.map((l) => l.text)).toEqual(['Bet 160 chips.']);
  });

  it('keeps order when a normal message follows a pending chip message', async () => {
    const a = new Announcer();
    a.say('SR-01', 'Bet 20 chips.', { debounce: true });
    a.say('SR-10', 'Dealt.');
    await vi.advanceTimersByTimeAsync(1000);
    expect(a.log.map((l) => l.text)).toEqual(['Bet 20 chips.', 'Dealt.']);
  });
});
