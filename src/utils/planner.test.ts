import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GDRIVE_CLIENT_ID,
  createEmptyState,
} from '../data/defaultState';
import {
  calculateHabitStreak,
  getCalendarGridDays,
  getDayOfYear,
  toISODate,
} from './dateUtils';
import { mergePlannerStates } from './gdriveSync';
import { STORAGE_KEY, loadPlannerState, normalizePlannerState, savePlannerState, validateBackupJson } from './storage';

describe('dateUtils', () => {
  it('computes day of year for regular and leap years', () => {
    expect(getDayOfYear(new Date(2027, 0, 12))).toEqual({ day: 12, totalDays: 365 });
    expect(getDayOfYear(new Date(2027, 11, 31))).toEqual({ day: 365, totalDays: 365 });
    expect(getDayOfYear(new Date(2028, 11, 31))).toEqual({ day: 366, totalDays: 366 });
  });

  it('produces 42 calendar grid cells with monday or sunday start', () => {
    const monGrid = getCalendarGridDays(2027, 0, 'monday');
    expect(monGrid).toHaveLength(42);
    const sunGrid = getCalendarGridDays(2027, 0, 'sunday');
    expect(sunGrid).toHaveLength(42);
    expect(monGrid[0].iso).not.toEqual(sunGrid[0].iso);
  });

  it('calculates habit streaks accurately', () => {
    expect(calculateHabitStreak(['2027-01-10', '2027-01-11', '2027-01-12'], '2027-01-12')).toBe(3);
    expect(calculateHabitStreak(['2027-01-10', '2027-01-11'], '2027-01-12')).toBe(2);
    expect(calculateHabitStreak(['2027-01-08'], '2027-01-12')).toBe(0);
  });
});

describe('storage & empty first-time boot', () => {
  it('starts completely empty on first launch with NDS Google Drive client ID', () => {
    const blank = createEmptyState();
    expect(blank.settings.onboardingCompleted).toBe(false);
    expect(blank.settings.userName).toBe('');
    expect(blank.events).toHaveLength(0);
    expect(blank.todoLists).toHaveLength(0);
    expect(blank.todos).toHaveLength(0);
    expect(blank.budgets).toHaveLength(0);
    expect(blank.journalEntries).toHaveLength(0);
    expect(blank.gdrive.clientId).toBe(DEFAULT_GDRIVE_CLIENT_ID);
  });

  it('validates and normalizes JSON backup payloads', () => {
    const def = createEmptyState({ userName: 'Alex', onboardingCompleted: true });
    const json = JSON.stringify(def);
    const valid = validateBackupJson(json);
    expect(valid.ok).toBe(true);

    const invalid = validateBackupJson('{bad json');
    expect(invalid.ok).toBe(false);

    const partial = normalizePlannerState({ settings: { ...def.settings, userName: 'Alex' } });
    expect(partial.settings.userName).toBe('Alex');
    expect(Array.isArray(partial.todos)).toBe(true);
  });

  it('ignores legacy v1 Doris seed and boots completely empty for new users', () => {
    const store = new Map<string, string>();
    store.set(
      'life_planner_2027_v1',
      JSON.stringify({ version: 1, settings: { userName: 'Doris' } })
    );
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
    };

    const initial = loadPlannerState();
    expect(store.has(STORAGE_KEY)).toBe(true);
    expect(store.has('life_planner_2027_v1')).toBe(false);
    expect(initial.settings.userName).toBe('');
    expect(initial.settings.onboardingCompleted).toBe(false);
    expect(initial.events).toHaveLength(0);

    const updated = {
      ...initial,
      settings: { ...initial.settings, theme: 'autumn' as const, userName: 'Sam', onboardingCompleted: true },
    };
    expect(savePlannerState(updated)).toBe(true);

    const reloaded = loadPlannerState();
    expect(reloaded.settings.theme).toBe('autumn');
    expect(reloaded.settings.userName).toBe('Sam');
    expect(reloaded.settings.onboardingCompleted).toBe(true);
  });
});

describe('multi-device Google Drive incremental merge', () => {
  it('merges items from two devices and honors deletion tombstones', () => {
    const t1 = '2027-01-12T08:00:00.000Z';
    const t2 = '2027-01-12T09:00:00.000Z';
    const t3 = '2027-01-12T10:00:00.000Z';

    const deviceA = createEmptyState({ userName: 'Sam', onboardingCompleted: true });
    deviceA.todos = [
      { id: 't-local', listId: 'personal', title: 'Local task', completed: false, createdAt: t1, updatedAt: t1 },
    ];
    deviceA.deletedIds = { 't-deleted': t3 };
    deviceA.habits = [
      { id: 'h-1', name: 'Read', category: 'Learn', targetDaysPerWeek: 5, color: '#000', completedDates: ['2027-01-11'], updatedAt: t1 },
    ];

    const deviceB = createEmptyState({ userName: 'Sam', onboardingCompleted: true });
    deviceB.todos = [
      { id: 't-remote', listId: 'personal', title: 'Remote task', completed: false, createdAt: t2, updatedAt: t2 },
      { id: 't-deleted', listId: 'personal', title: 'Old deleted', completed: false, createdAt: t1, updatedAt: t1 },
    ];
    deviceB.habits = [
      { id: 'h-1', name: 'Read', category: 'Learn', targetDaysPerWeek: 5, color: '#000', completedDates: ['2027-01-12'], updatedAt: t2 },
    ];

    const merged = mergePlannerStates(deviceA, deviceB);
    expect(merged.todos.map((t) => t.id).sort()).toEqual(['t-local', 't-remote']);
    expect(merged.habits[0].completedDates).toEqual(['2027-01-11', '2027-01-12']);
    expect(toISODate(new Date(2027, 0, 12))).toBe('2027-01-12');
  });
});
