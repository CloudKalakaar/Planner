import React, { useEffect, useMemo, useState } from 'react';
import {
  Cloud,
  CornerDownLeft,
  NotebookPen,
  Search,
  Sparkles,
  StickyNote,
  CheckSquare,
  X,
} from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import { THEMES } from '../../themes/themeConfig';
import { PageId, ThemeId } from '../../types/planner';
import { JOURNAL_NAV_ITEM, SIDEBAR_NAV_ITEMS } from '../layout/NavItems';

interface CommandItem {
  id: string;
  group: string;
  label: string;
  subtitle?: string;
  icon: React.ReactNode;
  action: () => void;
}

export const CommandPalette: React.FC = () => {
  const {
    state,
    commandOpen,
    setCommandOpen,
    setActivePage,
    setTheme,
    syncGoogleDrive,
    connectGoogleDrive,
    driveConnected,
  } = usePlanner();

  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!commandOpen) {
      setQuery('');
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCommandOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandOpen, setCommandOpen]);

  const items = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: CommandItem[] = [];

    // Pages
    [...SIDEBAR_NAV_ITEMS, JOURNAL_NAV_ITEM].forEach((nav) => {
      const Icon = nav.icon;
      list.push({
        id: `nav-${nav.id}`,
        group: 'Navigate',
        label: `Go to ${nav.label}`,
        icon: <Icon className="w-4 h-4 text-slate-500" />,
        action: () => {
          setActivePage(nav.id as PageId);
          setCommandOpen(false);
        },
      });
    });

    // Quick actions
    list.push({
      id: 'act-drive',
      group: 'Quick Actions',
      label: driveConnected ? 'Sync with Google Drive now' : 'Connect Google Drive Sync',
      subtitle: state.gdrive.lockedEmail || 'Multi-device incremental merge',
      icon: <Cloud className="w-4 h-4 text-sky-600" />,
      action: () => {
        setCommandOpen(false);
        if (driveConnected) {
          syncGoogleDrive({ isManual: true });
        } else {
          connectGoogleDrive({ interactive: true });
        }
      },
    });

    (['winter', 'spring', 'summer', 'autumn'] as ThemeId[]).forEach((t) => {
      list.push({
        id: `theme-${t}`,
        group: 'Themes',
        label: `Switch theme to ${THEMES[t].name}`,
        subtitle: THEMES[t].subtitle,
        icon: <Sparkles className="w-4 h-4 text-amber-600" />,
        action: () => {
          setTheme(t);
          setCommandOpen(false);
        },
      });
    });

    // Search content when user types
    if (q) {
      state.todos
        .filter((t) => t.title.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((t) => {
          list.push({
            id: `todo-${t.id}`,
            group: 'To-do Tasks',
            label: t.title,
            subtitle: t.completed ? 'Completed' : t.dueDate ? `Due ${t.dueDate}` : 'Open task',
            icon: <CheckSquare className="w-4 h-4 text-emerald-600" />,
            action: () => {
              setActivePage('todo');
              setCommandOpen(false);
            },
          });
        });

      state.notes
        .filter((n) => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((n) => {
          list.push({
            id: `note-${n.id}`,
            group: 'Notes',
            label: n.title || 'Untitled note',
            subtitle: n.folder,
            icon: <StickyNote className="w-4 h-4 text-amber-600" />,
            action: () => {
              setActivePage('notes');
              setCommandOpen(false);
            },
          });
        });

      state.journalEntries
        .filter((j) => j.title.toLowerCase().includes(q) || j.body.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((j) => {
          list.push({
            id: `jr-${j.id}`,
            group: 'Journal Entries',
            label: j.title,
            subtitle: j.body.slice(0, 60),
            icon: <NotebookPen className="w-4 h-4 text-rose-600" />,
            action: () => {
              setActivePage('journal');
              setCommandOpen(false);
            },
          });
        });
    }

    return list.filter(
      (item) =>
        !q ||
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.subtitle?.toLowerCase().includes(q) ?? false)
    );
  }, [
    query,
    setActivePage,
    setCommandOpen,
    driveConnected,
    state.gdrive.lockedEmail,
    syncGoogleDrive,
    connectGoogleDrive,
    setTheme,
    state.todos,
    state.notes,
    state.journalEntries,
  ]);

  if (!commandOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4">
      <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs" onClick={() => setCommandOpen(false)} />

      <div className="relative w-full max-w-lg rounded-2xl bg-[#FAF8F4]/95 backdrop-blur-2xl border border-white/85 shadow-2xl overflow-hidden animate-page-enter">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200/75">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a page, search notes/tasks/journal, or switch theme..."
            className="flex-1 bg-transparent text-sm text-slate-900 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandOpen(false)}
            aria-label="Close quick command palette"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">No matching commands or entries.</div>
          ) : (
            items.slice(0, 14).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-900/5 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="shrink-0">{item.icon}</span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-800 truncate">{item.label}</div>
                    {item.subtitle && (
                      <div className="text-[11px] text-slate-500 truncate">{item.subtitle}</div>
                    )}
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 shrink-0 flex items-center gap-1">
                  {item.group}
                  <CornerDownLeft className="w-3 h-3 opacity-0 group-hover:opacity-100" />
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
