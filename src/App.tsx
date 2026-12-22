import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EmulatorConfig,
  EvoPersistedState,
  EvoSettings,
  GameItem,
  PerformanceProfileState,
  SectionId,
} from './types/evo';
import { PerformanceProfileResult } from './types/platform';
import { I18N } from './data/i18n';
import { clearPersistedState, loadPersistedState, savePersistedState } from './services/storage';
import { playUiSound } from './services/sound';
import { useInputNav } from './hooks/useInputNav';
import { useEvoPlatform } from './hooks/useEvoPlatform';
import { SideRail } from './components/SideRail';
import { EvoNotification, TopBar } from './components/TopBar';
import { ControlHints } from './components/ControlHints';
import { QuickMenuOverlay } from './components/QuickMenuOverlay';
import { GameDetailModal } from './components/GameDetailModal';
import { HomeView } from './views/HomeView';
import { LibraryView } from './views/LibraryView';
import { ConsolesView } from './views/ConsolesView';
import { EmulatorsView } from './views/EmulatorsView';
import { PcGamesView } from './views/PcGamesView';
import { PerformanceView } from './views/PerformanceView';
import { CapturesView } from './views/CapturesView';
import { SettingsCategoryId, SettingsView } from './views/SettingsView';

const SECTION_ORDER: SectionId[] = [
  'home',
  'library',
  'pc-games',
  'consoles',
  'emulators',
  'captures',
  'performance',
  'settings',
];

export default function App() {
  const [state, setState] = useState<EvoPersistedState>(() => loadPersistedState());
  const [activeSection, setActiveSection] = useState<SectionId>('home');
  const [selectedGame, setSelectedGame] = useState<GameItem | null>(null);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );
  const [libraryPlatformFilter, setLibraryPlatformFilter] = useState<string>('all');
  const [selectedEmulatorId, setSelectedEmulatorId] = useState<string | null>(null);
  const [settingsCategory, setSettingsCategory] = useState<SettingsCategoryId>('language');
  const [profileFeedback, setProfileFeedback] = useState<PerformanceProfileResult | null>(null);
  const [notifications, setNotifications] = useState<EvoNotification[]>([]);

  // Focus restoration refs so closing modals/quick menu returns to exact previous control
  const lastFocusBeforeModalRef = useRef<HTMLElement | null>(null);
  const lastFocusBeforeQuickRef = useRef<HTMLElement | null>(null);

  const dict = I18N[state.settings.language];
  const platform = useEvoPlatform(state.settings.platformMode, state.settings.linuxServiceUrl);

  const pushNotification = useCallback(
    (title: string, detail: string, tone: EvoNotification['tone'] = 'info') => {
      setNotifications((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title,
          detail,
          tone,
          timestampIso: new Date().toISOString(),
          read: false,
        },
        ...prev,
      ].slice(0, 12));
    },
    []
  );

  // Persist separated user preferences and system runtime data
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  // Apply display preferences & TV scaling via data attribute so CSS 1440p/4K rules compose cleanly
  useEffect(() => {
    document.documentElement.lang = state.settings.language;
    document.documentElement.classList.toggle('reduce-motion', state.settings.reduceMotion);
    document.documentElement.dataset.evoScale = state.settings.displayScale;
    document.documentElement.style.fontSize = '';
  }, [state.settings.language, state.settings.reduceMotion, state.settings.displayScale]);

  // Track real browser fullscreen changes
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Report real connection state transitions to notifications
  const prevConnRef = useRef<string>('');
  useEffect(() => {
    const key = `${platform.connection.mode}:${platform.connection.status}:${platform.connection.errorMessage ?? ''}`;
    if (prevConnRef.current === key) return;
    const isInitial = prevConnRef.current === '';
    const isEs = state.settings.language === 'es';
    prevConnRef.current = key;

    if (isInitial) {
      pushNotification(
        platform.connection.mode === 'demo'
          ? isEs
            ? 'Modo DEMO activo'
            : 'DEMO mode active'
          : isEs
          ? 'Modo LINUX'
          : 'LINUX mode',
        platform.connection.mode === 'demo'
          ? isEs
            ? 'Sin daemon Linux conectado. Los cambios se guardan solo localmente.'
            : 'No Linux daemon connected. Changes are stored locally only.'
          : isEs
          ? `Estado inicial: ${platform.connection.status}`
          : `Initial state: ${platform.connection.status}`,
        'info'
      );
      return;
    }

    if (platform.connection.status === 'CONNECTED') {
      pushNotification(
        isEs ? 'Servicio Linux conectado' : 'Linux service connected',
        platform.connection.endpointUrl ||
          (isEs ? 'Daemon local activo.' : 'Local daemon active.'),
        'info'
      );
    } else if (platform.connection.status === 'ERROR') {
      pushNotification(
        isEs ? 'Error de conexión Linux' : 'Linux connection error',
        platform.connection.errorMessage ||
          (isEs
            ? 'No se pudo contactar el servicio local.'
            : 'Could not reach the local service.'),
        'error'
      );
    }
  }, [platform.connection, state.settings.language, pushNotification]);

  const handleToggleFullscreen = useCallback(() => {
    playUiSound('tick', state.settings.uiSoundsEnabled, state.settings.uiVolume);
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => {});
    } else {
      void document.documentElement.requestFullscreen?.().catch(() => {
        pushNotification(
          state.settings.language === 'es' ? 'Pantalla completa bloqueada' : 'Fullscreen unavailable',
          state.settings.language === 'es'
            ? 'El navegador o contenedor impidió activar pantalla completa.'
            : 'The browser or container prevented fullscreen mode.',
          'warning'
        );
      });
    }
  }, [state.settings.uiSoundsEnabled, state.settings.uiVolume, state.settings.language, pushNotification]);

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

  const closeGameModal = useCallback(() => {
    setSelectedGame(null);
    const restore = lastFocusBeforeModalRef.current;
    lastFocusBeforeModalRef.current = null;
    if (restore) {
      window.setTimeout(() => restore.focus(), 20);
    }
  }, []);

  const closeQuickMenu = useCallback(() => {
    setQuickMenuOpen(false);
    const restore = lastFocusBeforeQuickRef.current;
    lastFocusBeforeQuickRef.current = null;
    if (restore) {
      window.setTimeout(() => restore.focus(), 20);
    }
  }, []);

  const toggleQuickMenu = useCallback(() => {
    setQuickMenuOpen((prev) => {
      if (prev) {
        playUiSound('back', state.settings.uiSoundsEnabled, state.settings.uiVolume);
        const restore = lastFocusBeforeQuickRef.current;
        lastFocusBeforeQuickRef.current = null;
        if (restore) window.setTimeout(() => restore.focus(), 20);
        return false;
      }
      playUiSound('confirm', state.settings.uiSoundsEnabled, state.settings.uiVolume);
      lastFocusBeforeQuickRef.current = document.activeElement as HTMLElement | null;
      return true;
    });
  }, [state.settings.uiSoundsEnabled, state.settings.uiVolume]);

  const handleBack = useCallback(() => {
    if (quickMenuOpen) {
      playUiSound('back', state.settings.uiSoundsEnabled, state.settings.uiVolume);
      closeQuickMenu();
      return;
    }
    if (mobileMenuOpen) {
      playUiSound('back', state.settings.uiSoundsEnabled, state.settings.uiVolume);
      setMobileMenuOpen(false);
      return;
    }
    if (selectedGame) {
      playUiSound('back', state.settings.uiSoundsEnabled, state.settings.uiVolume);
      closeGameModal();
      return;
    }
    if (activeSection !== 'home') {
      navigateTo('home');
    }
  }, [
    quickMenuOpen,
    mobileMenuOpen,
    selectedGame,
    activeSection,
    closeQuickMenu,
    closeGameModal,
    navigateTo,
    state.settings.uiSoundsEnabled,
    state.settings.uiVolume,
  ]);

  const handleToggleFavorite = useCallback(
    (gameId: string) => {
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
    },
    [state.settings.uiSoundsEnabled, state.settings.uiVolume]
  );

  // Contextual X button toggles favorite on open game modal or focused game card (ignored behind topmost overlays)
  const handleContextFavorite = useCallback(() => {
    if (quickMenuOpen || mobileMenuOpen) return;
    if (selectedGame) {
      handleToggleFavorite(selectedGame.id);
      return;
    }
    const active = document.activeElement as HTMLElement | null;
    const gameId = active?.getAttribute('data-game-id');
    if (gameId) {
      handleToggleFavorite(gameId);
    }
  }, [quickMenuOpen, mobileMenuOpen, selectedGame, handleToggleFavorite]);

  const { gamepads, lastInputMode } = useInputNav({
    onPrevSection: () => cycleSection(-1),
    onNextSection: () => cycleSection(1),
    onBack: handleBack,
    onToggleQuickMenu: toggleQuickMenu,
    onContextFavorite: handleContextFavorite,
    onInteractSound: () =>
      playUiSound('tick', state.settings.uiSoundsEnabled, state.settings.uiVolume),
    quickMenuKey: state.settings.quickMenuKey,
    deadzonePercent: state.settings.controllerDeadzone,
    isModalOpen: Boolean(selectedGame || quickMenuOpen || mobileMenuOpen),
  });

  const handleOpenGame = (game: GameItem) => {
    playUiSound('confirm', state.settings.uiSoundsEnabled, state.settings.uiVolume);
    lastFocusBeforeModalRef.current = document.activeElement as HTMLElement | null;
    setSelectedGame(game);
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
      const targetLabel = result.emulatorId ?? result.sourceId;
      pushNotification(
        state.settings.language === 'es' ? 'Lanzamiento confirmado' : 'Launch confirmed',
        state.settings.language === 'es'
          ? `${targetLabel} iniciado correctamente.`
          : `${targetLabel} started successfully.`,
        'info'
      );
    } else {
      playUiSound('back', state.settings.uiSoundsEnabled, state.settings.uiVolume);
      pushNotification(
        state.settings.language === 'es' ? 'Lanzamiento bloqueado' : 'Launch blocked',
        result.message,
        'warning'
      );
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
      pushNotification(
        state.settings.language === 'es' ? 'Perfil de rendimiento' : 'Performance profile',
        res.message,
        res.applied ? 'info' : 'warning'
      );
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

  const handleOpenProfile = () => {
    setSettingsCategory('profile');
    navigateTo('settings');
  };

  const handleOpenLibraryPaths = () => {
    setSettingsCategory('library');
    navigateTo('settings');
  };

  return (
    <div className="evo-shell-canvas flex min-h-screen flex-col text-[#F5F2EB]">
      {/* Mobile-only slide-over navigation drawer */}
      <SideRail
        activeSection={activeSection}
        collapsed={state.settings.sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        quickMenuKey={state.settings.quickMenuKey}
        dict={dict}
        onSelectSection={navigateTo}
        onToggleCollapse={() =>
          handleUpdateSettings({ sidebarCollapsed: !state.settings.sidebarCollapsed })
        }
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenQuickMenu={toggleQuickMenu}
      />

      {/* Full-width widescreen console workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeSection={activeSection}
          profileName={state.settings.profileName}
          language={state.settings.language}
          isFullscreen={isFullscreen}
          notifications={notifications}
          dict={dict}
          gamepads={gamepads}
          connection={platform.connection}
          quickMenuKey={state.settings.quickMenuKey}
          onSelectSection={navigateTo}
          onOpenQuickMenu={toggleQuickMenu}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenControllers={handleOpenControllers}
          onOpenSystem={handleOpenSystem}
          onOpenProfile={handleOpenProfile}
          onToggleFullscreen={handleToggleFullscreen}
          onMarkNotificationsRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
          }
        />

        <main className="flex-1 min-w-0">
          {activeSection === 'home' && (
            <HomeView
              games={platform.games}
              recentIds={state.recentGameIds}
              favoriteIds={state.favoriteIds}
              playTimes={state.playTimes}
              lastPlayedMap={state.lastPlayedMap}
              language={state.settings.language}
              dict={dict}
              activeProfile={state.performance.activeProfile}
              gamepads={gamepads}
              showDemoMarkers={state.settings.showDemoMarkers}
              connection={platform.connection}
              emulatorStatuses={platform.emulatorStatuses}
              onOpenGame={handleOpenGame}
              onToggleFavorite={handleToggleFavorite}
              onNavigate={navigateTo}
              onSelectConsole={handleSelectConsoleToLibrary}
              onOpenEmulator={handleOpenEmulator}
              onOpenQuickMenu={toggleQuickMenu}
            />
          )}

          {activeSection === 'library' && (
            <LibraryView
              games={platform.games}
              favoriteIds={state.favoriteIds}
              recentIds={state.recentGameIds}
              playTimes={state.playTimes}
              initialPlatformFilter={libraryPlatformFilter}
              hideUninstalledDemo={state.settings.hideUninstalledDemo}
              showDemoMarkers={state.settings.showDemoMarkers}
              isLinuxConnected={
                platform.connection.mode === 'linux' && platform.connection.status === 'CONNECTED'
              }
              libraryLoading={platform.libraryLoading}
              language={state.settings.language}
              dict={dict}
              onPlatformFilterChange={setLibraryPlatformFilter}
              onOpenGame={handleOpenGame}
              onToggleFavorite={handleToggleFavorite}
              onRescanLibrary={() => void platform.rescanLibrary()}
            />
          )}

          {activeSection === 'consoles' && (
            <ConsolesView
              games={platform.games}
              emulatorStatuses={platform.emulatorStatuses}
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

          {activeSection === 'pc-games' && (
            <PcGamesView
              games={platform.games}
              gameSources={platform.gameSources}
              favoriteIds={state.favoriteIds}
              libraryError={platform.libraryError}
              libraryLoading={platform.libraryLoading}
              language={state.settings.language}
              dict={dict}
              libraryRootPath={state.settings.libraryRootPath}
              connection={platform.connection}
              onOpenGame={handleOpenGame}
              onToggleFavorite={handleToggleFavorite}
              onConfigurePaths={handleOpenLibraryPaths}
              onCheckConnection={handleOpenSystem}
              onRescanLibrary={() => void platform.rescanLibrary()}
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

          {activeSection === 'captures' && (
            <CapturesView
              games={platform.games}
              recentIds={state.recentGameIds}
              playTimes={state.playTimes}
              lastPlayedMap={state.lastPlayedMap}
              savesPath={state.settings.savesPath}
              language={state.settings.language}
              connection={platform.connection}
              dict={dict}
              onOpenGame={handleOpenGame}
              onConfigureSaves={handleOpenLibraryPaths}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              settings={state.settings}
              fullState={state}
              emulatorStatuses={platform.emulatorStatuses}
              initialCategory={settingsCategory}
              gamepads={gamepads}
              connection={platform.connection}
              capabilities={platform.capabilities}
              lastUpdateCheckIso={state.lastUpdateCheckIso}
              dict={dict}
              onUpdateSettings={handleUpdateSettings}
              onConnectPlatform={platform.connect}
              onDisconnectPlatform={platform.disconnect}
              onOpenEmulators={() => navigateTo('emulators')}
              onRestoreBackup={(restored) => {
                playUiSound('confirm', state.settings.uiSoundsEnabled, state.settings.uiVolume);
                setState(restored);
              }}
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
          quickMenuKey={state.settings.quickMenuKey}
          gamepads={gamepads}
        />
      </div>

      {/* Game Detail Modal */}
      <GameDetailModal
        game={selectedGame}
        language={state.settings.language}
        dict={dict}
        isFavorite={selectedGame ? state.favoriteIds.includes(selectedGame.id) : false}
        playTimeMinutes={
          selectedGame ? (state.playTimes[selectedGame.id] ?? selectedGame.playTimeMinutes) : 0
        }
        lastPlayedIso={selectedGame ? (state.lastPlayedMap[selectedGame.id] ?? null) : null}
        connection={platform.connection}
        emulatorStatuses={platform.emulatorStatuses}
        onClose={closeGameModal}
        onToggleFavorite={handleToggleFavorite}
        onOpenEmulator={handleOpenEmulator}
        onRequestLaunch={handleRequestLaunch}
      />

      {/* EVO Quick Menu Overlay (always topmost when open) */}
      <QuickMenuOverlay
        open={quickMenuOpen}
        currentGame={selectedGame}
        connection={platform.connection}
        performance={state.performance}
        profileFeedback={profileFeedback}
        settings={state.settings}
        isFullscreen={isFullscreen}
        dict={dict}
        onClose={closeQuickMenu}
        onGoHome={() => navigateTo('home')}
        onOpenSettings={handleOpenSystem}
        onUpdatePerformance={handleUpdatePerformance}
        onUpdateSettings={handleUpdateSettings}
        onToggleFullscreen={handleToggleFullscreen}
      />
    </div>
  );
}
