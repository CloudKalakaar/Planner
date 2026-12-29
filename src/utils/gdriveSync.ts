import { DEFAULT_GDRIVE_CLIENT_ID } from '../data/defaultState';
import {
  FinanceBudget,
  HabitItem,
  HealthDayLog,
  PlannerState,
} from '../types/planner';
import { normalizePlannerState, stripTokensForExport } from './storage';

export const GDRIVE_BACKUP_FILENAME = 'LifePlanner_2027_Cloud_Backup.json';
const GDRIVE_SCOPES =
  'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email';

export interface DriveRevisionInfo {
  id: string;
  modifiedTime: string;
  size?: string;
}

function parseMs(iso?: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Bidirectional incremental merge across multiple devices.
 * Respects per-entity `updatedAt` timestamps and `deletedIds` tombstones
 * so edits on Device A and Device B combine without losing data or resurrecting deleted entries.
 */
export function mergePlannerStates(local: PlannerState, remoteRaw: Partial<PlannerState>): PlannerState {
  const remote = normalizePlannerState(remoteRaw);

  // 1. Merge deletedIds tombstones (newest deletion timestamp wins)
  const mergedDeletedIds: Record<string, string> = { ...(local.deletedIds || {}) };
  for (const [id, ts] of Object.entries(remote.deletedIds || {})) {
    if (!mergedDeletedIds[id] || parseMs(ts) > parseMs(mergedDeletedIds[id])) {
      mergedDeletedIds[id] = ts;
    }
  }

  // Generic timestamp-aware entity array merger
  function mergeById<T extends { id: string; updatedAt?: string; createdAt?: string }>(
    localArr: T[],
    remoteArr: T[],
    customMerge?: (a: T, b: T) => T
  ): T[] {
    const map = new Map<string, T>();

    const accept = (item: T) => {
      if (!item || !item.id) return;
      const itemTime = Math.max(parseMs(item.updatedAt), parseMs(item.createdAt));
      const delTime = parseMs(mergedDeletedIds[item.id]);
      if (delTime && delTime >= itemTime) return; // Deleted after last edit

      const existing = map.get(item.id);
      if (!existing) {
        map.set(item.id, item);
        return;
      }

      if (customMerge) {
        map.set(item.id, customMerge(existing, item));
        return;
      }

      const existTime = Math.max(parseMs(existing.updatedAt), parseMs(existing.createdAt));
      map.set(item.id, itemTime >= existTime ? { ...existing, ...item } : { ...item, ...existing });
    };

    localArr.forEach(accept);
    remoteArr.forEach(accept);
    return Array.from(map.values());
  }

  // Special habit merge: union completedDates unless explicitly older, preserving streak edits from both devices
  const mergeHabit = (loc: HabitItem, rem: HabitItem): HabitItem => {
    const locTime = parseMs(loc.updatedAt);
    const remTime = parseMs(rem.updatedAt);
    const primary = remTime >= locTime ? rem : loc;
    const unionDates = Array.from(new Set([...(loc.completedDates || []), ...(rem.completedDates || [])])).sort();
    return {
      ...primary,
      completedDates: unionDates,
      updatedAt: new Date(Math.max(locTime, remTime, Date.now())).toISOString(),
    };
  };

  // Merge Health Logs per YYYY-MM-DD
  const mergedHealthLogs: Record<string, HealthDayLog> = {};
  const allHealthDates = new Set([
    ...Object.keys(local.healthLogs || {}),
    ...Object.keys(remote.healthLogs || {}),
  ]);
  for (const dateKey of allHealthDates) {
    const loc = local.healthLogs[dateKey];
    const rem = remote.healthLogs[dateKey];
    if (loc && !rem) {
      mergedHealthLogs[dateKey] = loc;
    } else if (!loc && rem) {
      mergedHealthLogs[dateKey] = rem;
    } else if (loc && rem) {
      const locTime = parseMs(loc.updatedAt);
      const remTime = parseMs(rem.updatedAt);
      const primary = remTime >= locTime ? rem : loc;
      const secondary = remTime >= locTime ? loc : rem;
      mergedHealthLogs[dateKey] = {
        ...secondary,
        ...primary,
        steps: Math.max(loc.steps || 0, rem.steps || 0) === 0 ? 0 : primary.steps,
        waterCups: primary.waterCups ?? secondary.waterCups ?? 0,
        mood: primary.mood ?? secondary.mood ?? null,
        checkInNote: primary.checkInNote || secondary.checkInNote || '',
      };
    }
  }

  // Merge Budgets by category
  const budgetMap = new Map<string, FinanceBudget>();
  for (const b of local.budgets || []) budgetMap.set(b.category, b);
  for (const b of remote.budgets || []) {
    const existing = budgetMap.get(b.category);
    if (!existing || parseMs(b.updatedAt) > parseMs(existing.updatedAt)) {
      budgetMap.set(b.category, b);
    }
  }

  // Merge Settings: prefer whichever device edited settings more recently, while keeping local device session/UI prefs intact
  const locSettingsTime = parseMs(local.settings.updatedAt);
  const remSettingsTime = parseMs(remote.settings.updatedAt);
  const remoteHasUser = Boolean(remote.settings.userName || remote.settings.onboardingCompleted);
  const localHasUser = Boolean(local.settings.userName || local.settings.onboardingCompleted);

  const primarySettings =
    !localHasUser && remoteHasUser
      ? remote.settings
      : remSettingsTime > locSettingsTime
      ? remote.settings
      : local.settings;

  const secondarySettings = primarySettings === remote.settings ? local.settings : remote.settings;

  const mergedSettings = {
    ...secondarySettings,
    ...primarySettings,
    userName: primarySettings.userName || secondarySettings.userName || '',
    onboardingCompleted: Boolean(local.settings.onboardingCompleted || remote.settings.onboardingCompleted),
    sidebarCollapsed: local.settings.sidebarCollapsed,
  };

  return {
    version: Math.max(local.version || 2, remote.version || 2),
    lastSavedAt: new Date().toISOString(),
    settings: mergedSettings,
    gdrive: {
      ...local.gdrive,
      clientId: local.gdrive.clientId || DEFAULT_GDRIVE_CLIENT_ID,
      fileId: local.gdrive.fileId || remote.gdrive.fileId || null,
      lastSyncTime: new Date().toISOString(),
    },
    deletedIds: mergedDeletedIds,
    events: mergeById(local.events, remote.events),
    todoLists: mergeById(local.todoLists, remote.todoLists),
    todos: mergeById(local.todos, remote.todos),
    goals: mergeById(local.goals, remote.goals),
    habits: mergeById(local.habits, remote.habits, mergeHabit),
    healthLogs: mergedHealthLogs,
    workouts: mergeById(local.workouts, remote.workouts),
    transactions: mergeById(local.transactions, remote.transactions),
    budgets: Array.from(budgetMap.values()),
    netWorthAccounts: mergeById(local.netWorthAccounts, remote.netWorthAccounts),
    notes: mergeById(local.notes, remote.notes),
    journalEntries: mergeById(local.journalEntries, remote.journalEntries),
  };
}

export function isGDriveSessionActive(state: PlannerState): boolean {
  return Boolean(state.gdrive?.accessToken && state.gdrive.tokenExpiry > Date.now());
}

export function requestGoogleOAuthToken(options: {
  clientId?: string;
  emailHint?: string;
  prompt?: string;
}): Promise<{ accessToken: string; tokenExpiry: number; email: string }> {
  return new Promise((resolve, reject) => {
    const g = window.google ?? (typeof google !== 'undefined' ? google : undefined);
    if (!g?.accounts?.oauth2) {
      reject(new Error('Google Identity Services is still loading. Please try again in a moment.'));
      return;
    }

    const clientId = options.clientId || DEFAULT_GDRIVE_CLIENT_ID;
    const config: GoogleTokenClientConfig = {
      client_id: clientId,
      scope: GDRIVE_SCOPES,
      callback: async (tokenResponse) => {
        if (!tokenResponse?.access_token) {
          reject(new Error('Google authentication was cancelled or failed.'));
          return;
        }
        const expiresSec = Number(tokenResponse.expires_in || 3600);
        const tokenExpiry = Date.now() + Math.max(60, expiresSec - 60) * 1000;

        let email = '';
        try {
          const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
          });
          if (userRes.ok) {
            const userData = (await userRes.json()) as { email?: string };
            email = userData.email || '';
          }
        } catch {
          // email fetch optional
        }

        resolve({
          accessToken: tokenResponse.access_token,
          tokenExpiry,
          email,
        });
      },
      error_callback: (err) => {
        reject(new Error(err?.message || 'Google sign-in window could not complete.'));
      },
    };

    if (options.emailHint) {
      config.hint = options.emailHint;
    }

    try {
      const client = g.accounts.oauth2.initTokenClient(config);
      client.requestAccessToken({ prompt: options.prompt ?? '' });
    } catch (err) {
      reject(err instanceof Error ? err : new Error('Failed to initialize Google sign-in.'));
    }
  });
}

export function revokeGoogleOAuthToken(accessToken: string) {
  if (!accessToken) return;
  try {
    const g = window.google ?? (typeof google !== 'undefined' ? google : undefined);
    g?.accounts?.oauth2?.revoke(accessToken);
  } catch {
    // ignore revoke errors
  }
}

export async function syncPlannerWithGoogleDrive(
  currentState: PlannerState,
  options: { forceUpload?: boolean } = {}
): Promise<{
  status: 'synced' | 'unauthorized';
  mergedState: PlannerState;
  pulledFromCloud: boolean;
  fileId: string | null;
}> {
  const token = currentState.gdrive.accessToken;
  if (!token) {
    return { status: 'unauthorized', mergedState: currentState, pulledFromCloud: false, fileId: null };
  }

  let fileId = currentState.gdrive.fileId;
  let fileFound = false;

  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
      `name='${GDRIVE_BACKUP_FILENAME}' and trashed=false`
    )}&fields=files(id,name,modifiedTime,size)&spaces=drive`,
    { headers: { Authorization: `Bearer ${token}` } }
  );

  if (searchRes.status === 401) {
    return { status: 'unauthorized', mergedState: currentState, pulledFromCloud: false, fileId };
  }
  if (!searchRes.ok) {
    throw new Error(`Drive search failed (${searchRes.status})`);
  }

  const searchData = (await searchRes.json()) as { files?: { id: string }[] };
  if (searchData.files && searchData.files.length > 0) {
    fileId = searchData.files[0].id;
    fileFound = true;
  } else {
    fileId = null;
  }

  let nextState = currentState;
  let pulledFromCloud = false;

  if (fileFound && fileId && !options.forceUpload) {
    const downloadRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (downloadRes.status === 401) {
      return { status: 'unauthorized', mergedState: currentState, pulledFromCloud: false, fileId };
    }
    if (downloadRes.ok) {
      const remoteData = (await downloadRes.json()) as Partial<PlannerState>;
      if (remoteData && typeof remoteData === 'object' && remoteData.settings) {
        nextState = mergePlannerStates(currentState, remoteData);
        pulledFromCloud = true;
      }
    }
  }

  const uploadBody = JSON.stringify(stripTokensForExport(nextState), null, 2);

  if (fileFound && fileId) {
    const patchRes = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: uploadBody,
      }
    );
    if (patchRes.status === 401) {
      return { status: 'unauthorized', mergedState: nextState, pulledFromCloud, fileId };
    }
    if (!patchRes.ok) {
      throw new Error(`Drive upload failed (${patchRes.status})`);
    }
  } else {
    const metadata = {
      name: GDRIVE_BACKUP_FILENAME,
      mimeType: 'application/json',
      description: '2027 Seasonal Life Planner Multi-Device Cloud Backup',
    };
    const boundary = '-------lifeplanner2027syncboundary';
    const delimiter = `\r\n--${boundary}\r\n`;
    const closeDelim = `\r\n--${boundary}--`;
    const multipartBody =
      `${delimiter}Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify(metadata)}` +
      `${delimiter}Content-Type: application/json\r\n\r\n` +
      `${uploadBody}${closeDelim}`;

    const createRes = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartBody,
      }
    );
    if (createRes.status === 401) {
      return { status: 'unauthorized', mergedState: nextState, pulledFromCloud, fileId };
    }
    if (!createRes.ok) {
      throw new Error(`Drive file creation failed (${createRes.status})`);
    }
    const created = (await createRes.json()) as { id?: string };
    fileId = created.id || null;
  }

  const finalState: PlannerState = {
    ...nextState,
    gdrive: {
      ...nextState.gdrive,
      fileId,
      lastSyncTime: new Date().toISOString(),
    },
  };

  return {
    status: 'synced',
    mergedState: finalState,
    pulledFromCloud,
    fileId,
  };
}

export async function fetchPlannerDriveRevisions(state: PlannerState): Promise<DriveRevisionInfo[]> {
  if (!isGDriveSessionActive(state)) return [];
  const token = state.gdrive.accessToken;
  let fileId = state.gdrive.fileId;

  if (!fileId) {
    const searchRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
        `name='${GDRIVE_BACKUP_FILENAME}' and trashed=false`
      )}&fields=files(id)&spaces=drive`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (searchRes.ok) {
      const data = (await searchRes.json()) as { files?: { id: string }[] };
      fileId = data.files?.[0]?.id ?? null;
    }
  }
  if (!fileId) return [];

  const revRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}/revisions?fields=revisions(id,modifiedTime,size)&pageSize=30`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!revRes.ok) return [];
  const revData = (await revRes.json()) as { revisions?: DriveRevisionInfo[] };
  return (revData.revisions ?? []).slice().reverse();
}

export async function downloadPlannerDriveRevision(
  state: PlannerState,
  revisionId: string
): Promise<Partial<PlannerState> | null> {
  if (!isGDriveSessionActive(state) || !state.gdrive.fileId) return null;
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${state.gdrive.fileId}/revisions/${revisionId}?alt=media`,
    { headers: { Authorization: `Bearer ${state.gdrive.accessToken}` } }
  );
  if (!res.ok) return null;
  return (await res.json()) as Partial<PlannerState>;
}
