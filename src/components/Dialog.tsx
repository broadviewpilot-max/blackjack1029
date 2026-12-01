import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { tabbables } from '../lib/focus';

interface Props {
  labelledBy: string;
  onClose: () => void;
  children: ReactNode;
  /** Prefer this element id for initial focus (default: first tabbable). */
  initialFocusId?: string;
}

/** Modal dialog: role=dialog, aria-modal, focus trap, Esc closes, focus returns to the opener. */
export function Dialog({ labelledBy, onClose, children, initialFocusId }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  // Captured during the first render, before the app behind becomes inert and drops focus.
  const [opener] = useState<HTMLElement | null>(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null));

  useEffect(() => {
    const root = ref.current;
    if (root) {
      const pref = initialFocusId ? root.querySelector<HTMLElement>(`#${CSS.escape(initialFocusId)}`) : null;
      (pref ?? tabbables(root)[0] ?? root).focus();
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeRef.current();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      if (opener && document.contains(opener)) opener.focus();
    };
  }, [initialFocusId, opener]);

  const trap = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab' || !ref.current) return;
    const items = tabbables(ref.current);
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) {
      e.preventDefault();
      return;
    }
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === ref.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <>
      <div className="scrim" aria-hidden="true" onClick={() => closeRef.current()} />
      <div className="sheet glass-strong" role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1} ref={ref} onKeyDown={trap}>
        {children}
      </div>
    </>
  );
}
