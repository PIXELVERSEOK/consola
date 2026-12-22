import { SlidersHorizontal, X } from 'lucide-react';
import { SectionId } from '../types/evo';
import { Dictionary } from '../data/i18n';
import { EvoBrandMark, EvoNavGlyph } from './EvoIdentity';
import { ConsoleKbd } from './ConsolePrimitives';

export type NavGroupId = 'home' | 'play' | 'manage' | 'system';

export interface NavGroupDefinition {
  id: NavGroupId;
  sections: SectionId[];
}

export const NAV_GROUPS: NavGroupDefinition[] = [
  { id: 'home', sections: ['home'] },
  { id: 'play', sections: ['library', 'pc-games', 'consoles'] },
  { id: 'manage', sections: ['emulators', 'captures'] },
  { id: 'system', sections: ['performance', 'settings'] },
];

export function findGroupForSection(section: SectionId): NavGroupId {
  return NAV_GROUPS.find((g) => g.sections.includes(section))?.id ?? 'home';
}

interface SideRailProps {
  activeSection: SectionId;
  collapsed: boolean;
  mobileOpen: boolean;
  quickMenuKey: string;
  dict: Dictionary;
  onSelectSection: (section: SectionId) => void;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onOpenQuickMenu: () => void;
}

/**
 * Compact mobile navigation drawer — desktop now uses the full-width floating horizontal dock in TopBar.
 */
export function SideRail({
  activeSection,
  mobileOpen,
  quickMenuKey,
  dict,
  onSelectSection,
  onCloseMobile,
  onOpenQuickMenu,
}: SideRailProps) {
  if (!mobileOpen) return null;

  const handleSelect = (section: SectionId) => {
    onSelectSection(section);
    onCloseMobile();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="EVO Navigation"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-md"
        onClick={onCloseMobile}
      />
      <aside className="evo-modal-enter relative z-10 m-3 flex h-[calc(100%-1.5rem)] w-[300px] max-w-[85vw] flex-col justify-between overflow-hidden rounded-3xl bg-[#111216] shadow-[0_24px_80px_rgba(0,0,0,0.85)] ring-1 ring-white/[0.12]">
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
            <EvoBrandMark showTagline />
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label={dict.modal.close}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.07] text-[#F5F2EB] hover:bg-[#FF4D2E]"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="EVO Mobile" className="no-scrollbar flex-1 space-y-5 overflow-y-auto p-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.id} className="space-y-1.5">
                <p className="font-mono-tabular px-3 text-[10px] font-bold tracking-[0.18em] text-[#7E808C] uppercase">
                  {dict.sidebar.groups[group.id]}
                </p>
                <div className="space-y-1">
                  {group.sections.map((section) => {
                    const active = activeSection === section;
                    return (
                      <button
                        key={section}
                        type="button"
                        onClick={() => handleSelect(section)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex h-12 w-full items-center gap-3.5 rounded-2xl px-4 text-left text-sm font-semibold transition-colors ${
                          active
                            ? 'bg-[#FF4D2E] text-[#F5F2EB]'
                            : 'text-[#B8BAC4] hover:bg-white/[0.07] hover:text-[#F5F2EB]'
                        }`}
                      >
                        <EvoNavGlyph section={section} active={active} className="h-4.5 w-4.5" />
                        <span>{dict.nav[section]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        <div className="border-t border-white/[0.08] p-4">
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenQuickMenu();
            }}
            className="flex h-12 w-full items-center justify-between rounded-2xl bg-white/[0.07] px-4 text-xs font-semibold text-[#F5F2EB] hover:bg-white/[0.12]"
          >
            <span className="flex items-center gap-2.5">
              <SlidersHorizontal className="h-4 w-4 text-[#FF4D2E]" aria-hidden="true" />
              <span>{dict.sidebar.quickMenu}</span>
            </span>
            <ConsoleKbd>
              {quickMenuKey === 'Backquote' ? '`' : quickMenuKey.toUpperCase()}
            </ConsoleKbd>
          </button>
        </div>
      </aside>
    </div>
  );
}
