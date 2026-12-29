import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { PageHeading } from '../components/artwork/PageHeading';
import { Modal } from '../components/ui/Modal';
import { usePlanner } from '../context/PlannerContext';
import { EVENT_COLORS } from '../themes/themeConfig';
import { EventColor, ScheduleEvent } from '../types/planner';
import {
  addMonths,
  formatMonthYear,
  formatShortDate,
  formatTimeStr,
  getCalendarGridDays,
  parseISODate,
  toISODate,
} from '../utils/dateUtils';

export const CalendarView: React.FC = () => {
  const { state, tokens, now, updateState, markDeleted, calendarFocusDate, setCalendarFocusDate } = usePlanner();
  const todayIso = toISODate(now);

  const [selectedDate, setSelectedDate] = useState<string>(() => calendarFocusDate ?? todayIso);
  const [viewCursor, setViewCursor] = useState<{ year: number; monthIndex: number }>(() => {
    const base = parseISODate(calendarFocusDate ?? todayIso);
    return { year: base.getFullYear(), monthIndex: base.getMonth() };
  });

  useEffect(() => {
    if (calendarFocusDate) {
      const d = parseISODate(calendarFocusDate);
      setViewCursor({ year: d.getFullYear(), monthIndex: d.getMonth() });
      setSelectedDate(calendarFocusDate);
      setCalendarFocusDate(null);
    }
  }, [calendarFocusDate, setCalendarFocusDate]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleEvent | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayIso);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [color, setColor] = useState<EventColor>('sage');
  const [notes, setNotes] = useState('');

  const gridDays = useMemo(
    () => getCalendarGridDays(viewCursor.year, viewCursor.monthIndex, state.settings.weekStartsOn),
    [viewCursor, state.settings.weekStartsOn]
  );

  const weekdayHeaders =
    state.settings.weekStartsOn === 'monday'
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const eventsByDate = useMemo(() => {
    const map: Record<string, ScheduleEvent[]> = {};
    for (const ev of state.events) {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    }
    for (const k of Object.keys(map)) {
      map[k].sort((a, b) => a.startTime.localeCompare(b.startTime));
    }
    return map;
  }, [state.events]);

  const todosByDate = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of state.todos) {
      if (!t.completed && t.dueDate) {
        map[t.dueDate] = (map[t.dueDate] ?? 0) + 1;
      }
    }
    return map;
  }, [state.todos]);

  const selectedEvents = eventsByDate[selectedDate] ?? [];
  const selectedTodos = useMemo(
    () => state.todos.filter((t) => t.dueDate === selectedDate),
    [state.todos, selectedDate]
  );

  const openAddModal = () => {
    setEditing(null);
    setTitle('');
    setDate(selectedDate);
    setStartTime('10:00');
    setEndTime('11:00');
    setColor('sage');
    setNotes('');
    setModalOpen(true);
  };

  const openEditModal = (ev: ScheduleEvent) => {
    setEditing(ev);
    setTitle(ev.title);
    setDate(ev.date);
    setStartTime(ev.startTime);
    setEndTime(ev.endTime);
    setColor(ev.color);
    setNotes(ev.notes ?? '');
    setModalOpen(true);
  };

  const saveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const stamp = new Date().toISOString();
    updateState((prev) => {
      if (editing) {
        return {
          ...prev,
          events: prev.events.map((ev) =>
            ev.id === editing.id
              ? { ...ev, title: title.trim(), date, startTime, endTime, color, notes, updatedAt: stamp }
              : ev
          ),
        };
      }
      return {
        ...prev,
        events: [
          ...prev.events,
          {
            id: `ev-${Date.now()}`,
            date,
            startTime,
            endTime,
            title: title.trim(),
            color,
            notes,
            updatedAt: stamp,
          },
        ],
      };
    });
    setSelectedDate(date);
    setModalOpen(false);
  };

  const deleteEvent = (id: string) => {
    updateState((prev) => ({
      ...prev,
      events: prev.events.filter((ev) => ev.id !== id),
    }));
    markDeleted(id);
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeading
        title="Calendar"
        tokens={tokens}
        rightSlot={
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-white/80 rounded-xl p-1 border border-white">
              <button
                type="button"
                onClick={() => setViewCursor((c) => addMonths(c.year, c.monthIndex, -1))}
                aria-label="Previous month"
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewCursor({ year: now.getFullYear(), monthIndex: now.getMonth() });
                  setSelectedDate(todayIso);
                }}
                className="px-3 py-1 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setViewCursor((c) => addMonths(c.year, c.monthIndex, 1))}
                aria-label="Next month"
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={openAddModal}
              className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-1.5 shadow-sm cursor-pointer"
              style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
            >
              <Plus className="w-4 h-4" />
              <span>New event</span>
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Month Grid */}
        <section
          className="lg:col-span-8 glass-card rounded-[22px] p-4 sm:p-5 border"
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-2xl font-medium text-slate-900">
              {formatMonthYear(viewCursor.year, viewCursor.monthIndex)}
            </h2>
            <span className="text-xs text-slate-500">Tap a day to view or add blocks</span>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
            {weekdayHeaders.map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {gridDays.map((cell) => {
              const dayEvents = eventsByDate[cell.iso] ?? [];
              const dueCount = todosByDate[cell.iso] ?? 0;
              const isSelected = cell.iso === selectedDate;
              const isToday = cell.iso === todayIso;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDate(cell.iso)}
                  className={`min-h-[58px] sm:min-h-[82px] p-1.5 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    isSelected
                      ? 'ring-2 ring-slate-700 bg-white shadow-sm border-transparent'
                      : cell.inMonth
                      ? 'bg-white/65 hover:bg-white border-white/80'
                      : 'bg-white/25 text-slate-400 border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between w-full gap-0.5">
                    <span
                      className={`text-[11px] sm:text-xs font-medium w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center shrink-0 ${
                        isToday ? 'text-white font-semibold' : ''
                      }`}
                      style={isToday ? { backgroundColor: tokens.buttonPrimaryBg } : undefined}
                    >
                      {cell.dayNumber}
                    </span>
                    {dueCount > 0 && (
                      <span className="text-[9px] sm:text-[10px] px-1 rounded-full bg-amber-100 text-amber-800 font-medium">
                        {dueCount}
                      </span>
                    )}
                  </div>

                  {/* Mobile dot indicators / Desktop mini pills */}
                  <div className="mt-1 space-y-0.5 w-full">
                    <div className="hidden sm:block space-y-0.5">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className="text-[10px] px-1.5 py-0.5 rounded truncate font-medium"
                          style={{
                            backgroundColor: EVENT_COLORS[ev.color].bg,
                            color: EVENT_COLORS[ev.color].text,
                          }}
                        >
                          {ev.title}
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <div className="text-[10px] text-slate-500 pl-1">+{dayEvents.length - 2} more</div>
                      )}
                    </div>
                    <div className="flex sm:hidden gap-1 flex-wrap">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <span
                          key={ev.id}
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: EVENT_COLORS[ev.color].border }}
                        />
                      ))}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Day Agenda */}
        <section
          className="lg:col-span-4 glass-card rounded-[22px] p-5 border space-y-4"
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Selected day</p>
              <h3 className="font-display text-2xl font-medium text-slate-900">
                {formatShortDate(selectedDate)}
              </h3>
            </div>
            <button
              type="button"
              onClick={openAddModal}
              className="px-3 py-1.5 rounded-xl text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              + Add
            </button>
          </div>

          <div className="space-y-2.5">
            {selectedEvents.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center bg-white/50 rounded-xl">
                No time blocks on this day.
              </p>
            ) : (
              selectedEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => openEditModal(ev)}
                  className="w-full text-left p-3 rounded-xl border transition-all hover:brightness-97 cursor-pointer"
                  style={{
                    backgroundColor: EVENT_COLORS[ev.color].bg,
                    borderColor: EVENT_COLORS[ev.color].border,
                    color: EVENT_COLORS[ev.color].text,
                  }}
                >
                  <div className="flex items-center justify-between text-xs opacity-75 mb-0.5">
                    <span>
                      {formatTimeStr(ev.startTime, state.settings.timeFormat)} –{' '}
                      {formatTimeStr(ev.endTime, state.settings.timeFormat)}
                    </span>
                    {ev.completed && <span>Done</span>}
                  </div>
                  <div className="text-sm font-medium">{ev.title}</div>
                  {ev.notes && <p className="text-xs opacity-75 mt-1">{ev.notes}</p>}
                </button>
              ))
            )}
          </div>

          {selectedTodos.length > 0 && (
            <div className="pt-3 border-t border-slate-200/70">
              <p className="text-xs font-semibold text-slate-600 mb-2">Due tasks</p>
              <div className="space-y-1.5">
                {selectedTodos.map((t) => (
                  <label
                    key={t.id}
                    className="flex items-center gap-2.5 text-sm text-slate-800 bg-white/65 px-3 py-2 rounded-xl cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={t.completed}
                      onChange={() =>
                        updateState((prev) => ({
                          ...prev,
                          todos: prev.todos.map((item) =>
                            item.id === t.id ? { ...item, completed: !item.completed } : item
                          ),
                        }))
                      }
                      className="rounded"
                    />
                    <span className={t.completed ? 'line-through text-slate-400' : ''}>{t.title}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit calendar event' : 'New calendar event'}
      >
        <form onSubmit={saveEvent} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Event name"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Date</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Start</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">End</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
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
              placeholder="Optional details or location"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Color</label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(EVENT_COLORS) as EventColor[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
                    color === c ? 'ring-2 ring-slate-700' : 'opacity-75'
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
            {editing ? (
              <button
                type="button"
                onClick={() => deleteEvent(editing.id)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-medium cursor-pointer"
              style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
            >
              Save event
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
