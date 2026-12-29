import { GoogleDriveSyncMeta, PlannerSettings, PlannerState } from '../types/planner';

export const DEFAULT_GDRIVE_CLIENT_ID =
  '434441892966-203633m5fa73di5u7al48o4niilu1obh.apps.googleusercontent.com';

export function createDefaultGDriveMeta(): GoogleDriveSyncMeta {
  return {
    clientId: DEFAULT_GDRIVE_CLIENT_ID,
    autoSync: true,
    accessToken: '',
    tokenExpiry: 0,
    lastSyncTime: null,
    fileId: null,
    userEmail: '',
    lockedEmail: '',
  };
}

export function createEmptyState(
  currentSettings?: Partial<PlannerSettings>,
  existingGDrive?: GoogleDriveSyncMeta
): PlannerState {
  const now = new Date();
  return {
    version: 2,
    lastSavedAt: now.toISOString(),
    settings: {
      userName: '',
      year: now.getFullYear() >= 2027 ? now.getFullYear() : 2027,
      timeFormat: '12h',
      currency: '$',
      weekStartsOn: 'monday',
      stepsGoal: 8000,
      waterGoal: 8,
      theme: 'winter',
      ambientMotion: true,
      journalReminderEnabled: false,
      journalReminderTime: '21:00',
      sidebarCollapsed: false,
      onboardingCompleted: false,
      updatedAt: now.toISOString(),
      ...currentSettings,
    },
    gdrive: existingGDrive ?? createDefaultGDriveMeta(),
    deletedIds: {},
    events: [],
    todoLists: [],
    todos: [],
    goals: [],
    habits: [],
    healthLogs: {},
    workouts: [],
    transactions: [],
    budgets: [],
    netWorthAccounts: [],
    notes: [],
    journalEntries: [],
  };
}
