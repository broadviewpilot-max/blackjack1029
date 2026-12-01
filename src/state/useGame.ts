import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { createShoe } from '../shoe';
import type { ShoeSnapshot } from '../types';
import { Announcer, type Announce } from './announcer';
import { GameStore, type GameOptions, type GameView, type ShoeLike } from './gameStore';

export interface UseGameOptions extends Partial<Omit<GameOptions, 'createShoe'>> {
  /** Inject the live-region queue (tests use zero spacing). */
  announcer?: Announcer;
  /** `?shoe=local` skips the network entirely (dev and tests). */
  shoeMode?: 'api' | 'local';
  createShoe?: GameOptions['createShoe'];
}

export interface Game {
  store: GameStore;
  view: GameView;
  announcer: Announcer | null;
}

/** Read `?shoe=local` from a URL search string. */
export function shoeModeFromSearch(search: string): 'api' | 'local' {
  try {
    return new URLSearchParams(search).get('shoe') === 'local' ? 'local' : 'api';
  } catch {
    return 'api';
  }
}

export function useGame(options: UseGameOptions = {}): Game {
  const { announcer, store } = useMemo(() => {
    const own = options.announcer ?? (options.announce ? null : new Announcer());
    const announce: Announce = options.announce ?? (own as Announcer).say;
    const make =
      options.createShoe ??
      ((snap: ShoeSnapshot | null): Promise<ShoeLike> => createShoe({ mode: options.shoeMode ?? 'api' }, snap));
    const { shoeMode: _m, createShoe: _c, announcer: _a, ...rest } = options;
    void _m;
    void _c;
    void _a;
    return { announcer: own, store: new GameStore({ ...rest, announce, createShoe: make }) };
    // The store is created once per mount; options are read at creation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    store.start();
    return () => store.dispose();
  }, [store]);

  const view = useSyncExternalStore(store.subscribe, store.getView, store.getView);
  return { store, view, announcer };
}
