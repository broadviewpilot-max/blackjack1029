import { ScriptedShoe, scriptedShoe } from '../../shoe/testing/scriptedShoe';
import type { ReshufflePolicy } from '../../types';
import { GameStore, type GameOptions, type ShoeLike } from '../gameStore';
import { INSTANT, type Timing } from '../timing';

export class MemoryStorage implements Storage {
  private m = new Map<string, string>();
  [name: string]: unknown;
  get length(): number { return this.m.size; }
  clear(): void { this.m.clear(); }
  getItem(k: string): string | null { return this.m.get(k) ?? null; }
  key(i: number): string | null { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string): void { this.m.delete(k); }
  setItem(k: string, v: string): void { this.m.set(k, String(v)); }
}

/** Storage whose every call throws (private mode, blocked cookies). */
export class ThrowingStorage extends MemoryStorage {
  getItem(): string | null { throw new Error('denied'); }
  setItem(): void { throw new Error('quota'); }
}

export interface Said { id: string; text: string }

export interface Harness {
  store: GameStore;
  shoe: ScriptedShoe;
  said: Said[];
  storage: MemoryStorage;
}

export interface HarnessOptions {
  script: string;
  afterReshuffle?: string;
  storage?: MemoryStorage | null;
  policy?: ReshufflePolicy;
  timing?: Timing;
  shoe?: ShoeLike;
  extra?: Partial<GameOptions>;
}

/** A GameStore on a scripted shoe with no waiting and no reshuffles unless asked. */
export function makeHarness(o: HarnessOptions): Harness {
  const shoe = scriptedShoe(o.script, o.afterReshuffle);
  const said: Said[] = [];
  const storage = o.storage === undefined ? new MemoryStorage() : o.storage;
  const store = new GameStore({
    storage,
    createShoe: () => Promise.resolve(o.shoe ?? shoe),
    announce: (id, text) => void said.push({ id, text }),
    timing: o.timing ?? INSTANT,
    reshufflePolicy: o.policy ?? (() => false),
    osReduced: false,
    ...o.extra,
  });
  store.start();
  return { store, shoe, said, storage: storage as MemoryStorage };
}

export const ids = (said: Said[]) => said.map((s) => s.id);
