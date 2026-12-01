import { useEffect, useState } from 'react';
import type { Announcer } from '../state/announcer';

/** The single polite live region for all game announcements (docs/ux/accessibility.md section 6). */
export function LiveRegion({ announcer }: { announcer: Announcer | null }) {
  const [text, setText] = useState('');
  useEffect(() => {
    if (!announcer) return;
    return announcer.subscribe(setText);
  }, [announcer]);
  return (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true" data-testid="live-region">
      {text}
    </div>
  );
}
