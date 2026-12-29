import React, { useMemo, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { PageHeading } from '../components/artwork/PageHeading';
import { Modal } from '../components/ui/Modal';
import { usePlanner } from '../context/PlannerContext';
import { GoalCategory, GoalItem } from '../types/planner';
import { formatShortDate } from '../utils/dateUtils';

const CATEGORIES: ('All' | GoalCategory)[] = ['All', 'Personal', 'Career', 'Health', 'Learning', 'Finance'];

export const GoalsView: React.FC = () => {
  const { state, tokens, updateState, markDeleted } = usePlanner();
  const [filter, setFilter] = useState<'All' | GoalCategory>('All');
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Personal');
  const [targetDate, setTargetDate] = useState(`${state.settings.year}-12-31`);
  const [notes, setNotes] = useState('');
  const [milestonesText, setMilestonesText] = useState('');

  const visibleGoals = useMemo(
    () => (filter === 'All' ? state.goals : state.goals.filter((g) => g.category === filter)),
    [state.goals, filter]
  );

  const createGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const milestones = milestonesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((m, idx) => ({ id: `ms-${Date.now()}-${idx}`, title: m, completed: false }));

    const item: GoalItem = {
      id: `gl-${Date.now()}`,
      title: title.trim(),
      category,
      targetDate,
      notes: notes.trim(),
      status: 'in_progress',
      milestones,
      updatedAt: new Date().toISOString(),
    };
    updateState((prev) => ({ ...prev, goals: [item, ...prev.goals] }));
    setTitle('');
    setNotes('');
    setMilestonesText('');
    setModalOpen(false);
  };

  const toggleMilestone = (goalId: string, milestoneId: string) => {
    updateState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const nextMs = g.milestones.map((m) =>
          m.id === milestoneId ? { ...m, completed: !m.completed } : m
        );
        const allDone = nextMs.length > 0 && nextMs.every((m) => m.completed);
        return {
          ...g,
          milestones: nextMs,
          status: allDone ? 'completed' : 'in_progress',
          updatedAt: new Date().toISOString(),
        };
      }),
    }));
  };

  const deleteGoal = (goalId: string) => {
    updateState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== goalId),
    }));
    markDeleted(goalId);
  };

  return (
    <div className="space-y-4">
      <PageHeading
        title="Goals"
        tokens={tokens}
        rightSlot={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium shadow-sm cursor-pointer"
            style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
          >
            <Plus className="w-4 h-4" />
            <span>New goal</span>
          </button>
        }
      />

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer border ${
              filter === cat
                ? 'text-white border-transparent shadow-xs'
                : 'bg-white/75 text-slate-700 border-white hover:bg-white'
            }`}
            style={filter === cat ? { backgroundColor: tokens.buttonPrimaryBg } : undefined}
          >
            {cat}
          </button>
        ))}
      </div>

      {visibleGoals.length === 0 ? (
        <div
          className="glass-card rounded-[22px] p-10 text-center text-sm text-slate-500 border"
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          No goals in this category yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleGoals.map((goal) => {
            const doneCount = goal.milestones.filter((m) => m.completed).length;
            const pct =
              goal.milestones.length > 0
                ? Math.round((doneCount / goal.milestones.length) * 100)
                : goal.status === 'completed'
                ? 100
                : 0;

            return (
              <article
                key={goal.id}
                className="glass-card rounded-[22px] p-5 border flex flex-col justify-between space-y-4"
                style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white text-slate-700 border border-slate-200/70">
                        {goal.category}
                      </span>
                      <h2 className="font-display text-2xl font-medium text-slate-900 mt-1.5">
                        {goal.title}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteGoal(goal.id)}
                      aria-label="Delete goal"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {goal.notes && <p className="text-xs text-slate-600 mt-1.5">{goal.notes}</p>}

                  {/* Progress Bar */}
                  <div className="mt-4">
                    <div className="flex justify-between text-xs text-slate-600 mb-1">
                      <span>Target: {formatShortDate(goal.targetDate)}</span>
                      <span className="font-semibold text-slate-800">{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: tokens.buttonPrimaryBg }}
                      />
                    </div>
                  </div>
                </div>

                {/* Milestones */}
                {goal.milestones.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-200/60">
                    {goal.milestones.map((ms) => (
                      <button
                        key={ms.id}
                        type="button"
                        onClick={() => toggleMilestone(goal.id, ms.id)}
                        className="w-full flex items-center gap-2.5 text-left text-xs sm:text-sm py-1 cursor-pointer"
                      >
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                            ms.completed
                              ? 'text-white border-transparent'
                              : 'border-slate-400 bg-white'
                          }`}
                          style={ms.completed ? { backgroundColor: tokens.buttonPrimaryBg } : undefined}
                        >
                          {ms.completed && <Check className="w-3 h-3" />}
                        </span>
                        <span className={ms.completed ? 'line-through text-slate-400' : 'text-slate-700'}>
                          {ms.title}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create new goal">
        <form onSubmit={createGoal} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Goal title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Run a half marathon"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GoalCategory)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Target date</label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Why / Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional motivation"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Milestones (one per line)
            </label>
            <textarea
              rows={3}
              value={milestonesText}
              onChange={(e) => setMilestonesText(e.target.value)}
              placeholder={'Sign up for race\nComplete 10K training\nTaper week'}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-medium cursor-pointer"
              style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
            >
              Save goal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
