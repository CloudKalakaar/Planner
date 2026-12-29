import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createEmptyState, createShowcaseState } from '../data/defaultState';
import { THEMES, ThemeTokens } from '../themes/themeConfig';
import { PageId, PlannerState, ThemeId } from '../types/planner';
import { formatClock } from '../utils/dateUtils';
import {
  isGDriveSessionActive,
  mergePlannerStates,
  requestGoogleOAuthToken,
  revokeGoogleOAuthToken,
  syncPlannerWithGoogleDrive,
} from '../utils/gdriveSync';
import {
  STORAGE_KEY,
  loadPlannerState,
  normalizePlannerState,
  savePlannerState,
  writeBackupToDirectory,
} from '../utils/storage';

export interface ToastItem {
  id: string;
  message: string;
  kind: 'info' | 'success' | 'warning' | 'error';
}

export type DriveSyncState = 'idle' | 'syncing' | 'synced' | 'expired' | 'error';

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
  updateState: (updater: (prev: PlannerState) => PlannerState, options?: { skipDriveSync?: boolean }) => void;
  markDeleted: (id: string) => void;
  setTheme: (theme: ThemeId) => void;
  replaceFullState: (next: PlannerState) => void;
  loadShowcaseDemo: () => void;
  clearToBlank: () => void;
  reminderBannerVisible: boolean;
  dismissReminderBanner: () => void;
  // Google Drive Cloud Sync
  driveConnected: boolean;
  driveSyncState: DriveSyncState;
  connectGoogleDrive: (options?: { interactive?: boolean }) => Promise<boolean>;
  disconnectGoogleDrive: () => void;
  syncGoogleDrive: (options?: { isManual?: boolean; silent?: boolean; forceUpload?: boolean }) => Promise<void>;
  toggleDriveAutoSync: (enabled: boolean) => void;
  pendingAccountSwitch: { email: string; accessToken: string; tokenExpiry: number } | null;
  confirmAccountSwitch: (accept: boolean) => void;
  // Toasts & Command Palette
  toasts: ToastItem[];
  pushToast: (message: string, kind?: ToastItem['kind']) => void;
  commandOpen: boolean;
  setCommandOpen: React.Dispatch<React.SetStateAction<boolean>>;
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

  const [driveSyncState, setDriveSyncState] = useState<DriveSyncState>('idle');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [commandOpen, setCommandOpen] = useState(false);
  const [pendingAccountSwitch, setPendingAccountSwitch] = useState<{
    email: string;
    accessToken: string;
    tokenExpiry: number;
  } | null>(null);

  const dirHandleRef = useRef<FileSystemDirectoryHandle | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const autoDriveTimerRef = useRef<number | null>(null);
  const isDriveSyncInFlightRef = useRef(false);
  const latestStateRef = useRef<PlannerState>(state);
  const lastReminderMinuteRef = useRef<string>('');

  latestStateRef.current = state;
  const driveConnected = isGDriveSessionActive(state);

  const pushToast = useCallback((message: string, kind: ToastItem['kind'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const setActivePage = useCallback((page: PageId) => {
    setActivePageState(page);
    if (window.location.hash !== `#${page}`) {
      window.history.replaceState(null, '', `#${page}`);
    }
  }, []);

  // Keyboard shortcut Ctrl+K / Cmd+K for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Live clock + journal reminder timer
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
              body: 'Take a quiet minute to reflect on your day.',
            });
          }
        }
      }
    };
    const interval = window.setInterval(tick, 15000);
    return () => window.clearInterval(interval);
  }, []);

  // Multi-tab sync via localStorage storage event
  useEffect(() => {
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === STORAGE_KEY && ev.newValue) {
        try {
          const parsed = JSON.parse(ev.newValue) as Partial<PlannerState>;
          setState(normalizePlannerState(parsed));
        } catch {
          // ignore invalid writes
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Flush save on page hide / unload
  useEffect(() => {
    const flush = () => savePlannerState(latestStateRef.current);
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

  const syncGoogleDrive = useCallback(
    async ({
      isManual = false,
      silent = false,
      forceUpload = false,
    }: { isManual?: boolean; silent?: boolean; forceUpload?: boolean } = {}) => {
      if (isDriveSyncInFlightRef.current) {
        if (isManual && !silent) pushToast('Cloud sync already in progress...', 'info');
        return;
      }
      const cur = latestStateRef.current;
      if (!isGDriveSessionActive(cur)) {
        if (isManual && !silent) {
          pushToast('Please connect your Google account to sync.', 'warning');
        }
        return;
      }

      isDriveSyncInFlightRef.current = true;
      setDriveSyncState('syncing');
      if (isManual && !silent) pushToast('Syncing incrementally with Google Drive...', 'info');

      try {
        const res = await syncPlannerWithGoogleDrive(cur, { forceUpload });
        if (res.status === 'unauthorized') {
          setDriveSyncState('expired');
          setState((prev) => {
            const cleared: PlannerState = {
              ...prev,
              gdrive: { ...prev.gdrive, accessToken: '', tokenExpiry: 0 },
            };
            savePlannerState(cleared);
            return cleared;
          });
          if (isManual && !silent) {
            pushToast('Google session expired. Tap Reconnect to continue syncing.', 'warning');
          }
          return;
        }

        // If user edited locally while network request was in-flight, merge again cleanly!
        const finalMerged =
          latestStateRef.current.lastSavedAt !== cur.lastSavedAt
            ? mergePlannerStates(latestStateRef.current, res.mergedState)
            : res.mergedState;

        setState(finalMerged);
        savePlannerState(finalMerged);
        setDriveSyncState('synced');

        if (isManual && !silent) {
          pushToast(
            res.pulledFromCloud
              ? 'Synced & merged across devices via Google Drive'
              : 'Backed up to Google Drive successfully',
            'success'
          );
        }
      } catch (err) {
        setDriveSyncState('error');
        if (isManual && !silent) {
          pushToast(
            `Google Drive sync error: ${err instanceof Error ? err.message : 'Network error'}`,
            'error'
          );
        }
      } finally {
        isDriveSyncInFlightRef.current = false;
      }
    },
    [pushToast]
  );

  const scheduleAutoDriveSync = useCallback(() => {
    if (autoDriveTimerRef.current) {
      window.clearTimeout(autoDriveTimerRef.current);
    }
    const cur = latestStateRef.current;
    if (!cur.gdrive?.autoSync || !isGDriveSessionActive(cur)) return;

    autoDriveTimerRef.current = window.setTimeout(() => {
      syncGoogleDrive({ silent: true });
    }, 3000);
  }, [syncGoogleDrive]);

  // Startup Google Drive background sync or silent token refresh
  useEffect(() => {
    const cur = latestStateRef.current;
    if (isGDriveSessionActive(cur)) {
      const t = window.setTimeout(() => {
        syncGoogleDrive({ silent: true });
      }, 1200);
      return () => window.clearTimeout(t);
    } else if (cur.gdrive?.lockedEmail || cur.gdrive?.userEmail) {
      const t = window.setTimeout(async () => {
        try {
          const auth = await requestGoogleOAuthToken({
            clientId: cur.gdrive.clientId,
            emailHint: cur.gdrive.lockedEmail || cur.gdrive.userEmail,
            prompt: '',
          });
          setState((prev) => {
            const next: PlannerState = {
              ...prev,
              gdrive: {
                ...prev.gdrive,
                accessToken: auth.accessToken,
                tokenExpiry: auth.tokenExpiry,
                userEmail: auth.email || prev.gdrive.userEmail,
              },
            };
            savePlannerState(next);
            return next;
          });
          window.setTimeout(() => syncGoogleDrive({ silent: true }), 400);
        } catch {
          setDriveSyncState('expired');
        }
      }, 1800);
      return () => window.clearTimeout(t);
    }
  }, [syncGoogleDrive]);

  // Auto-sync when device comes back online or tab refocuses
  useEffect(() => {
    const onOnlineOrFocus = () => {
      const cur = latestStateRef.current;
      if (cur.gdrive?.autoSync && isGDriveSessionActive(cur)) {
        syncGoogleDrive({ silent: true });
      }
    };
    window.addEventListener('online', onOnlineOrFocus);
    window.addEventListener('focus', onOnlineOrFocus);
    return () => {
      window.removeEventListener('online', onOnlineOrFocus);
      window.removeEventListener('focus', onOnlineOrFocus);
    };
  }, [syncGoogleDrive]);

  const persistNow = useCallback(
    (next: PlannerState, skipDriveSync = false) => {
      setSaveStatus('saving');
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      savePlannerState(next);
      saveTimerRef.current = window.setTimeout(async () => {
        if (dirHandleRef.current) {
          await writeBackupToDirectory(dirHandleRef.current, latestStateRef.current);
        }
        setSaveStatus('saved');
      }, 280);

      if (!skipDriveSync) {
        scheduleAutoDriveSync();
      }
    },
    [scheduleAutoDriveSync]
  );

  const updateState = useCallback(
    (updater: (prev: PlannerState) => PlannerState, options?: { skipDriveSync?: boolean }) => {
      setState((prev) => {
        const nextRaw = updater(prev);
        const next: PlannerState = {
          ...nextRaw,
          lastSavedAt: new Date().toISOString(),
        };
        persistNow(next, options?.skipDriveSync);
        return next;
      });
    },
    [persistNow]
  );

  const markDeleted = useCallback(
    (id: string) => {
      const ts = new Date().toISOString();
      updateState((prev) => ({
        ...prev,
        deletedIds: { ...(prev.deletedIds || {}), [id]: ts },
      }));
    },
    [updateState]
  );

  const applyAuthenticatedGoogleDrive = useCallback(
    async (email: string, accessToken: string, tokenExpiry: number) => {
      setState((prev) => {
        const next: PlannerState = {
          ...prev,
          gdrive: {
            ...prev.gdrive,
            accessToken,
            tokenExpiry,
            userEmail: email || prev.gdrive.userEmail,
            lockedEmail: email || prev.gdrive.lockedEmail,
            autoSync: true,
          },
        };
        savePlannerState(next);
        latestStateRef.current = next;
        return next;
      });

      pushToast(`Connected to ${email || 'Google Drive'}`, 'success');
      await syncGoogleDrive({ isManual: true });
    },
    [pushToast, syncGoogleDrive]
  );

  const connectGoogleDrive = useCallback(
    async ({ interactive = true }: { interactive?: boolean } = {}) => {
      const cur = latestStateRef.current;
      const hint = cur.gdrive.lockedEmail || cur.gdrive.userEmail || '';
      try {
        const auth = await requestGoogleOAuthToken({
          clientId: cur.gdrive.clientId,
          emailHint: hint || undefined,
          prompt: interactive ? (hint ? '' : 'select_account') : '',
        });

        if (cur.gdrive.lockedEmail && auth.email && cur.gdrive.lockedEmail !== auth.email) {
          setPendingAccountSwitch(auth);
          return false;
        }

        await applyAuthenticatedGoogleDrive(auth.email, auth.accessToken, auth.tokenExpiry);
        return true;
      } catch (err) {
        if (interactive) {
          pushToast(
            err instanceof Error ? err.message : 'Google Drive connection failed.',
            'error'
          );
        }
        return false;
      }
    },
    [applyAuthenticatedGoogleDrive, pushToast]
  );

  const confirmAccountSwitch = useCallback(
    async (accept: boolean) => {
      const pending = pendingAccountSwitch;
      setPendingAccountSwitch(null);
      if (!pending) return;

      if (!accept) {
        revokeGoogleOAuthToken(pending.accessToken);
        pushToast('Kept existing locked Google Drive account.', 'info');
        return;
      }

      // Reset fileId when switching accounts so we search the new account's Drive
      setState((prev) => {
        const next = { ...prev, gdrive: { ...prev.gdrive, fileId: null } };
        latestStateRef.current = next;
        return next;
      });
      await applyAuthenticatedGoogleDrive(pending.email, pending.accessToken, pending.tokenExpiry);
    },
    [applyAuthenticatedGoogleDrive, pendingAccountSwitch, pushToast]
  );

  const disconnectGoogleDrive = useCallback(() => {
    const token = latestStateRef.current.gdrive.accessToken;
    if (token) revokeGoogleOAuthToken(token);

    updateState(
      (prev) => ({
        ...prev,
        gdrive: {
          ...prev.gdrive,
          accessToken: '',
          tokenExpiry: 0,
          userEmail: '',
          lockedEmail: '',
          fileId: null,
        },
      }),
      { skipDriveSync: true }
    );
    setDriveSyncState('idle');
    pushToast('Signed out of Google Drive on this device. Local data kept safe.', 'info');
  }, [pushToast, updateState]);

  const toggleDriveAutoSync = useCallback(
    (enabled: boolean) => {
      updateState(
        (prev) => ({
          ...prev,
          gdrive: { ...prev.gdrive, autoSync: enabled },
        }),
        { skipDriveSync: !enabled }
      );
      if (enabled && isGDriveSessionActive(latestStateRef.current)) {
        syncGoogleDrive({ isManual: false, silent: true });
      }
      pushToast(enabled ? 'Google Drive auto-sync enabled' : 'Auto-sync paused', 'info');
    },
    [pushToast, syncGoogleDrive, updateState]
  );

  const setTheme = useCallback(
    (theme: ThemeId) => {
      updateState((prev) => ({
        ...prev,
        settings: { ...prev.settings, theme, updatedAt: new Date().toISOString() },
      }));
    },
    [updateState]
  );

  const replaceFullState = useCallback(
    (next: PlannerState) => {
      const normalized = normalizePlannerState({
        ...next,
        lastSavedAt: new Date().toISOString(),
        gdrive: latestStateRef.current.gdrive,
      });
      setState(normalized);
      persistNow(normalized);
    },
    [persistNow]
  );

  const loadShowcaseDemo = useCallback(() => {
    const demo = createShowcaseState(
      new Date(),
      { ...latestStateRef.current.settings, onboardingCompleted: true },
      latestStateRef.current.gdrive
    );
    setState(demo);
    persistNow(demo);
    pushToast('Sample showcase entries loaded.', 'success');
  }, [persistNow, pushToast]);

  const clearToBlank = useCallback(() => {
    const blank = createEmptyState(
      { ...latestStateRef.current.settings, onboardingCompleted: true },
      latestStateRef.current.gdrive
    );
    setState(blank);
    persistNow(blank);
    pushToast('Planner cleared to blank slate.', 'info');
  }, [persistNow, pushToast]);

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
    markDeleted,
    setTheme,
    replaceFullState,
    loadShowcaseDemo,
    clearToBlank,
    reminderBannerVisible,
    dismissReminderBanner: () => setReminderBannerVisible(false),
    driveConnected,
    driveSyncState,
    connectGoogleDrive,
    disconnectGoogleDrive,
    syncGoogleDrive,
    toggleDriveAutoSync,
    pendingAccountSwitch,
    confirmAccountSwitch,
    toasts,
    pushToast,
    commandOpen,
    setCommandOpen,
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
