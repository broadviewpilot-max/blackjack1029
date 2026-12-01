import { useEffect, useLayoutEffect } from 'react';
import { useShortcuts } from './hooks/useShortcuts';
import { reduceEffectsOn } from './state/gameStore';
import { t } from './state/copy';
import { shoeModeFromSearch, useGame, type UseGameOptions } from './state/useGame';
import { ActionBar } from './components/ActionBar';
import { BetArea } from './components/BetArea';
import { CoachMarks } from './components/CoachMarks';
import { DealerArea } from './components/DealerArea';
import { Header } from './components/Header';
import { LiveRegion } from './components/LiveRegion';
import { RulesOverlay, SettingsOverlay, WelcomeDialog } from './components/Overlays';
import { PlayerArea } from './components/PlayerArea';
import { StatusArea } from './components/StatusArea';

export default function App(props: UseGameOptions = {}) {
  const search = typeof window === 'undefined' ? '' : window.location.search;
  const { store, view, announcer } = useGame({ shoeMode: shoeModeFromSearch(search), ...props });
  useShortcuts(store, view);

  // <html> data attributes (docs/ui/design-tokens.md section 7).
  const reduce = reduceEffectsOn(view);
  useLayoutEffect(() => {
    const el = document.documentElement;
    el.dataset.theme = 'dark';
    if (reduce) el.dataset.reduceEffects = 'true';
    else delete el.dataset.reduceEffects;
    if (view.settings.fast) el.dataset.fast = 'true';
    else delete el.dataset.fast;
  }, [reduce, view.settings.fast]);

  useEffect(() => {
    document.title = t('PM-04');
  }, []);

  // Focus management: the store asks for a target; the control marks itself with data-focus-target.
  const { target, seq } = view.focus;
  useEffect(() => {
    if (!target || seq === 0) return;
    document.querySelector<HTMLElement>(`[data-focus-target="${target}"]`)?.focus();
  }, [target, seq]);

  const overlayOpen = view.overlay !== null;
  return (
    <>
      <div className="app" inert={overlayOpen}>
        <a className="skip-link" href="#table">{t('NAV-SKIP')}</a>
        <Header view={view} store={store} />
        <main id="table" tabIndex={-1} className="table">
          <StatusArea view={view} store={store} />
          <DealerArea view={view} />
          <PlayerArea view={view} />
          <BetArea view={view} store={store} />
        </main>
        <ActionBar view={view} store={store} />
      </div>
      <LiveRegion announcer={announcer} />
      {view.overlay === 'welcome' ? <WelcomeDialog view={view} store={store} /> : null}
      {view.overlay === 'rules' ? <RulesOverlay view={view} store={store} /> : null}
      {view.overlay === 'settings' ? <SettingsOverlay view={view} store={store} /> : null}
      {view.tourStep !== null ? <CoachMarks step={view.tourStep} store={store} /> : null}
    </>
  );
}
