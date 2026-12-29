import React, { useMemo, useState } from 'react';
import { Check, Minus, Plus, Trash2 } from 'lucide-react';
import { HeroSceneArt } from '../components/artwork/HeroSceneArt';
import { WaterGlassSvg } from '../components/artwork/WaterGlassSvg';
import { StepsRingSvg } from '../components/charts/StepsRingSvg';
import { Modal } from '../components/ui/Modal';
import { usePlanner } from '../context/PlannerContext';
import { EVENT_COLORS } from '../themes/themeConfig';
import { EventColor, ScheduleEvent } from '../types/planner';
import {
  formatClock,
  formatFullDate,
  formatTimeStr,
  getGreeting,
  toISODate,
} from '../utils/dateUtils';

export const HomeView: React.FC = () => {
  const { state, tokens, now, updateState, markDeleted, setActivePage, setCalendarFocusDate } = usePlanner();
  const todayIso = toISODate(now);

  const [pouring, setPouring] = useState(false);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<ScheduleEvent | null>(null);

  // Quick event form state
  const [evTitle, setEvTitle] = useState('');
  const [evStart, setEvStart] = useState('09:00');
  const [evEnd, setEvEnd] = useState('10:00');
  const [evColor, setEvColor] = useState<EventColor>('sage');

  const todayEvents = useMemo(
    () =>
      state.events
        .filter((e) => e.date === todayIso)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [state.events, todayIso]
  );

  const dueTodayTodos = useMemo(
    () => state.todos.filter((t) => !t.completed && t.dueDate === todayIso),
    [state.todos, todayIso]
  );

  const healthToday = state.healthLogs[todayIso] ?? {
    date: todayIso,
    steps: 0,
    waterCups: 0,
    mood: null,
    sleepHours: 7.5,
  };

  const openNewEventModal = () => {
    setEditingEvent(null);
    setEvTitle('');
    setEvStart('09:00');
    setEvEnd('10:00');
    setEvColor('sage');
    setEventModalOpen(true);
  };

  const openEditEventModal = (ev: ScheduleEvent) => {
    setEditingEvent(ev);
    setEvTitle(ev.title);
    setEvStart(ev.startTime);
    setEvEnd(ev.endTime);
    setEvColor(ev.color);
    setEventModalOpen(true);
  };

  const saveQuickEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim()) return;
    const stamp = new Date().toISOString();
    updateState((prev) => {
      if (editingEvent) {
        return {
          ...prev,
          events: prev.events.map((item) =>
            item.id === editingEvent.id
              ? { ...item, title: evTitle.trim(), startTime: evStart, endTime: evEnd, color: evColor, updatedAt: stamp }
              : item
          ),
        };
      }
      const created: ScheduleEvent = {
        id: `ev-${Date.now()}`,
        date: todayIso,
        startTime: evStart,
        endTime: evEnd,
        title: evTitle.trim(),
        color: evColor,
        updatedAt: stamp,
      };
      return { ...prev, events: [...prev.events, created] };
    });
    setEventModalOpen(false);
  };

  const deleteEditingEvent = () => {
    if (!editingEvent) return;
    const id = editingEvent.id;
    updateState((prev) => ({
      ...prev,
      events: prev.events.filter((e) => e.id !== id),
    }));
    markDeleted(id);
    setEventModalOpen(false);
  };

  const toggleTodoDone = (id: string) => {
    updateState((prev) => ({
      ...prev,
      todos: prev.todos.map((t) =>
        t.id === id ? { ...t, completed: true, completedAt: todayIso } : t
      ),
    }));
  };

  const adjustWater = (delta: number) => {
    if (delta > 0) {
      setPouring(true);
      window.setTimeout(() => setPouring(false), 1250);
    }
    updateState((prev) => {
      const existing = prev.healthLogs[todayIso] ?? {
        date: todayIso,
        steps: 0,
        waterCups: 0,
        mood: null,
        sleepHours: 7.5,
      };
      return {
        ...prev,
        healthLogs: {
          ...prev.healthLogs,
          [todayIso]: {
            ...existing,
            waterCups: Math.max(0, existing.waterCups + delta),
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
  };

  const adjustSteps = (delta: number) => {
    updateState((prev) => {
      const existing = prev.healthLogs[todayIso] ?? {
        date: todayIso,
        steps: 0,
        waterCups: 0,
        mood: null,
        sleepHours: 7.5,
      };
      return {
        ...prev,
        healthLogs: {
          ...prev.healthLogs,
          [todayIso]: {
            ...existing,
            steps: Math.max(0, existing.steps + delta),
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
  };

  const handleJumpMonth = (monthIndex: number) => {
    const target = `${now.getFullYear()}-${String(monthIndex + 1).padStart(2, '0')}-01`;
    setCalendarFocusDate(target);
    setActivePage('calendar');
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Hero Banner */}
      <HeroSceneArt theme={state.settings.theme} now={now} onSelectMonth={handleJumpMonth}>
        <div className="max-w-lg pb-3 sm:pb-5">
          <h1 className="font-display text-3xl sm:text-[42px] font-medium tracking-tight text-[#1E2B2E] leading-tight">
            {getGreeting(now)}
            {state.settings.userName ? `, ${state.settings.userName}` : ''}
          </h1>
          <p className="mt-2 text-xl sm:text-2xl font-medium text-[#2A373B] tabular-nums">
            {formatClock(now, state.settings.timeFormat)}
          </p>
          <p className="mt-0.5 text-xs sm:text-sm text-[#49575B]">{formatFullDate(now)}</p>
        </div>
      </HeroSceneArt>

      {/* Bottom Bento Row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        {/* Today's schedule */}
        <section
          className="md:col-span-6 glass-card rounded-[22px] p-5 border flex flex-col justify-between"
          style={{
            backgroundColor: tokens.lightCardBg,
            borderColor: tokens.lightCardBorder,
          }}
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl font-medium text-slate-900">Today&apos;s schedule</h2>
              <button
                type="button"
                onClick={openNewEventModal}
                className="px-3.5 py-1.5 rounded-xl text-xs font-medium bg-white/90 hover:bg-white text-slate-800 border border-slate-200/80 shadow-xs transition-all cursor-pointer"
              >
                Add
              </button>
            </div>

            {todayEvents.length === 0 && dueTodayTodos.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">
                Nothing scheduled yet today. Tap <strong>Add</strong> to block your time.
              </div>
            ) : (
              <div className="space-y-2.5">
                {todayEvents.map((ev) => {
                  const style = EVENT_COLORS[ev.color];
                  return (
                    <div key={ev.id} className="flex items-stretch gap-3 group">
                      <div className="w-20 sm:w-24 shrink-0 pt-1 text-right sm:text-left leading-tight">
                        <div className="text-xs font-medium text-slate-800">
                          {formatTimeStr(ev.startTime, state.settings.timeFormat)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          to {formatTimeStr(ev.endTime, state.settings.timeFormat)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditEventModal(ev)}
                        className="flex-1 min-w-0 text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer hover:brightness-97 border flex items-center justify-between gap-2"
                        style={{
                          backgroundColor: style.bg,
                          borderColor: style.border,
                          color: style.text,
                          opacity: ev.completed ? 0.65 : 1,
                        }}
                      >
                        <span className={`truncate ${ev.completed ? 'line-through' : ''}`}>{ev.title}</span>
                        {ev.completed && <Check className="w-3.5 h-3.5 shrink-0 opacity-70" />}
                      </button>
                    </div>
                  );
                })}

                {dueTodayTodos.length > 0 && (
                  <div className="pt-2 mt-2 border-t border-slate-200/60 space-y-2">
                    {dueTodayTodos.map((todo) => (
                      <div key={todo.id} className="flex items-center gap-3">
                        <div className="w-20 sm:w-24 shrink-0 text-xs font-medium text-slate-600 text-right sm:text-left">
                          Due
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleTodoDone(todo.id)}
                          className="flex-1 flex items-center gap-2 text-left px-3.5 py-2 rounded-lg text-xs sm:text-sm text-slate-700 bg-white/70 hover:bg-white border border-slate-200/75 transition-colors cursor-pointer"
                        >
                          <span className="w-3.5 h-3.5 rounded border border-slate-400 shrink-0" />
                          <span className="truncate">Due: {todo.title}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Steps Card */}
        <section
          className="md:col-span-3 glass-dark-card rounded-[22px] p-5 border border-white/15 relative overflow-hidden flex flex-col justify-between"
          style={{ background: tokens.darkCardGradient }}
        >
          {/* Decorative top-right branch silhouette */}
          <svg viewBox="0 0 120 80" className="absolute top-0 right-0 w-28 h-20 pointer-events-none opacity-45">
            <circle cx="88" cy="18" r="10" fill={tokens.particleColor} />
            <circle cx="106" cy="30" r="8" fill={tokens.particleColor} />
            <circle cx="72" cy="12" r="7" fill={tokens.particleColor} />
          </svg>

          <div className="flex items-center justify-between relative z-10">
            <h2
              className="font-display text-2xl font-medium"
              style={{ color: tokens.accentGold }}
            >
              Steps
            </h2>
            <button
              type="button"
              onClick={() => setActivePage('health')}
              className="text-[11px] text-white/70 hover:text-white underline-offset-2 hover:underline cursor-pointer"
            >
              Details
            </button>
          </div>

          <div className="my-4 flex justify-center relative z-10">
            <StepsRingSvg
              steps={healthToday.steps}
              goal={state.settings.stepsGoal}
              tokens={tokens}
              size={148}
            />
          </div>

          <div className="flex items-center justify-center gap-2 relative z-10">
            <button
              type="button"
              onClick={() => adjustSteps(-500)}
              aria-label="Subtract 500 steps"
              className="w-8 h-8 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => adjustSteps(500)}
              className="px-3 py-1 rounded-full bg-white/14 hover:bg-white/24 text-white text-xs font-medium cursor-pointer transition-colors"
            >
              +500 steps
            </button>
          </div>
        </section>

        {/* Water Card */}
        <section
          className="md:col-span-3 glass-card rounded-[22px] p-5 border flex flex-col justify-between"
          style={{
            backgroundColor: tokens.lightCardBg,
            borderColor: tokens.lightCardBorder,
          }}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-medium text-slate-900">Water</h2>
            <button
              type="button"
              onClick={() => setActivePage('health')}
              className="text-[11px] text-slate-500 hover:text-slate-900 hover:underline cursor-pointer"
            >
              History
            </button>
          </div>

          <div className="my-2">
            <WaterGlassSvg
              cups={healthToday.waterCups}
              goal={state.settings.waterGoal}
              pouring={pouring}
              compact
            />
          </div>

          <div className="text-center space-y-2">
            <div className="text-sm text-slate-700">
              <span className="text-2xl font-display font-semibold text-slate-900">
                {healthToday.waterCups}
              </span>{' '}
              of {state.settings.waterGoal} cups
            </div>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => adjustWater(-1)}
                aria-label="Decrease water cups"
                className="w-8 h-8 rounded-full bg-slate-200/70 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => adjustWater(1)}
                aria-label="Add one cup of water"
                className="px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 cursor-pointer transition-all shadow-xs"
                style={{
                  backgroundColor: tokens.buttonPrimaryBg,
                  color: tokens.buttonPrimaryText,
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Cup</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Add/Edit Schedule Event Modal */}
      <Modal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        title={editingEvent ? 'Edit schedule block' : "Add to today's schedule"}
      >
        <form onSubmit={saveQuickEvent} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Title</label>
            <input
              type="text"
              required
              value={evTitle}
              onChange={(e) => setEvTitle(e.target.value)}
              placeholder="e.g., Coffee with Maya"
              className="w-full rounded-xl border border-slate-300/80 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Start time</label>
              <input
                type="time"
                value={evStart}
                onChange={(e) => setEvStart(e.target.value)}
                className="w-full rounded-xl border border-slate-300/80 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">End time</label>
              <input
                type="time"
                value={evEnd}
                onChange={(e) => setEvEnd(e.target.value)}
                className="w-full rounded-xl border border-slate-300/80 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Tag color</label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(EVENT_COLORS) as EventColor[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setEvColor(c)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-all ${
                    evColor === c ? 'ring-2 ring-slate-700 scale-105' : 'opacity-80'
                  }`}
                  style={{
                    backgroundColor: EVENT_COLORS[c].bg,
                    borderColor: EVENT_COLORS[c].border,
                    color: EVENT_COLORS[c].text,
                  }}
                >
                  {EVENT_COLORS[c].label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {editingEvent ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    updateState((prev) => ({
                      ...prev,
                      events: prev.events.map((item) =>
                        item.id === editingEvent.id
                          ? { ...item, completed: !item.completed }
                          : item
                      ),
                    }));
                    setEventModalOpen(false);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  {editingEvent.completed ? 'Mark upcoming' : 'Mark done'}
                </button>
                <button
                  type="button"
                  onClick={deleteEditingEvent}
                  className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                  aria-label="Delete event"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <span />
            )}

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-medium cursor-pointer shadow-sm"
              style={{
                backgroundColor: tokens.buttonPrimaryBg,
                color: tokens.buttonPrimaryText,
              }}
            >
              {editingEvent ? 'Save changes' : 'Add to schedule'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
