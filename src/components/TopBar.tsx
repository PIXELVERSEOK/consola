import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Gamepad2,
  Maximize2,
  Menu,
  Minimize2,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import { ConnectedGamepadInfo, Language, SectionId } from '../types/evo';
import { PlatformConnectionState } from '../types/platform';
import { Dictionary } from '../data/i18n';
import { EvoBrandMark, EvoNavGlyph } from './EvoIdentity';

export interface EvoNotification {
  id: string;
  title: string;
  detail: string;
  tone: 'info' | 'warning' | 'error';
  timestampIso: string;
  read: boolean;
}

const DOCK_SECTIONS: SectionId[] = [
  'home',
  'library',
  'pc-games',
  'consoles',
  'emulators',
  'captures',
  'performance',
  'settings',
];

interface TopBarProps {
  activeSection: SectionId;
  profileName: string;
  language: Language;
  isFullscreen: boolean;
  notifications: EvoNotification[];
  dict: Dictionary;
  gamepads: ConnectedGamepadInfo[];
  connection: PlatformConnectionState;
  quickMenuKey?: string;
  onSelectSection?: (section: SectionId) => void;
  onOpenQuickMenu?: () => void;
  onOpenMobileMenu: () => void;
  onOpenControllers: () => void;
  onOpenSystem: () => void;
  onOpenProfile: () => void;
  onToggleFullscreen: () => void;
  onMarkNotificationsRead: () => void;
}

export function TopBar({
  activeSection,
  profileName,
  language,
  isFullscreen,
  notifications,
  dict,
  gamepads,
  connection,
  quickMenuKey: _quickMenuKey,
  onSelectSection,
  onOpenQuickMenu,
  onOpenMobileMenu,
  onOpenControllers,
  onOpenSystem,
  onOpenProfile,
  onToggleFullscreen,
  onMarkNotificationsRead,
}: TopBarProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 20000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!notifOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [notifOpen]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const statusLabel =
    connection.mode === 'demo'
      ? 'DEMO'
      : connection.status === 'CONNECTED'
      ? 'LINUX'
      : connection.status === 'CONNECTING'
      ? 'SYNC…'
      : connection.status === 'ERROR'
      ? 'ERROR'
      : 'OFFLINE';

  const statusClass =
    connection.status === 'CONNECTED'
      ? 'bg-[#2DD4BF]/14 text-[#2DD4BF] ring-[#2DD4BF]/30'
      : connection.status === 'ERROR'
      ? 'bg-red-500/16 text-red-300 ring-red-400/35'
      : connection.status === 'CONNECTING'
      ? 'bg-[#FBBF24]/16 text-[#FBBF24] ring-[#FBBF24]/30'
      : 'bg-white/[0.06] text-[#B8BAC4] ring-white/[0.1]';

  const clockText = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <header className="sticky top-0 z-30 w-full px-3 pt-3 sm:px-6 lg:px-8 2xl:px-12">
      <div className="evo-glass-bar mx-auto flex h-16 max-w-[2080px] items-center justify-between gap-3 rounded-full px-3 sm:px-4">
        {/* Left: Brand Mark + Mobile Menu Trigger */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label={language === 'es' ? 'Abrir menú' : 'Open menu'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#E5E2DB] transition-colors hover:bg-white/[0.1] lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onSelectSection?.('home')}
            aria-label="EVO KINETIC OS Home"
            className="flex h-10 items-center rounded-full px-1.5 transition-opacity hover:opacity-90"
          >
            <EvoBrandMark compact={false} showTagline />
          </button>
        </div>

        {/* Center: Floating Horizontal Console Dock (Desktop) */}
        {onSelectSection && (
          <nav
            aria-label="EVO Primary"
            className="no-scrollbar hidden min-w-0 items-center gap-1 overflow-x-auto rounded-full bg-black/35 p-1 ring-1 ring-inset ring-white/[0.07] lg:flex"
          >
            {DOCK_SECTIONS.map((section) => {
              const isActive = activeSection === section;
              return (
                <button
                  key={section}
                  type="button"
                  onClick={() => onSelectSection(section)}
                  aria-current={isActive ? 'page' : undefined}
                  title={dict.nav[section]}
                  className={`flex h-9 shrink-0 items-center gap-2 rounded-full px-3 text-xs font-semibold whitespace-nowrap transition-[background-color,color,transform,box-shadow] duration-150 xl:px-3.5 ${
                    isActive
                      ? 'bg-[#FF4D2E] text-[#F5F2EB] shadow-[0_6px_18px_rgba(255,77,46,0.35)]'
                      : 'text-[#9B9CA6] hover:bg-white/[0.08] hover:text-[#F5F2EB]'
                  }`}
                >
                  <EvoNavGlyph section={section} active={isActive} className="h-4 w-4 shrink-0" />
                  <span className="hidden xl:inline">{dict.nav[section]}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Right: Quick Controls Cluster */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenSystem}
            title={
              connection.errorMessage || `${connection.mode.toUpperCase()} · ${connection.status}`
            }
            className={`font-mono-tabular hidden h-9 shrink-0 items-center rounded-full px-3 text-[11px] font-bold tracking-[0.08em] whitespace-nowrap ring-1 ring-inset transition-opacity hover:opacity-85 md:flex ${statusClass}`}
          >
            {statusLabel}
          </button>

          {onOpenQuickMenu && (
            <button
              type="button"
              onClick={onOpenQuickMenu}
              title={dict.sidebar.quickMenu}
              aria-label={dict.sidebar.quickMenu}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[#F5F2EB] ring-1 ring-inset ring-white/[0.09] transition-colors hover:bg-[#FF4D2E] hover:ring-[#FF4D2E]"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenControllers}
            title={
              gamepads.length > 0
                ? `${dict.controls.gamepadConnected}: ${gamepads[0].id}`
                : dict.controls.noGamepad
            }
            className={`hidden h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:flex ${
              gamepads.length > 0
                ? 'bg-[#2DD4BF]/16 text-[#2DD4BF] ring-1 ring-inset ring-[#2DD4BF]/35'
                : 'text-[#9B9CA6] hover:bg-white/[0.08] hover:text-[#F5F2EB]'
            }`}
          >
            <Gamepad2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-mono-tabular">{gamepads.length}</span>
          </button>

          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label={dict.topbar.notifications}
              aria-expanded={notifOpen}
              className={`relative flex h-9 shrink-0 items-center gap-1 rounded-full px-2.5 whitespace-nowrap transition-colors ${
                notifOpen
                  ? 'bg-white/[0.14] text-[#F5F2EB]'
                  : 'text-[#9B9CA6] hover:bg-white/[0.08] hover:text-[#F5F2EB]'
              }`}
            >
              <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="font-mono-tabular text-[11px] font-bold text-[#FF4D2E]">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="evo-modal-enter evo-panel-strong absolute right-0 mt-3 w-80 max-w-[90vw] overflow-hidden rounded-3xl">
                <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
                  <span className="font-mono-tabular text-[11px] font-bold tracking-[0.14em] text-[#F5F2EB] uppercase">
                    {dict.topbar.notifications}
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => onMarkNotificationsRead()}
                      className="text-xs font-semibold text-[#FF4D2E] hover:text-[#F5F2EB]"
                    >
                      {dict.topbar.markAllRead}
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <p className="px-5 py-8 text-center text-xs text-[#9B9CA6]">
                    {dict.topbar.noNotifications}
                  </p>
                ) : (
                  <ul className="max-h-72 divide-y divide-white/[0.06] overflow-y-auto">
                    {notifications.slice(0, 8).map((n) => (
                      <li
                        key={n.id}
                        className={`px-5 py-3.5 text-xs ${n.read ? 'opacity-65' : ''}`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={`font-semibold ${
                              n.tone === 'error'
                                ? 'text-red-300'
                                : n.tone === 'warning'
                                ? 'text-[#FBBF24]'
                                : 'text-[#2DD4BF]'
                            }`}
                          >
                            {n.title}
                          </span>
                          <span className="font-mono-tabular shrink-0 text-[10.5px] text-[#8C8E9A]">
                            {new Date(n.timestampIso).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="mt-1 leading-relaxed text-[#D0CFC9]">{n.detail}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? dict.topbar.fullscreenExit : dict.topbar.fullscreenEnter}
            title={isFullscreen ? dict.topbar.fullscreenExit : dict.topbar.fullscreenEnter}
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#9B9CA6] transition-colors hover:bg-white/[0.08] hover:text-[#F5F2EB] sm:flex"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            title={`${dict.topbar.profile}: ${profileName}`}
            aria-label={dict.topbar.profile}
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F5F2EB]/10 text-[#F5F2EB] ring-1 ring-inset ring-white/[0.12] transition-colors hover:bg-[#F5F2EB] hover:text-[#09090B] 2xl:flex"
          >
            <User className="h-4 w-4" aria-hidden="true" />
          </button>

          <span className="font-mono-tabular hidden pl-1.5 pr-1 text-sm font-semibold text-[#F5F2EB] sm:inline">
            {clockText}
          </span>
        </div>
      </div>
    </header>
  );
}
