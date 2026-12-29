import { createDefaultState } from '../data/defaultState';
import { PlannerState } from '../types/planner';

export const STORAGE_KEY = 'life_planner_2027_v1';

export function loadPlannerState(): PlannerState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createDefaultState();
      savePlannerState(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<PlannerState>;
    return normalizePlannerState(parsed);
  } catch {
    return createDefaultState();
  }
}

export function normalizePlannerState(parsed: Partial<PlannerState>): PlannerState {
  const base = createDefaultState();
  return {
    version: typeof parsed.version === 'number' ? parsed.version : 1,
    lastSavedAt: typeof parsed.lastSavedAt === 'string' ? parsed.lastSavedAt : base.lastSavedAt,
    settings: {
      ...base.settings,
      ...(parsed.settings ?? {}),
    },
    events: Array.isArray(parsed.events) ? parsed.events : base.events,
    todoLists: Array.isArray(parsed.todoLists) && parsed.todoLists.length > 0 ? parsed.todoLists : base.todoLists,
    todos: Array.isArray(parsed.todos) ? parsed.todos : base.todos,
    goals: Array.isArray(parsed.goals) ? parsed.goals : base.goals,
    habits: Array.isArray(parsed.habits) ? parsed.habits : base.habits,
    healthLogs: parsed.healthLogs && typeof parsed.healthLogs === 'object' ? parsed.healthLogs : base.healthLogs,
    workouts: Array.isArray(parsed.workouts) ? parsed.workouts : base.workouts,
    transactions: Array.isArray(parsed.transactions) ? parsed.transactions : base.transactions,
    budgets: Array.isArray(parsed.budgets) ? parsed.budgets : base.budgets,
    netWorthAccounts: Array.isArray(parsed.netWorthAccounts) ? parsed.netWorthAccounts : base.netWorthAccounts,
    notes: Array.isArray(parsed.notes) ? parsed.notes : base.notes,
    journalEntries: Array.isArray(parsed.journalEntries) ? parsed.journalEntries : base.journalEntries,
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

export function validateBackupJson(jsonText: string): { ok: true; state: PlannerState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText) as Partial<PlannerState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.settings) {
      return { ok: false, error: 'This JSON file does not appear to be a valid 2027 Life Planner backup.' };
    }
    return { ok: true, state: normalizePlannerState(parsed) };
  } catch {
    return { ok: false, error: 'Could not parse JSON file. Please check that the file is unmodified.' };
  }
}

export async function writeBackupToDirectory(
  dirHandle: FileSystemDirectoryHandle,
  state: PlannerState
): Promise<boolean> {
  try {
    const fileHandle = await dirHandle.getFileHandle('2027-life-planner-backup.json', { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify(state, null, 2));
    await writable.close();
    return true;
  } catch {
    return false;
  }
}
