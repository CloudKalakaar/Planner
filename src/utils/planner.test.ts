import { describe, expect, it } from 'vitest';
import { createBlankState, createDefaultState } from '../data/defaultState';
import {
  calculateHabitStreak,
  getCalendarGridDays,
  getDayOfYear,
  toISODate,
} from './dateUtils';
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

describe('storage & state', () => {
  it('creates coherent default and blank states', () => {
    const anchor = new Date(2027, 0, 12, 9, 41);
    const def = createDefaultState(anchor);
    const todayIso = toISODate(anchor);
    expect(def.events.some((e) => e.date === todayIso)).toBe(true);
    expect(def.healthLogs[todayIso]?.steps).toBe(6240);

    const blank = createBlankState();
    expect(blank.events).toHaveLength(0);
    expect(blank.todos).toHaveLength(0);
    expect(blank.todoLists.length).toBeGreaterThan(0);
  });

  it('validates and normalizes JSON backup payloads', () => {
    const def = createDefaultState(new Date(2027, 0, 12));
    const json = JSON.stringify(def);
    const valid = validateBackupJson(json);
    expect(valid.ok).toBe(true);

    const invalid = validateBackupJson('{bad json');
    expect(invalid.ok).toBe(false);

    const partial = normalizePlannerState({ settings: { ...def.settings, userName: 'Alex' } });
    expect(partial.settings.userName).toBe('Alex');
    expect(Array.isArray(partial.todos)).toBe(true);
  });

  it('persists and reloads planner updates via localStorage', () => {
    const store = new Map<string, string>();
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
      },
    };

    const initial = loadPlannerState();
    expect(store.has(STORAGE_KEY)).toBe(true);

    const updated = {
      ...initial,
      settings: { ...initial.settings, theme: 'autumn' as const, userName: 'Sam' },
    };
    expect(savePlannerState(updated)).toBe(true);

    const reloaded = loadPlannerState();
    expect(reloaded.settings.theme).toBe('autumn');
    expect(reloaded.settings.userName).toBe('Sam');
  });
});
