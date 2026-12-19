import { useEffect, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import { SectionId } from '../types/evo';
import { Dictionary } from '../data/i18n';
import { EvoBrandMark, EvoNavGlyph } from './EvoIdentity';

export type NavGroupId = 'home' | 'play' | 'manage' | 'system';

export interface NavGroupDefinition {
  id: NavGroupId;
  sections: SectionId[];
}

/**
 * Canonical 4-group EVO navigation structure preserving all 8 sections:
 * - INICIO: home
 * - JUGAR: library, pc-games, consoles
 * - GESTIONAR: emulators, captures
 * - SISTEMA: performance, settings
 */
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

export function SideRail({
  activeSection,
  collapsed,
  mobileOpen,
  quickMenuKey,
  dict,
  onSelectSection,
  onToggleCollapse,
  onCloseMobile,
  onOpenQuickMenu,
}: SideRailProps) {
  const [expandedGroups, setExpandedGroups] = useState<Record<NavGroupId, boolean>>({
    home: true,
    play: true,
    manage: true,
    system: true,
  });

  // Always reveal the group containing the active section when navigating via shortcuts/gamepad
  useEffect(() => {
    const activeGroup = findGroupForSection(activeSection);
    setExpandedGroups((prev) => (prev[activeGroup] ? prev : { ...prev, [activeGroup]: true }));
  }, [activeSection]);

  const toggleGroup = (groupId: NavGroupId) => {
    setExpandedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const handleSelect = (section: SectionId) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const renderNavItem = (section: SectionId, isMobileDrawer: boolean) => {
    const isActive = activeSection === section;
    const isCompact = collapsed && !isMobileDrawer;

    return (
      <button
        key={section}
        type="button"
        onClick={() => handleSelect(section)}
        aria-current={isActive ? 'page' : undefined}
        title={isCompact ? dict.nav[section] : undefined}
        className={`group relative flex h-[50px] w-full items-center gap-3.5 px-4 text-left transition-all duration-150 ${
          isCompact ? 'justify-center px-0' : ''
        } ${
          isActive
            ? 'bg-gradient-to-r from-[#F5E100]/[0.12] via-white/[0.045] to-transparent text-[#F4F4F6]'
            : 'text-[#9CA3AF] hover:bg-white/[0.04] hover:text-[#F4F4F6]'
        }`}
      >
        {/* Crisp electric yellow active indicator */}
        <span
          aria-hidden="true"
          className={`absolute inset-y-2 left-0 w-[3px] origin-center bg-[#F5E100] transition-transform duration-200 ${
            isActive
              ? 'scale-y-100 shadow-[0_0_12px_rgba(245,225,0,0.5)]'
              : 'scale-y-0 group-hover:scale-y-50 group-hover:bg-white/35'
          }`}
        />

        <EvoNavGlyph
          section={section}
          active={isActive}
          className={`h-5 w-5 shrink-0 transition-transform duration-150 ${
            isActive ? 'scale-105' : 'text-[#8C93A3] group-hover:text-[#F4F4F6]'
          }`}
        />

        {!isCompact && (
          <span
            className={`truncate text-[13px] tracking-[0.08em] whitespace-nowrap ${
              isActive ? 'font-bold text-[#F4F4F6]' : 'font-semibold'
            }`}
          >
            {dict.nav[section]}
          </span>
        )}
      </button>
    );
  };

  const railBody = (isMobileDrawer: boolean) => {
    const isCompact = collapsed && !isMobileDrawer;

    return (
      <div className="flex h-full flex-col justify-between bg-[#060608] select-none">
        {/* Top Brand Header */}
        <div className="flex min-h-0 flex-1 flex-col">
          <div
            className={`flex h-16 shrink-0 items-center border-b border-white/[0.07] lg:h-[68px] ${
              isCompact ? 'justify-center px-2' : 'justify-between px-5'
            }`}
          >
            <button
              type="button"
              onClick={() => handleSelect('home')}
              aria-label="EVO CONSOLE OS Home"
              className="flex h-11 items-center whitespace-nowrap transition-opacity hover:opacity-90"
            >
              <EvoBrandMark compact={isCompact} />
            </button>

            {isMobileDrawer && (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label={dict.modal.close}
                className="flex h-11 w-11 items-center justify-center text-[#9CA3AF] hover:text-[#F4F4F6]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* 4 Collapsible Primary Navigation Groups */}
          <nav
            aria-label="EVO Primary"
            className={`no-scrollbar mt-4 flex-1 overflow-y-auto px-2 pb-4 ${
              isCompact ? 'space-y-2' : 'space-y-3'
            }`}
          >
            {NAV_GROUPS.map((group, groupIndex) => {
              const isExpanded = expandedGroups[group.id];
              const hasActiveSection = group.sections.includes(activeSection);
              const groupLabel = dict.sidebar.groups[group.id];
              const panelId = `evo-nav-group-${isMobileDrawer ? 'mobile' : 'desk'}-${group.id}`;

              return (
                <div
                  key={group.id}
                  className={groupIndex > 0 ? 'border-t border-white/[0.06] pt-2.5' : ''}
                >
                  {!isCompact && (
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.id)}
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      className={`mb-1 flex h-9 w-full items-center justify-between px-4 text-left transition-colors hover:bg-white/[0.03] ${
                        hasActiveSection && !isExpanded
                          ? 'text-[#F5E100]'
                          : 'text-[#8C93A3] hover:text-[#D1D5DB]'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-xs font-bold tracking-[0.14em]">
                        <span>{groupLabel}</span>
                        {hasActiveSection && !isExpanded && (
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-[#F5E100]"
                          />
                        )}
                      </span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
                          isExpanded ? 'rotate-0' : '-rotate-90'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  )}

                  {(isCompact || isExpanded) && (
                    <div id={panelId} className="space-y-0.5">
                      {group.sections.map((section) => renderNavItem(section, isMobileDrawer))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* Bottom Rail Actions */}
        <div className="shrink-0 space-y-1 border-t border-white/[0.07] p-2">
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenQuickMenu();
            }}
            title={isCompact ? `${dict.sidebar.quickMenu} (${quickMenuKey})` : undefined}
            className={`flex h-12 w-full items-center gap-3 px-4 text-left text-[#D1D5DB] transition-colors hover:bg-[#0EA5FF]/14 hover:text-[#0EA5FF] ${
              isCompact ? 'justify-center px-0' : 'justify-between'
            }`}
          >
            <span className="flex min-w-0 items-center gap-3">
              <SlidersHorizontal className="h-4.5 w-4.5 shrink-0 text-[#0EA5FF]" aria-hidden="true" />
              {!isCompact && (
                <span className="truncate text-xs font-semibold tracking-[0.06em] whitespace-nowrap">
                  {dict.sidebar.quickMenu}
                </span>
              )}
            </span>
            {!isCompact && (
              <kbd className="font-mono-tabular shrink-0 bg-white/[0.08] px-2 py-0.5 text-[11px] font-medium text-[#D1D5DB]">
                {quickMenuKey === 'Backquote' ? '`' : quickMenuKey.toUpperCase()}
              </kbd>
            )}
          </button>

          {!isMobileDrawer && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? dict.sidebar.expand : dict.sidebar.collapse}
              className={`flex h-11 w-full items-center gap-3 px-4 text-xs font-medium text-[#8C93A3] transition-colors hover:bg-white/[0.04] hover:text-[#F4F4F6] ${
                isCompact ? 'justify-center px-0' : ''
              }`}
            >
              {collapsed ? (
                <ChevronRight className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              ) : (
                <>
                  <ChevronLeft className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                  <span className="truncate whitespace-nowrap">{dict.sidebar.collapse}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop persistent side rail */}
      <aside
        aria-label="EVO Navigation"
        className={`sticky top-0 z-30 hidden h-screen shrink-0 border-r border-white/[0.08] bg-[#060608] transition-[width] duration-200 lg:block ${
          collapsed ? 'w-[82px]' : 'w-[272px] 2xl:w-[292px]'
        }`}
      >
        {railBody(false)}
      </aside>

      {/* Mobile & compact viewport slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="EVO Navigation"
        >
          <div
            className="fixed inset-0 bg-[#040406]/80 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="evo-modal-enter relative z-10 h-full w-[288px] max-w-[84vw] border-r border-white/[0.1] bg-[#060608] shadow-[16px_0_48px_rgba(0,0,0,0.75)]">
            {railBody(true)}
          </aside>
        </div>
      )}
    </>
  );
}
