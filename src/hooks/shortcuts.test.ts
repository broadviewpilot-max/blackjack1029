import { describe, expect, it } from 'vitest';
import { resolveShortcut, type KeyInfo } from './shortcuts';

const k = (key: string, o: Partial<KeyInfo> = {}): KeyInfo => ({
  key, ctrlKey: false, altKey: false, metaKey: false, targetTag: 'BODY', targetEditable: false, targetIsControl: false, ...o,
});
const on = { enabled: true, blocked: false };

describe('resolveShortcut (accessibility.md section 3)', () => {
  it('maps every documented key', () => {
    expect(resolveShortcut(k('1'), on)).toEqual({ type: 'chip', index: 0 });
    expect(resolveShortcut(k('4'), on)).toEqual({ type: 'chip', index: 3 });
    expect(resolveShortcut(k('Backspace'), on)).toEqual({ type: 'remove' });
    expect(resolveShortcut(k('c'), on)).toEqual({ type: 'clear' });
    expect(resolveShortcut(k('R'), on)).toEqual({ type: 'rebet' });
    expect(resolveShortcut(k('h'), on)).toEqual({ type: 'act', action: 'hit' });
    expect(resolveShortcut(k('S'), on)).toEqual({ type: 'act', action: 'stand' });
    expect(resolveShortcut(k('d'), on)).toEqual({ type: 'act', action: 'double' });
    expect(resolveShortcut(k('P'), on)).toEqual({ type: 'act', action: 'split' });
    expect(resolveShortcut(k('?'), on)).toEqual({ type: 'rules' });
    expect(resolveShortcut(k(','), on)).toEqual({ type: 'settings' });
    expect(resolveShortcut(k('Enter'), on)).toEqual({ type: 'deal' });
  });
  it('does nothing when shortcuts are off (Tab and Enter on a focused control stay native)', () => {
    expect(resolveShortcut(k('h'), { enabled: false, blocked: false })).toBeNull();
    expect(resolveShortcut(k('?'), { enabled: false, blocked: false })).toBeNull();
  });
  it('does nothing while a dialog or coach step is open', () => {
    expect(resolveShortcut(k('h'), { enabled: true, blocked: true })).toBeNull();
  });
  it('ignores modifier combinations and text fields', () => {
    expect(resolveShortcut(k('c', { ctrlKey: true }), on)).toBeNull();
    expect(resolveShortcut(k('r', { metaKey: true }), on)).toBeNull();
    expect(resolveShortcut(k('h', { altKey: true }), on)).toBeNull();
    expect(resolveShortcut(k('h', { targetTag: 'INPUT' }), on)).toBeNull();
    expect(resolveShortcut(k('h', { targetEditable: true }), on)).toBeNull();
  });
  it('Enter on a focused button is left to the button', () => {
    expect(resolveShortcut(k('Enter', { targetTag: 'BUTTON', targetIsControl: true }), on)).toBeNull();
  });
  it('unknown keys do nothing', () => {
    expect(resolveShortcut(k('F1'), on)).toBeNull();
    expect(resolveShortcut(k('x'), on)).toBeNull();
  });
});
