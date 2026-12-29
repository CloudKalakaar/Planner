import React, { useState } from 'react';
import {
  Calendar,
  CheckSquare,
  Cloud,
  CloudOff,
  Home,
  Menu,
  NotebookPen,
  PieChart,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import { THEMES } from '../../themes/themeConfig';
import { PageId, ThemeId } from '../../types/planner';
import { ThemeThumbnail } from '../artwork/ThemeThumbnail';
import { JOURNAL_NAV_ITEM, SIDEBAR_NAV_ITEMS } from './NavItems';

const THEME_ORDER: ThemeId[] = ['winter', 'spring', 'summer', 'autumn'];

const DOCK_ITEMS: { id: PageId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'todo', label: 'To-do', icon: CheckSquare },
  { id: 'finances', label: 'Finances', icon: PieChart },
];

export const MobileNav: React.FC = () => {
  const {
    state,
    tokens,
    activePage,
    setActivePage,
    setTheme,
    savedTimeLabel,
    driveConnected,
    driveSyncState,
    syncGoogleDrive,
    connectGoogleDrive,
    setCommandOpen,
  } = usePlanner();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navigate = (page: PageId) => {
    setActivePage(page);
    setDrawerOpen(false);
  };

  const activeLabel =
    activePage === 'journal'
      ? 'Journal'
      : SIDEBAR_NAV_ITEMS.find((i) => i.id === activePage)?.label ?? 'Planner';

  return (
    <>
      {/* Top compact header for mobile vertical orientation */}
      <header
        className="lg:hidden sticky top-0 z-30 px-4 py-2.5 backdrop-blur-xl border-b flex items-center justify-between transition-colors duration-300"
        style={{
          background: tokens.sidebarBg,
          borderColor: tokens.sidebarBorder,
          color: tokens.sidebarText,
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="font-display text-2xl font-medium leading-none"
            style={{ color: tokens.accentGold }}
          >
            {state.settings.year}
          </span>
          <span className="text-white/35">|</span>
          <span className="text-sm font-medium text-white truncate">{activeLabel}</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              driveConnected
                ? syncGoogleDrive({ isManual: true })
                : connectGoogleDrive({ interactive: true })
            }
            aria-label="Google Drive Sync"
            title={driveConnected ? 'Sync Google Drive' : 'Connect Google Drive'}
            className="p-2 rounded-xl bg-white/12 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            {driveSyncState === 'syncing' ? (
              <RefreshCw className="w-4 h-4 text-sky-300 animate-spin" />
            ) : driveConnected ? (
              <Cloud className="w-4 h-4 text-emerald-300" />
            ) : (
              <CloudOff className="w-4 h-4 text-white/65" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            aria-label="Quick search"
            className="p-2 rounded-xl bg-white/12 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => navigate('journal')}
            aria-label="Open Journal"
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              activePage === 'journal' ? 'bg-white text-slate-900' : 'bg-white/12 text-white hover:bg-white/20'
            }`}
          >
            <NotebookPen className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open full menu and themes"
            className="p-2 rounded-xl bg-white/12 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Bottom floating dock */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 px-3 pt-2 pb-[calc(0.55rem+env(safe-area-inset-bottom,0px))] backdrop-blur-xl border-t"
        style={{
          background: tokens.sidebarBg,
          borderColor: tokens.sidebarBorder,
        }}
      >
        <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
          {DOCK_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-medium transition-all cursor-pointer ${
                  isActive ? 'shadow-sm' : 'text-white/80 hover:text-white'
                }`}
                style={
                  isActive
                    ? { backgroundColor: tokens.sidebarActiveBg, color: tokens.sidebarActiveText }
                    : undefined
                }
              >
                <Icon className="w-4 h-4 mb-0.5" strokeWidth={1.9} />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-medium transition-all cursor-pointer ${
              !DOCK_ITEMS.some((d) => d.id === activePage)
                ? 'shadow-sm'
                : 'text-white/80 hover:text-white'
            }`}
            style={
              !DOCK_ITEMS.some((d) => d.id === activePage)
                ? { backgroundColor: tokens.sidebarActiveBg, color: tokens.sidebarActiveText }
                : undefined
            }
          >
            <Menu className="w-4 h-4 mb-0.5" strokeWidth={1.9} />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Slide-up More & Themes Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            className="absolute inset-0 bg-black/45 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <div
            className="relative rounded-t-3xl p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] shadow-2xl border-t max-h-[85vh] overflow-y-auto animate-page-enter"
            style={{
              background: tokens.sidebarBg,
              borderColor: tokens.sidebarBorder,
              color: tokens.sidebarText,
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-2xl font-medium" style={{ color: tokens.accentGold }}>
                  {state.settings.year} Planner
                </h2>
                <p className="text-xs text-white/70">
                  {savedTimeLabel} · {driveConnected ? 'Drive synced' : 'Local device'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-full bg-white/12 text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-5">
              {[...SIDEBAR_NAV_ITEMS, JOURNAL_NAV_ITEM].map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer text-left ${
                      isActive ? 'shadow-sm' : 'bg-white/10 text-white hover:bg-white/18'
                    }`}
                    style={
                      isActive
                        ? { backgroundColor: tokens.sidebarActiveBg, color: tokens.sidebarActiveText }
                        : undefined
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-white/15">
              <p className="text-xs uppercase tracking-wider text-white/65 mb-3">Seasonal Theme</p>
              <div className="grid grid-cols-4 gap-3 justify-items-center">
                {THEME_ORDER.map((id) => (
                  <div key={id} className="flex flex-col items-center gap-1">
                    <ThemeThumbnail
                      theme={id}
                      title={THEMES[id].name}
                      active={state.settings.theme === id}
                      onClick={() => setTheme(id)}
                    />
                    <span className="text-[10px] text-white/75 capitalize">{id}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
