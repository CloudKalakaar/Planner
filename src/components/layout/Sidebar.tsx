import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import { THEMES } from '../../themes/themeConfig';
import { ThemeId } from '../../types/planner';
import { ThemeThumbnail } from '../artwork/ThemeThumbnail';
import { SIDEBAR_NAV_ITEMS } from './NavItems';

const THEME_ORDER: ThemeId[] = ['winter', 'spring', 'summer', 'autumn'];

export const Sidebar: React.FC = () => {
  const {
    state,
    tokens,
    activePage,
    setActivePage,
    setTheme,
    updateState,
    savedTimeLabel,
    folderBackupName,
  } = usePlanner();

  const collapsed = state.settings.sidebarCollapsed;

  const toggleCollapse = () => {
    updateState((prev) => ({
      ...prev,
      settings: { ...prev.settings, sidebarCollapsed: !prev.settings.sidebarCollapsed },
    }));
  };

  return (
    <aside
      aria-label="Primary Sidebar Navigation"
      className={`hidden lg:flex flex-col shrink-0 rounded-[24px] p-4 shadow-[0_20px_48px_-14px_rgba(12,20,24,0.38)] border backdrop-blur-xl transition-all duration-300 sticky top-4 h-[calc(100vh-2rem)] ${
        collapsed ? 'w-[78px] items-center px-2.5' : 'w-[228px]'
      }`}
      style={{
        background: tokens.sidebarBg,
        borderColor: tokens.sidebarBorder,
        color: tokens.sidebarText,
      }}
    >
      {/* Header: Year + Collapse button */}
      <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between px-1.5'} mb-4`}>
        {!collapsed && (
          <span
            className="font-display text-3xl font-medium tracking-wide select-none"
            style={{ color: tokens.accentGold }}
          >
            {state.settings.year}
          </span>
        )}
        <button
          type="button"
          onClick={toggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 flex flex-col gap-1 overflow-y-auto pr-0.5 w-full">
        {SIDEBAR_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActivePage(item.id)}
              title={collapsed ? item.label : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium transition-all duration-200 cursor-pointer w-full ${
                collapsed ? 'justify-center px-0' : 'text-left'
              } ${
                isActive
                  ? 'shadow-sm'
                  : 'text-white/85 hover:text-white hover:bg-white/10'
              }`}
              style={
                isActive
                  ? { backgroundColor: tokens.sidebarActiveBg, color: tokens.sidebarActiveText }
                  : undefined
              }
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.8} />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Footer: 4 Theme Thumbnails + Save status */}
      <div className="pt-3 mt-2 border-t border-white/12 w-full">
        <div
          className={`grid gap-2 ${
            collapsed ? 'grid-cols-1 justify-items-center' : 'grid-cols-4 justify-items-center'
          }`}
        >
          {THEME_ORDER.map((id) => (
            <ThemeThumbnail
              key={id}
              theme={id}
              title={THEMES[id].name}
              active={state.settings.theme === id}
              onClick={() => setTheme(id)}
            />
          ))}
        </div>

        {!collapsed && (
          <div className="mt-3 px-1 text-[11px] leading-snug text-white/65 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-300/90 inline-block" />
              <span>{savedTimeLabel}</span>
            </div>
            <div className="truncate text-white/50">
              {folderBackupName ? `Folder: ${folderBackupName}` : 'Folder copy is off'}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
