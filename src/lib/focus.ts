const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function tabbables(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter((el) => !el.hasAttribute('inert') && el.getAttribute('aria-hidden') !== 'true');
}

/** The next tabbable element after `el` that is not inside `skip` (used when a notice is dismissed). */
export function nextTabbableAfter(el: HTMLElement, skip: HTMLElement | null): HTMLElement | null {
  const all = tabbables(document);
  const i = all.indexOf(el);
  for (let j = i + 1; j < all.length; j++) {
    const c = all[j];
    if (c && !(skip && skip.contains(c))) return c;
  }
  return null;
}
