import { GoogleDriveSyncMeta, PlannerSettings, PlannerState } from '../types/planner';
import { addDays, toISODate } from '../utils/dateUtils';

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
    todoLists: [{ id: 'personal', name: 'Personal', updatedAt: now.toISOString() }],
    todos: [],
    goals: [],
    habits: [],
    healthLogs: {},
    workouts: [],
    transactions: [],
    budgets: [
      { category: 'Housing', limit: 900, color: '#D74147' },
      { category: 'Groceries', limit: 350, color: '#219E71' },
      { category: 'Eating out', limit: 150, color: '#D9A436' },
      { category: 'Transport', limit: 120, color: '#4C7BC4' },
    ],
    netWorthAccounts: [],
    notes: [],
    journalEntries: [],
  };
}

export function createShowcaseState(
  anchorDate: Date = new Date(),
  existingSettings?: Partial<PlannerSettings>,
  existingGDrive?: GoogleDriveSyncMeta
): PlannerState {
  const today = toISODate(anchorDate);
  const monthPrefix = today.slice(0, 7);
  const year = anchorDate.getFullYear();
  const stamp = anchorDate.toISOString();

  const d1 = addDays(today, -6);
  const d2 = addDays(today, -5);
  const d3 = addDays(today, -4);
  const d4 = addDays(today, -3);
  const d5 = addDays(today, -2);
  const d6 = addDays(today, -1);

  return {
    version: 2,
    lastSavedAt: stamp,
    settings: {
      userName: 'Doris',
      year: year >= 2027 ? year : 2027,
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
      onboardingCompleted: true,
      updatedAt: stamp,
      ...existingSettings,
    },
    gdrive: existingGDrive ?? createDefaultGDriveMeta(),
    deletedIds: {},
    events: [
      {
        id: 'ev-1',
        date: today,
        startTime: '08:00',
        endTime: '09:00',
        title: 'Pilates',
        color: 'sage',
        completed: true,
        notes: 'Morning reformer flow & stretching',
        updatedAt: stamp,
      },
      {
        id: 'ev-2',
        date: today,
        startTime: '11:30',
        endTime: '12:30',
        title: 'Coffee with Maya',
        color: 'blush',
        notes: 'Matcha latte at Kiyomi Roasters',
        updatedAt: stamp,
      },
      {
        id: 'ev-3',
        date: today,
        startTime: '14:00',
        endTime: '16:00',
        title: 'Study block',
        color: 'butter',
        notes: 'Deep focus session — Japanese reading & notes',
        updatedAt: stamp,
      },
      {
        id: 'ev-4',
        date: today,
        startTime: '19:00',
        endTime: '20:30',
        title: 'Dinner reservation',
        color: 'lavender',
        notes: 'Osteria with family',
        updatedAt: stamp,
      },
    ],
    todoLists: [
      { id: 'personal', name: 'Personal', updatedAt: stamp },
      { id: 'travel', name: 'Tokyo Trip', updatedAt: stamp },
    ],
    todos: [
      {
        id: 'td-1',
        listId: 'travel',
        title: 'Book flights to Tokyo',
        dueDate: today,
        completed: false,
        createdAt: stamp,
        updatedAt: stamp,
      },
      {
        id: 'td-2',
        listId: 'personal',
        title: 'Water the plants',
        dueDate: today,
        completed: false,
        createdAt: stamp,
        updatedAt: stamp,
      },
      {
        id: 'td-3',
        listId: 'personal',
        title: 'Text grandma back',
        dueDate: today,
        completed: false,
        createdAt: stamp,
        updatedAt: stamp,
      },
    ],
    goals: [
      {
        id: 'gl-1',
        title: 'Autumn trip to Japan',
        category: 'Personal',
        targetDate: `${year >= 2027 ? year : 2027}-10-15`,
        notes: 'Two slow weeks visiting Tokyo, Kyoto, and Kanazawa.',
        status: 'in_progress',
        updatedAt: stamp,
        milestones: [
          { id: 'm1', title: 'Finalize neighborhood wishlist', completed: true },
          { id: 'm2', title: 'Book round-trip flights', completed: false },
          { id: 'm3', title: 'Reserve Kyoto machiya stay', completed: false },
        ],
      },
    ],
    habits: [
      {
        id: 'hb-1',
        name: 'Morning sunlight & tea',
        category: 'Mindfulness',
        targetDaysPerWeek: 7,
        color: '#2D5D49',
        completedDates: [d1, d2, d3, d4, d5, d6, today],
        updatedAt: stamp,
      },
      {
        id: 'hb-2',
        name: 'Read 20 pages',
        category: 'Learning',
        targetDaysPerWeek: 5,
        color: '#4C7BC4',
        completedDates: [d1, d3, d4, d6],
        updatedAt: stamp,
      },
    ],
    healthLogs: {
      [d1]: { date: d1, steps: 7936, waterCups: 7, mood: 4, sleepHours: 7.5, updatedAt: stamp },
      [d2]: { date: d2, steps: 10200, waterCups: 8, mood: 5, sleepHours: 8.0, updatedAt: stamp },
      [d3]: { date: d3, steps: 7971, waterCups: 6, mood: 4, sleepHours: 7.0, updatedAt: stamp },
      [d4]: { date: d4, steps: 6724, waterCups: 7, mood: 3, sleepHours: 6.5, updatedAt: stamp },
      [d5]: { date: d5, steps: 7388, waterCups: 8, mood: 4, sleepHours: 7.5, updatedAt: stamp },
      [d6]: { date: d6, steps: 8992, waterCups: 8, mood: 5, sleepHours: 8.0, updatedAt: stamp },
      [today]: {
        date: today,
        steps: 6240,
        waterCups: 4,
        mood: 5,
        sleepHours: 7.5,
        bedtime: '22:40',
        wakeTime: '06:20',
        sleepQuality: 4,
        checkInNote: 'Energized after morning Pilates and quiet tea.',
        updatedAt: stamp,
      },
    },
    workouts: [
      {
        id: 'wk-1',
        date: today,
        type: 'Pilates',
        title: 'Morning Reformer Pilates',
        durationMin: 55,
        intensity: 'moderate',
        calories: 260,
        updatedAt: stamp,
      },
    ],
    transactions: [
      { id: 'tx-1', date: `${monthPrefix}-01`, type: 'income', amount: 2200, category: 'Salary', description: 'Monthly paycheck', updatedAt: stamp },
      { id: 'tx-2', date: `${monthPrefix}-06`, type: 'income', amount: 450, category: 'Freelance', description: 'Illustration commission', updatedAt: stamp },
      { id: 'tx-3', date: `${monthPrefix}-01`, type: 'expense', amount: 900, category: 'Housing', description: 'Rent & utilities', updatedAt: stamp },
      { id: 'tx-4', date: `${monthPrefix}-04`, type: 'expense', amount: 240, category: 'Travel', description: 'Rail pass', updatedAt: stamp },
      { id: 'tx-5', date: `${monthPrefix}-05`, type: 'expense', amount: 214, category: 'Groceries', description: 'Farmers market', updatedAt: stamp },
    ],
    budgets: [
      { category: 'Housing', limit: 900, color: '#D74147' },
      { category: 'Travel', limit: 300, color: '#7EB834' },
      { category: 'Groceries', limit: 320, color: '#219E71' },
      { category: 'Eating out', limit: 180, color: '#D9A436' },
      { category: 'Fun', limit: 150, color: '#CC4E96' },
      { category: 'Transport', limit: 110, color: '#4C7BC4' },
    ],
    netWorthAccounts: [
      { id: 'nw-1', name: 'High-Yield Savings', kind: 'asset', category: 'Cash & Savings', balance: 14800, updatedAt: stamp },
      { id: 'nw-2', name: 'Everyday Checking', kind: 'asset', category: 'Cash & Savings', balance: 3250, updatedAt: stamp },
    ],
    notes: [
      {
        id: 'nt-1',
        title: 'Tokyo Neighborhood Wishlist',
        folder: 'Travel',
        body: '- Yanaka: quiet temples, wooden cafes, evening strolls\n- Daikanyama: T-Site bookstore & small boutiques',
        pinned: true,
        tags: ['japan'],
        createdAt: d5,
        updatedAt: stamp,
      },
    ],
    journalEntries: [
      {
        id: 'jr-1',
        date: today,
        title: anchorDate.toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        }),
        body: 'Slow morning, crisp air outside. Coffee with Maya at 11:30, then the library.\n\nThree things I want this year: one big trip, more dinners at home, and finishing the books I start.',
        mood: 5,
        weather: 'snowy',
        gratitude: ['Warm matcha in the morning', 'Unplanned walk in the snow', 'Quiet time to read'],
        tags: ['morning', 'intentions'],
        createdAt: stamp,
        updatedAt: stamp,
      },
    ],
  };
}
