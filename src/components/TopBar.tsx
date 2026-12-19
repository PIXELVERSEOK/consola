import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Gamepad2,
  Maximize2,
  Menu,
  Minimize2,
  User,
} from 'lucide-react';
import { ConnectedGamepadInfo, Language, SectionId } from '../types/evo';
import { PlatformConnectionState } from '../types/platform';
import { Dictionary } from '../data/i18n';
import { EvoBrandMark } from './EvoIdentity';

export interface EvoNotification {
  id: string;
  title: string;
  detail: string;
  tone: 'info' | 'warning' | 'error';
  timestampIso: string;
  read: boolean;
}

interface TopBarProps {
  activeSection: SectionId;
  profileName: string;
  language: Language;
  isFullscreen: boolean;
  notifications: EvoNotification[];
  dict: Dictionary;
  gamepads: ConnectedGamepadInfo[];
  connection: PlatformConnectionState;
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
      ? language === 'es'
        ? 'LINUX · CONECTADO'
        : 'LINUX · CONNECTED'
      : connection.status === 'CONNECTING'
      ? language === 'es'
        ? 'LINUX · CONECTANDO'
        : 'LINUX · CONNECTING'
      : connection.status === 'ERROR'
      ? 'LINUX · ERROR'
      : language === 'es'
      ? 'LINUX · DESCONECTADO'
      : 'LINUX · DISCONNECTED';

  const statusColor =
    connection.status === 'CONNECTED'
      ? 'text-[#0EA5FF]'
      : connection.status === 'ERROR'
      ? 'text-red-400'
      : connection.status === 'CONNECTING'
      ? 'text-[#F5E100]'
      : 'text-[#9CA3AF]';

  const clockText = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateText = now.toLocaleDateString([], { weekday: 'short', day: '2-digit', month: 'short' });

  return (
    <header className="sticky top-0 z-20 h-16 w-full border-b border-white/[0.07] bg-[#070709]/92 backdrop-blur-xl lg:h-[68px]">
      <div className="flex h-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-10 2xl:px-14">
        {/* Left Zone: Mobile Menu Trigger + Contextual Active Section Title */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label={language === 'es' ? 'Abrir menú' : 'Open menu'}
            className="flex h-11 w-11 shrink-0 items-center justify-center text-[#D1D5DB] transition-colors hover:bg-white/[0.06] hover:text-[#F5E100] lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="lg:hidden">
            <EvoBrandMark compact />
          </div>

          <div className="hidden min-w-0 items-center gap-2.5 sm:flex">
            <span className="font-display truncate text-2xl font-bold tracking-[0.12em] text-[#F4F4F6]">
              {dict.nav[activeSection]}
            </span>
          </div>
        </div>

        {/* Right Zone: Real OS System Status Items (no invented hardware metrics) */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3.5">
          {/* Real DEMO / LINUX mode & connection state */}
          <button
            type="button"
            onClick={onOpenSystem}
            title={
              connection.errorMessage ||
              `${connection.mode.toUpperCase()} · ${connection.status}`
            }
            className={`hidden h-10 items-center gap-2 px-3 text-xs font-semibold tracking-[0.07em] transition-colors hover:bg-white/[0.06] md:flex whitespace-nowrap shrink-0 ${statusColor}`}
          >
            <span className="font-mono-tabular">{statusLabel}</span>
          </button>

          {/* Detected Gamepad indicator */}
          <button
            type="button"
            onClick={onOpenControllers}
            title={
              gamepads.length > 0
                ? `${dict.controls.gamepadConnected}: ${gamepads[0].id}`
                : dict.controls.noGamepad
            }
            className={`flex h-10 items-center gap-2 px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              gamepads.length > 0
                ? 'bg-[#0EA5FF]/14 text-[#0EA5FF] hover:bg-[#0EA5FF]/24'
                : 'text-[#9CA3AF] hover:bg-white/[0.06] hover:text-[#F4F4F6]'
            }`}
          >
            <Gamepad2 className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
            <span className="font-mono-tabular hidden sm:inline">
              {gamepads.length}
            </span>
          </button>

          {/* Notifications button & real session popover */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label={dict.topbar.notifications}
              aria-expanded={notifOpen}
              className="relative flex h-10 items-center gap-1.5 px-3 text-[#9CA3AF] transition-colors hover:bg-white/[0.06] hover:text-[#F4F4F6] whitespace-nowrap shrink-0"
            >
              <Bell className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="font-mono-tabular text-xs font-bold text-[#F5E100]">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="evo-modal-enter absolute right-0 mt-2 w-80 max-w-[90vw] bg-[#0C0E13] shadow-[0_20px_50px_rgba(0,0,0,0.85)] ring-1 ring-white/[0.12]">
                <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3.5">
                  <span className="text-xs font-semibold tracking-[0.06em] text-[#F4F4F6]">
                    {dict.topbar.notifications}
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onMarkNotificationsRead();
                      }}
                      className="text-xs font-semibold text-[#0EA5FF] hover:text-[#F5E100]"
                    >
                      {dict.topbar.markAllRead}
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-[#9CA3AF]">
                    {dict.topbar.noNotifications}
                  </p>
                ) : (
                  <ul className="max-h-72 divide-y divide-white/[0.06] overflow-y-auto">
                    {notifications.slice(0, 8).map((n) => (
                      <li
                        key={n.id}
                        className={`px-4 py-3.5 text-xs ${n.read ? 'opacity-70' : ''}`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={`font-semibold ${
                              n.tone === 'error'
                                ? 'text-red-300'
                                : n.tone === 'warning'
                                ? 'text-[#F5E100]'
                                : 'text-[#0EA5FF]'
                            }`}
                          >
                            {n.title}
                          </span>
                          <span className="font-mono-tabular shrink-0 text-[11px] text-[#8C93A3]">
                            {new Date(n.timestampIso).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="mt-1 leading-relaxed text-[#D1D5DB]">{n.detail}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Fullscreen console toggle */}
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={
              isFullscreen ? dict.topbar.fullscreenExit : dict.topbar.fullscreenEnter
            }
            title={isFullscreen ? dict.topbar.fullscreenExit : dict.topbar.fullscreenEnter}
            className="hidden h-10 w-10 items-center justify-center text-[#9CA3AF] transition-colors hover:bg-white/[0.06] hover:text-[#F4F4F6] sm:flex shrink-0"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4.5 w-4.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4.5 w-4.5" aria-hidden="true" />
            )}
          </button>

          {/* User Profile link -> Settings Profile category */}
          <button
            type="button"
            onClick={onOpenProfile}
            title={dict.topbar.profile}
            className="hidden h-10 items-center gap-2 border-l border-white/[0.08] pl-4 text-xs font-semibold text-[#E5E7EB] transition-colors hover:text-[#F5E100] xl:flex whitespace-nowrap shrink-0"
          >
            <User className="h-4 w-4 text-[#F5E100]" aria-hidden="true" />
            <span className="max-w-[140px] truncate">{profileName}</span>
          </button>

          {/* Live Time & Date */}
          <div className="flex flex-col items-end justify-center border-l border-white/[0.08] pl-3 sm:pl-4 leading-tight whitespace-nowrap shrink-0">
            <span className="font-mono-tabular text-sm font-semibold text-[#F4F4F6]">
              {clockText}
            </span>
            <span className="font-mono-tabular hidden text-[11px] text-[#9CA3AF] sm:inline">
              {dateText}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
