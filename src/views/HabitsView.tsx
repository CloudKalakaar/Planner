import React, { useMemo, useState } from 'react';
import { Check, Flame, Plus, Trash2 } from 'lucide-react';
import { PageHeading } from '../components/artwork/PageHeading';
import { Modal } from '../components/ui/Modal';
import { usePlanner } from '../context/PlannerContext';
import { HabitItem } from '../types/planner';
import { calculateHabitStreak, getWeekDays, parseISODate, toISODate } from '../utils/dateUtils';

const HABIT_COLORS = ['#2D5D49', '#4C7BC4', '#CC4E96', '#D9A436', '#D74147', '#2D4752'];

export const HabitsView: React.FC = () => {
  const { state, tokens, now, updateState, markDeleted } = usePlanner();
  const todayIso = toISODate(now);
  const weekDays = useMemo(
    () => getWeekDays(todayIso, state.settings.weekStartsOn),
    [todayIso, state.settings.weekStartsOn]
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Health');
  const [targetDays, setTargetDays] = useState(5);
  const [color, setColor] = useState(HABIT_COLORS[0]);

  const toggleDate = (habitId: string, iso: string) => {
    updateState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const exists = h.completedDates.includes(iso);
        return {
          ...h,
          completedDates: exists
            ? h.completedDates.filter((d) => d !== iso)
            : [...h.completedDates, iso],
          updatedAt: new Date().toISOString(),
        };
      }),
    }));
  };

  const addHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const item: HabitItem = {
      id: `hb-${Date.now()}`,
      name: name.trim(),
      category: category.trim() || 'General',
      targetDaysPerWeek: Math.min(7, Math.max(1, targetDays)),
      color,
      completedDates: [],
      updatedAt: new Date().toISOString(),
    };
    updateState((prev) => ({ ...prev, habits: [...prev.habits, item] }));
    setName('');
    setModalOpen(false);
  };

  const deleteHabit = (id: string) => {
    updateState((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== id),
    }));
    markDeleted(id);
  };

  const todayDoneCount = state.habits.filter((h) => h.completedDates.includes(todayIso)).length;

  return (
    <div className="space-y-4">
      <PageHeading
        title="Habits"
        tokens={tokens}
        rightSlot={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium shadow-sm cursor-pointer"
            style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
          >
            <Plus className="w-4 h-4" />
            <span>Add habit</span>
          </button>
        }
      />

      {/* Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div
          className="glass-dark-card rounded-[20px] p-4 text-white border border-white/15"
          style={{ background: tokens.darkCardGradient }}
        >
          <p className="text-xs text-white/70">Today&apos;s progress</p>
          <p className="font-display text-3xl font-medium mt-1" style={{ color: tokens.accentGold }}>
            {todayDoneCount} / {state.habits.length}
          </p>
        </div>
        <div
          className="glass-card rounded-[20px] p-4 border"
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          <p className="text-xs text-slate-500">Best current streak</p>
          <p className="font-display text-3xl font-medium text-slate-900 mt-1">
            {state.habits.reduce(
              (best, h) => Math.max(best, calculateHabitStreak(h.completedDates, todayIso)),
              0
            )}{' '}
            <span className="text-base font-sans text-slate-500">days</span>
          </p>
        </div>
        <div
          className="col-span-2 sm:col-span-1 glass-card rounded-[20px] p-4 border"
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          <p className="text-xs text-slate-500">This week check-ins</p>
          <p className="font-display text-3xl font-medium text-slate-900 mt-1">
            {state.habits.reduce(
              (sum, h) => sum + weekDays.filter((d) => h.completedDates.includes(d)).length,
              0
            )}
          </p>
        </div>
      </div>

      {/* Habit Grid */}
      <section
        className="glass-card rounded-[22px] p-4 sm:p-6 border space-y-4"
        style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
      >
        {/* Header row on desktop */}
        <div className="hidden md:grid md:grid-cols-[1fr_290px_90px] items-center gap-4 text-xs font-medium text-slate-500 pb-2 border-b border-slate-200/60">
          <span>Habit</span>
          <div className="grid grid-cols-7 text-center">
            {weekDays.map((iso) => {
              const d = parseISODate(iso);
              const isToday = iso === todayIso;
              return (
                <div key={iso} className={isToday ? 'text-slate-900 font-semibold' : ''}>
                  <div>{d.toLocaleDateString('en-US', { weekday: 'narrow' })}</div>
                  <div className="text-[10px]">{d.getDate()}</div>
                </div>
              );
            })}
          </div>
          <span className="text-right">Streak</span>
        </div>

        {state.habits.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">
            No habits yet. Tap <strong>Add habit</strong> to start tracking daily rituals.
          </p>
        ) : (
          <div className="space-y-3">
            {state.habits.map((habit) => {
              const streak = calculateHabitStreak(habit.completedDates, todayIso);
              const weekDone = weekDays.filter((d) => habit.completedDates.includes(d)).length;

              return (
                <div
                  key={habit.id}
                  className="bg-white/65 rounded-2xl p-3.5 sm:p-4 border border-white/80 grid grid-cols-1 md:grid-cols-[1fr_290px_90px] items-center gap-3 md:gap-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: habit.color }}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">{habit.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {habit.category} · {weekDone}/{habit.targetDaysPerWeek} this week
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteHabit(habit.id)}
                      aria-label={`Delete ${habit.name}`}
                      className="md:hidden p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* 7-day interactive buttons */}
                  <div className="grid grid-cols-7 gap-1.5">
                    {weekDays.map((iso) => {
                      const checked = habit.completedDates.includes(iso);
                      const d = parseISODate(iso);
                      return (
                        <button
                          key={iso}
                          type="button"
                          onClick={() => toggleDate(habit.id, iso)}
                          aria-label={`${habit.name} on ${iso}`}
                          className={`h-9 md:h-8 rounded-xl border flex flex-col items-center justify-center transition-all cursor-pointer ${
                            checked
                              ? 'text-white border-transparent shadow-xs'
                              : 'bg-white/85 border-slate-200/80 text-slate-500 hover:bg-white'
                          }`}
                          style={checked ? { backgroundColor: habit.color } : undefined}
                        >
                          {checked ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <span className="text-[10px] md:hidden">
                              {d.toLocaleDateString('en-US', { weekday: 'narrow' })}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="hidden md:flex items-center justify-end gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                      <Flame className="w-3.5 h-3.5 text-amber-500" />
                      {streak}d
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteHabit(habit.id)}
                      aria-label={`Delete ${habit.name}`}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add a habit">
        <form onSubmit={addHabit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Habit name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Morning walk"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Days / week goal</label>
              <input
                type="number"
                min={1}
                max={7}
                value={targetDays}
                onChange={(e) => setTargetDays(Number(e.target.value) || 5)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Color</label>
            <div className="flex gap-2">
              {HABIT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-7 h-7 rounded-full cursor-pointer ${
                    color === c ? 'ring-2 ring-offset-2 ring-slate-800' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-medium cursor-pointer"
              style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
            >
              Add habit
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
