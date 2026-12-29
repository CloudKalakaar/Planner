import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createBlankState, createDefaultState } from '../data/defaultState';
import { THEMES, ThemeTokens } from '../themes/themeConfig';
import { PageId, PlannerState, ThemeId } from '../types/planner';
import { formatClock } from '../utils/dateUtils';
import {
  STORAGE_KEY,
  loadPlannerState,
  normalizePlannerState,
  savePlannerState,
  writeBackupToDirectory,
} from '../utils/storage';

interface PlannerContextValue {
  state: PlannerState;
  tokens: ThemeTokens;
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  calendarFocusDate: string | null;
  setCalendarFocusDate: (iso: string | null) => void;
  now: Date;
  saveStatus: 'saving' | 'saved';
  savedTimeLabel: string;
  folderBackupName: string | null;
  connectFolderBackup: () => Promise<boolean>;
  disconnectFolderBackup: () => void;
  updateState: (updater: (prev: PlannerState) => PlannerState) => void;
  setTheme: (theme: ThemeId) => void;
  replaceFullState: (next: PlannerState) => void;
  resetToDemo: () => void;
  clearToBlank: () => void;
  reminderBannerVisible: boolean;
  dismissReminderBanner: () => void;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

export const PlannerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PlannerState>(() => loadPlannerState());
  const [activePage, setActivePageState] = useState<PageId>(() => {
    const hash = window.location.hash.replace('#', '') as PageId;
    const valid: PageId[] = [
      'home', 'calendar', 'todo', 'goals', 'habits', 'health',
      'fitness', 'finances', 'notes', 'journal', 'settings',
    ];
    return valid.includes(hash) ? hash : 'home';
  });
  const [calendarFocusDate, setCalendarFocusDate] = useState<string | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());
  const [saveStatus, setSaveStatus] = useState<'saving' | 'saved'>('saved');
  const [folderBackupName, setFolderBackupName] = useState<string | null>(null);
  const [reminderBannerVisible, setReminderBannerVisible] = useState(false);

  const dirHandleRef = useRef<FileSystemDirectoryHandle | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const latestStateRef = useRef<PlannerState>(state);
  const lastReminderMinuteRef = useRef<string>('');

  latestStateRef.current = state;

  const setActivePage = useCallback((page: PageId) => {
    setActivePageState(page);
    if (window.location.hash !== `#${page}`) {
      window.history.replaceState(null, '', `#${page}`);
    }
  }, []);

  // Keep clock fresh every 15s and check journal reminder
  useEffect(() => {
    const tick = () => {
      const current = new Date();
      setNow(current);

      const s = latestStateRef.current.settings;
      if (s.journalReminderEnabled && s.journalReminderTime) {
        const hhmm = `${String(current.getHours()).padStart(2, '0')}:${String(current.getMinutes()).padStart(2, '0')}`;
        const dayKey = `${current.toDateString()}_${hhmm}`;
        if (hhmm === s.journalReminderTime && lastReminderMinuteRef.current !== dayKey) {
          lastReminderMinuteRef.current = dayKey;
          setReminderBannerVisible(true);
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('2027 Life Planner — Journal Reminder', {
              body: 'Take a quiet minute to jot down a thought for today.',
            });
          }
        }
      }
    };
    const interval = window.setInterval(tick, 15000);
    return () => window.clearInterval(interval);
  }, []);

  // Sync changes across tabs via storage event
  useEffect(() => {
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === STORAGE_KEY && ev.newValue) {
        try {
          const parsed = JSON.parse(ev.newValue) as Partial<PlannerState>;
          setState(normalizePlannerState(parsed));
        } catch {
          // ignore invalid external writes
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Ensure pending save flushes on tab hide / unload
  useEffect(() => {
    const flush = () => {
      savePlannerState(latestStateRef.current);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('beforeunload', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const persistNow = useCallback((next: PlannerState) => {
    setSaveStatus('saving');
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    savePlannerState(next);
    saveTimerRef.current = window.setTimeout(async () => {
      if (dirHandleRef.current) {
        await writeBackupToDirectory(dirHandleRef.current, latestStateRef.current);
      }
      setSaveStatus('saved');
    }, 320);
  }, []);

  const updateState = useCallback(
    (updater: (prev: PlannerState) => PlannerState) => {
      setState((prev) => {
        const nextRaw = updater(prev);
        const next: PlannerState = {
          ...nextRaw,
          lastSavedAt: new Date().toISOString(),
        };
        persistNow(next);
        return next;
      });
    },
    [persistNow]
  );

  const setTheme = useCallback(
    (theme: ThemeId) => {
      updateState((prev) => ({
        ...prev,
        settings: { ...prev.settings, theme },
      }));
    },
    [updateState]
  );

  const replaceFullState = useCallback(
    (next: PlannerState) => {
      const normalized = normalizePlannerState({ ...next, lastSavedAt: new Date().toISOString() });
      setState(normalized);
      persistNow(normalized);
    },
    [persistNow]
  );

  const resetToDemo = useCallback(() => {
    const demo = createDefaultState(new Date());
    setState(demo);
    persistNow(demo);
  }, [persistNow]);

  const clearToBlank = useCallback(() => {
    const blank = createBlankState(latestStateRef.current.settings);
    setState(blank);
    persistNow(blank);
  }, [persistNow]);

  const connectFolderBackup = useCallback(async () => {
    if (!window.showDirectoryPicker) return false;
    try {
      const handle = await window.showDirectoryPicker();
      dirHandleRef.current = handle;
      setFolderBackupName(handle.name);
      await writeBackupToDirectory(handle, latestStateRef.current);
      return true;
    } catch {
      return false;
    }
  }, []);

  const disconnectFolderBackup = useCallback(() => {
    dirHandleRef.current = null;
    setFolderBackupName(null);
  }, []);

  const tokens = THEMES[state.settings.theme];

  const savedTimeLabel = useMemo(() => {
    if (saveStatus === 'saving') return 'Saving...';
    const savedDate = new Date(state.lastSavedAt);
    if (Number.isNaN(savedDate.getTime())) return 'Saves as you type';
    return `Saved ${formatClock(savedDate, state.settings.timeFormat)}`;
  }, [saveStatus, state.lastSavedAt, state.settings.timeFormat]);

  const value: PlannerContextValue = {
    state,
    tokens,
    activePage,
    setActivePage,
    calendarFocusDate,
    setCalendarFocusDate,
    now,
    saveStatus,
    savedTimeLabel,
    folderBackupName,
    connectFolderBackup,
    disconnectFolderBackup,
    updateState,
    setTheme,
    replaceFullState,
    resetToDemo,
    clearToBlank,
    reminderBannerVisible,
    dismissReminderBanner: () => setReminderBannerVisible(false),
  };

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
};

export function usePlanner(): PlannerContextValue {
  const ctx = useContext(PlannerContext);
  if (!ctx) {
    throw new Error('usePlanner must be used within PlannerProvider');
  }
  return ctx;
}
