import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Moon, Plus, Star } from 'lucide-react';
import { PageHeading } from '../components/artwork/PageHeading';
import { WaterGlassSvg } from '../components/artwork/WaterGlassSvg';
import { StepsRingSvg } from '../components/charts/StepsRingSvg';
import { usePlanner } from '../context/PlannerContext';
import { HealthDayLog, MoodValue } from '../types/planner';
import { addDays, getLastNDays, parseISODate, toISODate } from '../utils/dateUtils';

const MOOD_OPTIONS: { value: MoodValue; label: string; mouthPath: string }[] = [
  { value: 1, label: 'Low', mouthPath: 'M9 17 Q12 13 15 17' },
  { value: 2, label: 'Tired', mouthPath: 'M9 16 Q12 14.5 15 16' },
  { value: 3, label: 'Okay', mouthPath: 'M9 15.5 L15 15.5' },
  { value: 4, label: 'Good', mouthPath: 'M9 14.5 Q12 17.5 15 14.5' },
  { value: 5, label: 'Great', mouthPath: 'M8.5 14 Q12 18.5 15.5 14' },
];

export const HealthView: React.FC = () => {
  const { state, tokens, now, updateState } = usePlanner();
  const todayIso = toISODate(now);
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [pouring, setPouring] = useState(false);

  const dayLog: HealthDayLog = state.healthLogs[selectedDate] ?? {
    date: selectedDate,
    steps: 0,
    waterCups: 0,
    mood: null,
    sleepHours: 7.5,
    bedtime: '22:45',
    wakeTime: '06:30',
    sleepQuality: 4,
    checkInNote: '',
  };

  const updateDayLog = (patch: Partial<HealthDayLog>) => {
    updateState((prev) => {
      const existing = prev.healthLogs[selectedDate] ?? {
        date: selectedDate,
        steps: 0,
        waterCups: 0,
        mood: null,
        sleepHours: 7.5,
      };
      return {
        ...prev,
        healthLogs: {
          ...prev.healthLogs,
          [selectedDate]: { ...existing, ...patch, updatedAt: new Date().toISOString() },
        },
      };
    });
  };

  const updateGoal = (key: 'stepsGoal' | 'waterGoal', value: number) => {
    updateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        [key]: Math.max(1, value),
      },
    }));
  };

  const last7 = useMemo(() => {
    const dates = getLastNDays(selectedDate, 7);
    return dates.map((iso) => {
      const steps = state.healthLogs[iso]?.steps ?? 0;
      const d = parseISODate(iso);
      const label = iso === selectedDate && iso === todayIso ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' });
      return { iso, steps, label };
    });
  }, [selectedDate, state.healthLogs, todayIso]);

  const stepsGoal = state.settings.stepsGoal;
  const waterGoal = state.settings.waterGoal;
  const remainingSteps = Math.max(0, stepsGoal - dayLog.steps);

  const avgSteps = Math.round(last7.reduce((s, d) => s + d.steps, 0) / 7);
  const goalDays = last7.filter((d) => d.steps >= stepsGoal).length;
  const maxChartSteps = Math.max(12000, stepsGoal * 1.2, ...last7.map((d) => d.steps));
  const chartStepTop = Math.ceil(maxChartSteps / 2000) * 2000;

  return (
    <div className="space-y-5">
      <PageHeading
        title="Health"
        tokens={tokens}
        rightSlot={
          <div className="flex flex-wrap items-center gap-1.5 bg-white/80 rounded-xl p-1 border border-white">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => addDays(d, -1))}
              aria-label="Previous day"
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(todayIso)}
              className="px-3 py-1 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate((d) => addDays(d, 1))}
              aria-label="Next day"
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              aria-label="Select health date"
              className="ml-1 px-2 py-1 rounded-lg text-xs bg-white border border-slate-200 text-slate-700"
            />
          </div>
        }
      />

      {/* Top 3-column bento row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        {/* Steps Dark Card */}
        <section
          className="md:col-span-4 glass-dark-card rounded-[22px] p-5 border border-white/15 flex flex-col justify-between relative overflow-hidden"
          style={{ background: tokens.darkCardGradient }}
        >
          <h2 className="font-display text-2xl font-medium" style={{ color: tokens.accentGold }}>
            Steps
          </h2>

          <div className="my-4 flex justify-center">
            <StepsRingSvg
              steps={dayLog.steps}
              goal={stepsGoal}
              tokens={tokens}
              subLabel={remainingSteps > 0 ? `${remainingSteps.toLocaleString()} to go` : 'Goal reached!'}
              size={156}
            />
          </div>

          <div className="space-y-2.5 text-xs text-white/85">
            <div className="flex items-center justify-between gap-2">
              <span>Today</span>
              <div className="flex items-center bg-white/12 rounded-xl px-1.5 py-1 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateDayLog({ steps: Math.max(0, dayLog.steps - 250) })}
                  className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
                  aria-label="Subtract 250 steps"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={dayLog.steps}
                  onChange={(e) => updateDayLog({ steps: Math.max(0, Number(e.target.value) || 0) })}
                  aria-label="Today's steps"
                  className="w-16 text-center bg-transparent text-white font-medium focus:outline-none tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => updateDayLog({ steps: dayLog.steps + 250 })}
                  className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
                  aria-label="Add 250 steps"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span>Daily goal</span>
              <div className="flex items-center bg-white/12 rounded-xl px-1.5 py-1 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateGoal('stepsGoal', Math.max(1000, stepsGoal - 500))}
                  className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
                  aria-label="Decrease daily step goal"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  value={stepsGoal}
                  onChange={(e) => updateGoal('stepsGoal', Math.max(1000, Number(e.target.value) || 1000))}
                  aria-label="Daily step goal"
                  className="w-16 text-center bg-transparent text-white font-medium focus:outline-none tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => updateGoal('stepsGoal', stepsGoal + 500)}
                  className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
                  aria-label="Increase daily step goal"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Last 7 Days Bar Chart */}
        <section
          className="md:col-span-5 glass-card rounded-[22px] p-5 border flex flex-col justify-between"
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          <div>
            <h2 className="font-display text-2xl font-medium text-slate-900">Last 7 days</h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {avgSteps.toLocaleString()} steps a day on average. Goal reached on {goalDays}{' '}
              {goalDays === 1 ? 'day' : 'days'}. The dashed line is your goal.
            </p>
          </div>

          <div className="mt-4">
            <svg viewBox="0 0 360 215" className="w-full h-52 overflow-visible" role="img" aria-label="Last 7 days steps bar chart">
              {/* Grid lines: 0, mid, top */}
              {[0, 0.5, 1].map((frac, idx) => {
                const y = 178 - frac * 140;
                const val = Math.round(chartStepTop * frac);
                return (
                  <g key={idx}>
                    <line x1="42" y1={y} x2="352" y2={y} stroke="#CBD5D8" strokeWidth="1" />
                    <text x="36" y={y + 4} textAnchor="end" fontSize="10" fill="#64748B">
                      {val === 0 ? '0' : val >= 1000 ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : val}
                    </text>
                  </g>
                );
              })}

              {/* Dashed Goal Line */}
              {(() => {
                const goalY = 178 - Math.min(1, stepsGoal / chartStepTop) * 140;
                return (
                  <line
                    x1="42"
                    y1={goalY}
                    x2="352"
                    y2={goalY}
                    stroke="#64748B"
                    strokeWidth="1.3"
                    strokeDasharray="4 4"
                  />
                );
              })()}

              {/* Bars */}
              {last7.map((d, i) => {
                const barW = 24;
                const gap = 19;
                const x = 52 + i * (barW + gap);
                const h = Math.max(4, Math.min(140, (d.steps / chartStepTop) * 140));
                const y = 178 - h;
                const metGoal = d.steps >= stepsGoal;

                return (
                  <g key={d.iso}>
                    <text x={x + barW / 2} y={y - 6} textAnchor="middle" fontSize="9.5" fill="#334155" fontWeight="500">
                      {d.steps >= 10000 ? `${(d.steps / 1000).toFixed(1)}k` : d.steps.toLocaleString()}
                    </text>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={h}
                      rx="5"
                      fill={metGoal ? tokens.chartBarActive : tokens.chartBarMuted}
                      className="transition-all duration-300"
                    />
                    <text x={x + barW / 2} y="196" textAnchor="middle" fontSize="10.5" fill="#475569">
                      {d.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* Water Card */}
        <section
          className="md:col-span-3 glass-card rounded-[22px] p-5 border flex flex-col justify-between"
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          <h2 className="font-display text-2xl font-medium text-slate-900">Water</h2>

          <div className="my-2">
            <WaterGlassSvg cups={dayLog.waterCups} goal={waterGoal} pouring={pouring} />
          </div>

          <div className="space-y-3">
            <div className="text-center text-sm text-slate-700">
              <span className="text-2xl font-display font-semibold text-slate-900">
                {dayLog.waterCups}
              </span>{' '}
              of {waterGoal} cups
            </div>

            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex items-center justify-between gap-2">
                <span>Today</span>
                <div className="flex items-center bg-white rounded-xl px-1.5 py-1 border border-slate-200/80 gap-2">
                  <button
                    type="button"
                    onClick={() => updateDayLog({ waterCups: Math.max(0, dayLog.waterCups - 1) })}
                    className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
                    aria-label="Subtract water cup"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-5 text-center font-medium text-slate-900 tabular-nums">
                    {dayLog.waterCups}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPouring(true);
                      window.setTimeout(() => setPouring(false), 1250);
                      updateDayLog({ waterCups: dayLog.waterCups + 1 });
                    }}
                    className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
                    aria-label="Add water cup"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span>Daily goal</span>
                <div className="flex items-center bg-white rounded-xl px-1.5 py-1 border border-slate-200/80 gap-2">
                  <button
                    type="button"
                    onClick={() => updateGoal('waterGoal', Math.max(1, waterGoal - 1))}
                    className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
                    aria-label="Decrease daily water goal"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-5 text-center font-medium text-slate-900 tabular-nums">
                    {waterGoal}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateGoal('waterGoal', waterGoal + 1)}
                    className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
                    aria-label="Increase daily water goal"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom 2-column row: Daily check-in + Sleep */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <section
          className="md:col-span-7 glass-card rounded-[22px] p-5 border space-y-4"
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          <h2 className="font-display text-2xl font-medium text-slate-900">Daily check-in</h2>

          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <span className="text-sm text-slate-600 w-14">Mood</span>
            <div className="flex items-center gap-2 sm:gap-3">
              {MOOD_OPTIONS.map((m) => {
                const active = dayLog.mood === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => updateDayLog({ mood: m.value })}
                    title={m.label}
                    aria-label={`Mood: ${m.label}`}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                      active ? 'scale-110 shadow-sm' : 'text-slate-500 hover:bg-white/80'
                    }`}
                    style={
                      active
                        ? { backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }
                        : undefined
                    }
                  >
                    <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.7">
                      <circle cx="12" cy="12" r="9.5" />
                      <circle cx="9" cy="10" r="0.8" fill="currentColor" />
                      <circle cx="15" cy="10" r="0.8" fill="currentColor" />
                      <path d={m.mouthPath} strokeLinecap="round" />
                    </svg>
                  </button>
                );
              })}
            </div>
            {dayLog.mood && (
              <span className="text-sm font-medium text-slate-800">
                {MOOD_OPTIONS.find((m) => m.value === dayLog.mood)?.label}
              </span>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">
              How does your body &amp; mind feel today?
            </label>
            <textarea
              rows={2}
              value={dayLog.checkInNote ?? ''}
              onChange={(e) => updateDayLog({ checkInNote: e.target.value })}
              placeholder="Write a quick reflection on energy, focus, or gratitude..."
              className="w-full rounded-xl border border-slate-200/80 bg-white/80 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
            />
          </div>
        </section>

        <section
          className="md:col-span-5 glass-dark-card rounded-[22px] p-5 border border-white/15 flex flex-col justify-between text-white"
          style={{ background: tokens.darkCardGradient }}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-medium" style={{ color: tokens.accentGold }}>
              Sleep
            </h2>
            <Moon className="w-5 h-5 text-white/70" />
          </div>

          <div className="my-4 flex items-center justify-between">
            <div>
              <div className="text-3xl font-semibold tabular-nums">
                {dayLog.sleepHours.toFixed(1)} <span className="text-base font-normal text-white/70">hrs</span>
              </div>
              <div className="text-xs text-white/65 mt-0.5">Target: 8.0 hrs</div>
            </div>
            <div className="flex items-center gap-2 bg-white/12 rounded-xl p-1">
              <button
                type="button"
                onClick={() => updateDayLog({ sleepHours: Math.max(0, +(dayLog.sleepHours - 0.5).toFixed(1)) })}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                aria-label="Decrease sleep hours"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => updateDayLog({ sleepHours: Math.min(16, +(dayLog.sleepHours + 0.5).toFixed(1)) })}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                aria-label="Increase sleep hours"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-white/65 mb-1">Bedtime</label>
              <input
                type="time"
                value={dayLog.bedtime ?? '22:45'}
                onChange={(e) => updateDayLog({ bedtime: e.target.value })}
                className="w-full rounded-xl bg-white/12 border border-white/15 px-2.5 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="block text-white/65 mb-1">Wake up</label>
              <input
                type="time"
                value={dayLog.wakeTime ?? '06:30'}
                onChange={(e) => updateDayLog({ wakeTime: e.target.value })}
                className="w-full rounded-xl bg-white/12 border border-white/15 px-2.5 py-1.5 text-white"
              />
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-white/70">Quality</span>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => updateDayLog({ sleepQuality: q as 1 | 2 | 3 | 4 | 5 })}
                  aria-label={`Sleep quality ${q} of 5`}
                  className="p-0.5 cursor-pointer"
                >
                  <Star
                    className="w-4 h-4"
                    fill={(dayLog.sleepQuality ?? 4) >= q ? '#F3CE7B' : 'none'}
                    stroke={(dayLog.sleepQuality ?? 4) >= q ? '#F3CE7B' : 'rgba(255,255,255,0.4)'}
                  />
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
