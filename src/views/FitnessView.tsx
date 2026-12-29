import React, { useMemo, useState } from 'react';
import { Dumbbell, Flame, Plus, Timer, Trash2 } from 'lucide-react';
import { PageHeading } from '../components/artwork/PageHeading';
import { Modal } from '../components/ui/Modal';
import { usePlanner } from '../context/PlannerContext';
import { FitnessWorkout } from '../types/planner';
import { formatShortDate, getWeekDays, toISODate } from '../utils/dateUtils';

const WORKOUT_TYPES: FitnessWorkout['type'][] = [
  'Pilates',
  'Strength',
  'Running',
  'Yoga',
  'Cycling',
  'Walking',
  'Swimming',
  'Other',
];

export const FitnessView: React.FC = () => {
  const { state, tokens, now, updateState, markDeleted } = usePlanner();
  const todayIso = toISODate(now);
  const weekDays = useMemo(
    () => new Set(getWeekDays(todayIso, state.settings.weekStartsOn)),
    [todayIso, state.settings.weekStartsOn]
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [type, setType] = useState<FitnessWorkout['type']>('Pilates');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayIso);
  const [durationMin, setDurationMin] = useState(45);
  const [intensity, setIntensity] = useState<FitnessWorkout['intensity']>('moderate');
  const [calories, setCalories] = useState(250);
  const [notes, setNotes] = useState('');

  const sortedWorkouts = useMemo(
    () => [...state.workouts].sort((a, b) => b.date.localeCompare(a.date)),
    [state.workouts]
  );

  const weekWorkouts = useMemo(
    () => state.workouts.filter((w) => weekDays.has(w.date)),
    [state.workouts, weekDays]
  );

  const weekMinutes = weekWorkouts.reduce((s, w) => s + w.durationMin, 0);
  const weekCalories = weekWorkouts.reduce((s, w) => s + (w.calories ?? 0), 0);

  const addWorkout = (e: React.FormEvent) => {
    e.preventDefault();
    const item: FitnessWorkout = {
      id: `wk-${Date.now()}`,
      date,
      type,
      title: title.trim() || `${type} session`,
      durationMin: Math.max(5, durationMin),
      intensity,
      calories: calories > 0 ? calories : undefined,
      notes: notes.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };
    updateState((prev) => ({
      ...prev,
      workouts: [item, ...prev.workouts],
    }));
    setTitle('');
    setNotes('');
    setModalOpen(false);
  };

  const deleteWorkout = (id: string) => {
    updateState((prev) => ({
      ...prev,
      workouts: prev.workouts.filter((w) => w.id !== id),
    }));
    markDeleted(id);
  };

  return (
    <div className="space-y-4">
      <PageHeading
        title="Fitness"
        tokens={tokens}
        rightSlot={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium shadow-sm cursor-pointer"
            style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
          >
            <Plus className="w-4 h-4" />
            <span>Log workout</span>
          </button>
        }
      />

      {/* Weekly KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          className="glass-dark-card rounded-[22px] p-5 text-white border border-white/15"
          style={{ background: tokens.darkCardGradient }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-white/75">Sessions this week</span>
            <Dumbbell className="w-4 h-4 text-white/70" />
          </div>
          <p className="font-display text-4xl font-medium mt-2" style={{ color: tokens.accentGold }}>
            {weekWorkouts.length}
          </p>
        </div>
        <div
          className="glass-card rounded-[22px] p-5 border"
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">Active minutes</span>
            <Timer className="w-4 h-4 text-slate-400" />
          </div>
          <p className="font-display text-4xl font-medium text-slate-900 mt-2">
            {weekMinutes} <span className="text-base font-sans text-slate-500">min</span>
          </p>
        </div>
        <div
          className="glass-card rounded-[22px] p-5 border"
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">Est. energy burned</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <p className="font-display text-4xl font-medium text-slate-900 mt-2">
            {weekCalories.toLocaleString()} <span className="text-base font-sans text-slate-500">kcal</span>
          </p>
        </div>
      </div>

      {/* Workout log list */}
      <section
        className="glass-card rounded-[22px] p-5 border space-y-3"
        style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
      >
        <h2 className="font-display text-2xl font-medium text-slate-900">Workout log</h2>

        {sortedWorkouts.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">No workouts logged yet.</p>
        ) : (
          <div className="divide-y divide-slate-200/60">
            {sortedWorkouts.map((w) => (
              <div key={w.id} className="py-3.5 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-medium text-white"
                      style={{ backgroundColor: tokens.buttonPrimaryBg }}
                    >
                      {w.type}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">{w.title}</span>
                    <span className="text-xs text-slate-400">· {formatShortDate(w.date)}</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {w.durationMin} min · {w.intensity} intensity
                    {w.calories ? ` · ${w.calories} kcal` : ''}
                  </div>
                  {w.notes && <p className="text-xs text-slate-500">{w.notes}</p>}
                </div>

                <button
                  type="button"
                  onClick={() => deleteWorkout(w.id)}
                  aria-label="Delete workout"
                  className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log workout">
        <form onSubmit={addWorkout} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as FitnessWorkout['type'])}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {WORKOUT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Session title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`e.g., Morning ${type}`}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Minutes</label>
              <input
                type="number"
                min={5}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value) || 30)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Intensity</label>
              <select
                value={intensity}
                onChange={(e) => setIntensity(e.target.value as FitnessWorkout['intensity'])}
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm"
              >
                <option value="low">Low</option>
                <option value="moderate">Moderate</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Calories</label>
              <input
                type="number"
                min={0}
                value={calories}
                onChange={(e) => setCalories(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Exercises, distance, or how you felt"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-medium cursor-pointer"
              style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
            >
              Save workout
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
