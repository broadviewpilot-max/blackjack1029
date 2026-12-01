import { useEffect } from 'react';
import type { GameStore, GameView } from '../state/gameStore';
import { keyInfo, resolveShortcut } from './shortcuts';

/** Global single-key shortcuts. Esc is handled by dialogs and the tour themselves (always on). */
export function useShortcuts(store: GameStore, view: GameView): void {
  const enabled = view.settings.shortcuts;
  const blocked = view.overlay !== null || view.tourStep !== null;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat) return;
      const cmd = resolveShortcut(keyInfo(e), { enabled, blocked });
      if (!cmd) return;
      e.preventDefault();
      const chips = store.getView().cfg.chips;
      switch (cmd.type) {
        case 'chip': { const v = chips[cmd.index]; if (v !== undefined) store.addChip(v); break; }
        case 'remove': store.removeChip(); break;
        case 'clear': store.clearBet(); break;
        case 'rebet': store.rebet(); break;
        case 'deal': store.deal(); break;
        case 'act': store.act(cmd.action); break;
        case 'rules': store.openOverlay('rules'); break;
        case 'settings': store.openOverlay('settings'); break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [store, enabled, blocked]);
}
