import { DEFAULT_GDRIVE_CLIENT_ID, createDefaultGDriveMeta, createEmptyState } from '../data/defaultState';
import { PlannerState } from '../types/planner';

export const STORAGE_KEY = 'life_planner_2027_v2';
const LEGACY_V1_KEY = 'life_planner_2027_v1';

export function loadPlannerState(): PlannerState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // Check if an older v1 record exists with custom (non-demo) user data
      const legacyRaw = window.localStorage.getItem(LEGACY_V1_KEY);
      if (legacyRaw) {
        try {
          const legacyParsed = JSON.parse(legacyRaw) as Partial<PlannerState>;
          const legacyName = legacyParsed?.settings?.userName?.trim() || '';
          if (legacyName && legacyName !== 'Doris') {
            const migrated = normalizePlannerState(legacyParsed);
            savePlannerState(migrated);
            return migrated;
          }
        } catch {
          // ignore corrupted legacy data
        }
        window.localStorage.removeItem(LEGACY_V1_KEY);
      }

      const initial = createEmptyState();
      savePlannerState(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<PlannerState>;
    return normalizePlannerState(parsed);
  } catch {
    return createEmptyState();
  }
}

export function normalizePlannerState(parsed: Partial<PlannerState>): PlannerState {
  const base = createEmptyState();
  const parsedSettings = parsed.settings ?? ({} as Partial<PlannerState['settings']>);
  const parsedGdrive = parsed.gdrive ?? ({} as Partial<PlannerState['gdrive']>);

  return {
    version: typeof parsed.version === 'number' ? parsed.version : 2,
    lastSavedAt: typeof parsed.lastSavedAt === 'string' ? parsed.lastSavedAt : base.lastSavedAt,
    settings: {
      ...base.settings,
      ...parsedSettings,
      onboardingCompleted:
        typeof parsedSettings.onboardingCompleted === 'boolean'
          ? parsedSettings.onboardingCompleted
          : Boolean(
              parsedSettings.userName ||
                (Array.isArray(parsed.events) && parsed.events.length > 0) ||
                (Array.isArray(parsed.todos) && parsed.todos.length > 0) ||
                (Array.isArray(parsed.journalEntries) && parsed.journalEntries.length > 0)
            ),
    },
    gdrive: {
      ...createDefaultGDriveMeta(),
      ...parsedGdrive,
      clientId: parsedGdrive.clientId || DEFAULT_GDRIVE_CLIENT_ID,
    },
    deletedIds:
      parsed.deletedIds && typeof parsed.deletedIds === 'object' && !Array.isArray(parsed.deletedIds)
        ? parsed.deletedIds
        : {},
    events: Array.isArray(parsed.events) ? parsed.events : [],
    todoLists: Array.isArray(parsed.todoLists) ? parsed.todoLists : [],
    todos: Array.isArray(parsed.todos) ? parsed.todos : [],
    goals: Array.isArray(parsed.goals) ? parsed.goals : [],
    habits: Array.isArray(parsed.habits) ? parsed.habits : [],
    healthLogs:
      parsed.healthLogs && typeof parsed.healthLogs === 'object' ? parsed.healthLogs : {},
    workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [],
    transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
    budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
    netWorthAccounts: Array.isArray(parsed.netWorthAccounts) ? parsed.netWorthAccounts : [],
    notes: Array.isArray(parsed.notes) ? parsed.notes : [],
    journalEntries: Array.isArray(parsed.journalEntries) ? parsed.journalEntries : [],
  };
}

export function savePlannerState(state: PlannerState): boolean {
  try {
    const serialized = JSON.stringify(state);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

export function getStorageBytesUsed(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? new Blob([raw]).size : 0;
  } catch {
    return 0;
  }
}

export function validateBackupJson(
  jsonText: string
): { ok: true; state: PlannerState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText) as Partial<PlannerState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.settings) {
      return {
        ok: false,
        error: 'This JSON file does not appear to be a valid 2027 Life Planner backup.',
      };
    }
    return { ok: true, state: normalizePlannerState(parsed) };
  } catch {
    return {
      ok: false,
      error: 'Could not parse JSON file. Please check that the file is unmodified.',
    };
  }
}

export async function writeBackupToDirectory(
  dirHandle: FileSystemDirectoryHandle,
  state: PlannerState
): Promise<boolean> {
  try {
    const fileHandle = await dirHandle.getFileHandle('2027-life-planner-backup.json', {
      create: true,
    });
    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify(stripTokensForExport(state), null, 2));
    await writable.close();
    return true;
  } catch {
    return false;
  }
}

export function stripTokensForExport(state: PlannerState): PlannerState {
  return {
    ...state,
    gdrive: {
      ...state.gdrive,
      accessToken: '',
      tokenExpiry: 0,
    },
  };
}
