import { useCallback, useEffect, useState } from 'react';
import {
  EmulatorConfig,
  EvoPersistedState,
  EvoSettings,
  GameItem,
  PerformanceProfileState,
  SectionId,
} from './types/evo';
import { PerformanceProfileResult } from './types/platform';
import { DEMO_GAMES } from './data/games';
import { I18N } from './data/i18n';
import { clearPersistedState, loadPersistedState, savePersistedState } from './services/storage';
import { playUiSound } from './services/sound';
import { useInputNav } from './hooks/useInputNav';
import { useEvoPlatform } from './hooks/useEvoPlatform';
import { TopBar } from './components/TopBar';
import { ControlHints } from './components/ControlHints';
import { GameDetailModal } from './components/GameDetailModal';
import { HomeView } from './views/HomeView';
import { LibraryView } from './views/LibraryView';
import { ConsolesView } from './views/ConsolesView';
import { EmulatorsView } from './views/EmulatorsView';
import { PerformanceView } from './views/PerformanceView';
import { SettingsCategoryId, SettingsView } from './views/SettingsView';

const SECTION_ORDER: SectionId[] = [
  'home',
  'library',
  'consoles',
  'emulators',
  'performance',
  'settings',
];

export default function App() {
  const [state, setState] = useState<EvoPersistedState>(() => loadPersistedState());
  const [activeSection, setActiveSection] = useState<SectionId>('home');
  const [selectedGame, setSelectedGame] = useState<GameItem | null>(null);
  const [libraryPlatformFilter, setLibraryPlatformFilter] = useState<string>('all');
  const [selectedEmulatorId, setSelectedEmulatorId] = useState<string | null>(null);
  const [settingsCategory, setSettingsCategory] = useState<SettingsCategoryId>('language');
  const [profileFeedback, setProfileFeedback] = useState<PerformanceProfileResult | null>(null);

  const dict = I18N[state.settings.language];

  const platform = useEvoPlatform(state.settings.platformMode, state.settings.linuxServiceUrl);
  const installedEmulatorCount = platform.emulatorStatuses.filter((e) => e.installed).length;

  // Persist separated user preferences and system runtime data
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  // Apply display preferences on root document
  useEffect(() => {
    document.documentElement.lang = state.settings.language;
    document.documentElement.classList.toggle('reduce-motion', state.settings.reduceMotion);
    if (state.settings.displayScale === 'tv') {
      document.documentElement.style.fontSize = '17.5px';
    } else if (state.settings.displayScale === 'compact') {
      document.documentElement.style.fontSize = '14.5px';
    } else {
      document.documentElement.style.fontSize = '16px';
    }
  }, [state.settings.language, state.settings.reduceMotion, state.settings.displayScale]);

  const navigateTo = useCallback(
    (section: SectionId) => {
      playUiSound('switch', state.settings.uiSoundsEnabled, state.settings.uiVolume);
      setActiveSection(section);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [state.settings.uiSoundsEnabled, state.settings.uiVolume]
  );

  const cycleSection = useCallback(
    (delta: number) => {
      setActiveSection((current) => {
        const idx = SECTION_ORDER.indexOf(current);
        const nextIdx = (idx + delta + SECTION_ORDER.length) % SECTION_ORDER.length;
        playUiSound('switch', state.settings.uiSoundsEnabled, state.settings.uiVolume);
        window.scrollTo({ top: 0, behavior: 'auto' });
        return SECTION_ORDER[nextIdx];
      });
    },
    [state.settings.uiSoundsEnabled, state.settings.uiVolume]
  );

  const handleBack = useCallback(() => {
    if (selectedGame) {
      playUiSound('back', state.settings.uiSoundsEnabled, state.settings.uiVolume);
      setSelectedGame(null);
      return;
    }
    if (activeSection !== 'home') {
      navigateTo('home');
    }
  }, [selectedGame, activeSection, navigateTo, state.settings.uiSoundsEnabled, state.settings.uiVolume]);

  const { gamepads, lastInputMode } = useInputNav({
    onPrevSection: () => cycleSection(-1),
    onNextSection: () => cycleSection(1),
    onBack: handleBack,
    onInteractSound: () => playUiSound('tick', state.settings.uiSoundsEnabled, state.settings.uiVolume),
    deadzonePercent: state.settings.controllerDeadzone,
    isModalOpen: Boolean(selectedGame),
  });

  const handleOpenGame = (game: GameItem) => {
    playUiSound('confirm', state.settings.uiSoundsEnabled, state.settings.uiVolume);
    setSelectedGame(game);
  };

  const handleToggleFavorite = (gameId: string) => {
    playUiSound('tick', state.settings.uiSoundsEnabled, state.settings.uiVolume);
    setState((prev) => {
      const exists = prev.favoriteIds.includes(gameId);
      return {
        ...prev,
        favoriteIds: exists
          ? prev.favoriteIds.filter((id) => id !== gameId)
          : [gameId, ...prev.favoriteIds],
      };
    });
  };

  const handleRequestLaunch = async (gameId: string) => {
    const result = await platform.launchGame({
      gameId,
      fullscreen: true,
      profileOverride: state.performance.activeProfile,
    });
    if (result.ok && result.launched) {
      playUiSound('confirm', state.settings.uiSoundsEnabled, state.settings.uiVolume);
      const nowIso = result.startedAtIso;
      setState((prev) => ({
        ...prev,
        recentGameIds: [gameId, ...prev.recentGameIds.filter((id) => id !== gameId)].slice(0, 12),
        lastPlayedMap: { ...prev.lastPlayedMap, [gameId]: nowIso },
      }));
    } else {
      playUiSound('back', state.settings.uiSoundsEnabled, state.settings.uiVolume);
    }
    return result;
  };

  const handleSaveEmulatorConfig = (emulatorId: string, config: EmulatorConfig) => {
    playUiSound('confirm', state.settings.uiSoundsEnabled, state.settings.uiVolume);
    setState((prev) => ({
      ...prev,
      emulatorConfigs: { ...prev.emulatorConfigs, [emulatorId]: config },
    }));
  };

  const handleUpdatePerformance = (next: PerformanceProfileState) => {
    playUiSound('tick', state.settings.uiSoundsEnabled, state.settings.uiVolume);
    setState((prev) => ({ ...prev, performance: next }));
    void platform.applyPerformanceProfile(next).then((res) => {
      setProfileFeedback(res);
    });
  };

  const handleUpdateSettings = (patch: Partial<EvoSettings>) => {
    playUiSound('tick', state.settings.uiSoundsEnabled, state.settings.uiVolume);
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
    if (patch.platformMode !== undefined || patch.linuxServiceUrl !== undefined) {
      setProfileFeedback(null);
    }
  };

  const handleResetAll = () => {
    playUiSound('back', state.settings.uiSoundsEnabled, state.settings.uiVolume);
    setState(clearPersistedState());
    setLibraryPlatformFilter('all');
    setSelectedEmulatorId(null);
    setProfileFeedback(null);
  };

  const handleSelectConsoleToLibrary = (consoleId: string) => {
    setLibraryPlatformFilter(consoleId);
    navigateTo('library');
  };

  const handleOpenEmulator = (emulatorId: string) => {
    setSelectedEmulatorId(emulatorId);
    navigateTo('emulators');
  };

  const handleOpenControllers = () => {
    setSettingsCategory('controllers');
    navigateTo('settings');
  };

  const handleOpenSystem = () => {
    setSettingsCategory('system');
    navigateTo('settings');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#070709] text-[#F4F4F6]">
      <TopBar
        activeSection={activeSection}
        onSelectSection={navigateTo}
        onOpenControllers={handleOpenControllers}
        onOpenSystem={handleOpenSystem}
        dict={dict}
        gamepads={gamepads}
        connection={platform.connection}
      />

      <main className="flex-1">
        {activeSection === 'home' && (
          <HomeView
            games={DEMO_GAMES}
            recentIds={state.recentGameIds}
            favoriteIds={state.favoriteIds}
            playTimes={state.playTimes}
            language={state.settings.language}
            dict={dict}
            activeProfile={state.performance.activeProfile}
            gamepads={gamepads}
            showDemoMarkers={state.settings.showDemoMarkers}
            connection={platform.connection}
            installedEmulatorCount={installedEmulatorCount}
            onOpenGame={handleOpenGame}
            onToggleFavorite={handleToggleFavorite}
            onNavigate={navigateTo}
            onSelectConsole={handleSelectConsoleToLibrary}
          />
        )}

        {activeSection === 'library' && (
          <LibraryView
            games={DEMO_GAMES}
            favoriteIds={state.favoriteIds}
            recentIds={state.recentGameIds}
            playTimes={state.playTimes}
            initialPlatformFilter={libraryPlatformFilter}
            hideUninstalledDemo={state.settings.hideUninstalledDemo}
            showDemoMarkers={state.settings.showDemoMarkers}
            dict={dict}
            onPlatformFilterChange={setLibraryPlatformFilter}
            onOpenGame={handleOpenGame}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {activeSection === 'consoles' && (
          <ConsolesView
            games={DEMO_GAMES}
            language={state.settings.language}
            dict={dict}
            onViewPlatformGames={handleSelectConsoleToLibrary}
            onOpenEmulator={handleOpenEmulator}
          />
        )}

        {activeSection === 'emulators' && (
          <EmulatorsView
            emulatorConfigs={state.emulatorConfigs}
            emulatorStatuses={platform.emulatorStatuses}
            initialEmulatorId={selectedEmulatorId}
            language={state.settings.language}
            dict={dict}
            onSaveConfig={handleSaveEmulatorConfig}
          />
        )}

        {activeSection === 'performance' && (
          <PerformanceView
            performance={state.performance}
            hardware={platform.hardware}
            profileFeedback={profileFeedback}
            language={state.settings.language}
            dict={dict}
            onRefreshHardware={platform.refreshHardware}
            onUpdatePerformance={handleUpdatePerformance}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsView
            settings={state.settings}
            initialCategory={settingsCategory}
            gamepads={gamepads}
            connection={platform.connection}
            capabilities={platform.capabilities}
            lastUpdateCheckIso={state.lastUpdateCheckIso}
            dict={dict}
            onUpdateSettings={handleUpdateSettings}
            onConnectPlatform={platform.connect}
            onDisconnectPlatform={platform.disconnect}
            onCheckUpdatesDemo={() =>
              setState((prev) => ({ ...prev, lastUpdateCheckIso: new Date().toISOString() }))
            }
            onResetAll={handleResetAll}
          />
        )}
      </main>

      <ControlHints
        dict={dict}
        controllerLayout={state.settings.controllerLayout}
        lastInputMode={lastInputMode}
        gamepads={gamepads}
      />

      <GameDetailModal
        game={selectedGame}
        language={state.settings.language}
        dict={dict}
        isFavorite={selectedGame ? state.favoriteIds.includes(selectedGame.id) : false}
        playTimeMinutes={
          selectedGame ? (state.playTimes[selectedGame.id] ?? selectedGame.playTimeMinutes) : 0
        }
        lastPlayedIso={selectedGame ? (state.lastPlayedMap[selectedGame.id] ?? null) : null}
        onClose={() => setSelectedGame(null)}
        onToggleFavorite={handleToggleFavorite}
        onRequestLaunch={handleRequestLaunch}
      />
    </div>
  );
}
