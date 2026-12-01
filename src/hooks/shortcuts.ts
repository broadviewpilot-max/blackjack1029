import type { Action } from '../types';

export type ShortcutCmd =
  | { type: 'chip'; index: number }
  | { type: 'remove' }
  | { type: 'clear' }
  | { type: 'rebet' }
  | { type: 'deal' }
  | { type: 'act'; action: Action }
  | { type: 'rules' }
  | { type: 'settings' };

export interface KeyInfo {
  key: string;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  /** Tag name of the event target, upper case; '' when none. */
  targetTag: string;
  targetEditable: boolean;
  /** True when the event target is a focusable control that handles Enter/Space itself. */
  targetIsControl: boolean;
}

export interface ShortcutCtx {
  enabled: boolean;
  /** A dialog or coach step is open. */
  blocked: boolean;
}

/** docs/ux/accessibility.md section 3. Pure so it can be unit tested. */
export function resolveShortcut(k: KeyInfo, ctx: ShortcutCtx): ShortcutCmd | null {
  if (!ctx.enabled || ctx.blocked) return null;
  if (k.ctrlKey || k.altKey || k.metaKey) return null;
  if (k.targetEditable || k.targetTag === 'INPUT' || k.targetTag === 'TEXTAREA' || k.targetTag === 'SELECT') return null;
  switch (k.key) {
    case '1': return { type: 'chip', index: 0 };
    case '2': return { type: 'chip', index: 1 };
    case '3': return { type: 'chip', index: 2 };
    case '4': return { type: 'chip', index: 3 };
    case 'Backspace': return { type: 'remove' };
    case 'c': case 'C': return { type: 'clear' };
    case 'r': case 'R': return { type: 'rebet' };
    case 'h': case 'H': return { type: 'act', action: 'hit' };
    case 's': case 'S': return { type: 'act', action: 'stand' };
    case 'd': case 'D': return { type: 'act', action: 'double' };
    case 'p': case 'P': return { type: 'act', action: 'split' };
    case '?': return { type: 'rules' };
    case ',': return { type: 'settings' };
    case 'Enter': return k.targetIsControl ? null : { type: 'deal' };
    default: return null;
  }
}

const CONTROL_TAGS = new Set(['BUTTON', 'A', 'SUMMARY']);
export function keyInfo(e: KeyboardEvent): KeyInfo {
  const el = e.target instanceof HTMLElement ? e.target : null;
  const role = el?.getAttribute('role') ?? '';
  return {
    key: e.key,
    ctrlKey: e.ctrlKey,
    altKey: e.altKey,
    metaKey: e.metaKey,
    targetTag: el?.tagName ?? '',
    targetEditable: !!el?.isContentEditable,
    targetIsControl: !!el && (CONTROL_TAGS.has(el.tagName) || role === 'button' || role === 'switch'),
  };
}
