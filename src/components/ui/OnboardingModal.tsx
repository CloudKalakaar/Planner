import React, { useState } from 'react';
import { ArrowRight, Check, Cloud, Sparkles } from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import { THEMES } from '../../themes/themeConfig';
import { ThemeId } from '../../types/planner';
import { ThemeThumbnail } from '../artwork/ThemeThumbnail';

const THEME_ORDER: ThemeId[] = ['winter', 'spring', 'summer', 'autumn'];

export const OnboardingModal: React.FC = () => {
  const { state, tokens, updateState, setTheme, connectGoogleDrive, driveConnected } = usePlanner();
  const [step, setStep] = useState<1 | 2>(1);

  const [name, setName] = useState(state.settings.userName || '');
  const [year, setYear] = useState(state.settings.year || 2027);
  const [currency, setCurrency] = useState(state.settings.currency || '$');
  const [timeFormat, setTimeFormat] = useState<'12h' | '24h'>(state.settings.timeFormat || '12h');
  const [stepsGoal, setStepsGoal] = useState(state.settings.stepsGoal || 8000);
  const [waterGoal, setWaterGoal] = useState(state.settings.waterGoal || 8);
  const [connectingDrive, setConnectingDrive] = useState(false);

  if (state.settings.onboardingCompleted) return null;

  const finishSetup = (e?: React.FormEvent) => {
    e?.preventDefault();
    updateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        userName: name.trim() || 'Friend',
        year: year || 2027,
        currency,
        timeFormat,
        stepsGoal: Math.max(1000, stepsGoal),
        waterGoal: Math.max(1, waterGoal),
        onboardingCompleted: true,
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const handleDriveConnect = async () => {
    setConnectingDrive(true);
    const ok = await connectGoogleDrive({ interactive: true });
    setConnectingDrive(false);
    if (ok) {
      // If cloud already had a user profile, mark onboarding done if remote pulled it, or stay on step 2 to let them confirm
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 overflow-y-auto">
      <div className="fixed inset-0 bg-slate-950/45 backdrop-blur-md" />

      <div className="relative w-full max-w-lg rounded-[28px] bg-[#FAF8F4]/95 backdrop-blur-2xl border border-white/85 shadow-[0_32px_70px_-15px_rgba(15,23,30,0.45)] p-6 sm:p-8 animate-page-enter my-auto">
        {/* Progress Pill */}
        <div className="flex items-center justify-between mb-5">
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium"
            style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
          >
            <Sparkles className="w-3 h-3" />
            <span>Welcome to your {year} Planner</span>
          </span>
          <span className="text-xs text-slate-500">Step {step} of 2</span>
        </div>

        {step === 1 ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setStep(2);
            }}
            className="space-y-5"
          >
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-medium text-slate-900 leading-tight">
                Make this space yours
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Your planner starts completely fresh and empty. Tell us a few basics to personalize your dashboard.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Your name</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Alex"
                  className="w-full rounded-xl border border-slate-300/80 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Year</label>
                <input
                  type="number"
                  min={2024}
                  max={2035}
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value) || 2027)}
                  className="w-full rounded-xl border border-slate-300/80 bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            {/* Seasonal Artwork Selector */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-2">
                Pick a seasonal backdrop
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {THEME_ORDER.map((id) => {
                  const active = state.settings.theme === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTheme(id)}
                      className={`p-2.5 rounded-2xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? 'bg-white border-slate-800 shadow-sm scale-[1.02]'
                          : 'bg-white/60 border-white hover:bg-white'
                      }`}
                    >
                      <ThemeThumbnail
                        theme={id}
                        title={THEMES[id].name}
                        active={active}
                        onClick={() => setTheme(id)}
                      />
                      <span className="text-[11px] font-medium text-slate-800">
                        {THEMES[id].name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium shadow-sm cursor-pointer"
                style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={finishSetup} className="space-y-5">
            <div>
              <h2 className="font-display text-3xl font-medium text-slate-900">
                Daily goals &amp; cloud sync
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Customize your targets and optionally link Google Drive to sync incrementally across your phone and desktop.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Daily steps goal</label>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  value={stepsGoal}
                  onChange={(e) => setStepsGoal(Number(e.target.value) || 8000)}
                  className="w-full rounded-xl border border-slate-300/80 bg-white px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Daily water (cups)</label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={waterGoal}
                  onChange={(e) => setWaterGoal(Number(e.target.value) || 8)}
                  className="w-full rounded-xl border border-slate-300/80 bg-white px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full rounded-xl border border-slate-300/80 bg-white px-3 py-2 text-sm"
                >
                  <option value="$">$ USD</option>
                  <option value="₹">₹ INR</option>
                  <option value="€">€ EUR</option>
                  <option value="£">£ GBP</option>
                  <option value="¥">¥ JPY</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Time format</label>
                <select
                  value={timeFormat}
                  onChange={(e) => setTimeFormat(e.target.value as '12h' | '24h')}
                  className="w-full rounded-xl border border-slate-300/80 bg-white px-3 py-2 text-sm"
                >
                  <option value="12h">12-hour (9:41 AM)</option>
                  <option value="24h">24-hour (09:41)</option>
                </select>
              </div>
            </div>

            {/* Google Drive Quick Connect */}
            <div className="rounded-2xl p-4 bg-white/85 border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <Cloud className="w-4 h-4 text-sky-600" />
                  <span>Google Drive Multi-Device Sync</span>
                </div>
                {driveConnected && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                    <Check className="w-3 h-3" /> Connected
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Already using this planner on another device? Sign in with the same Gmail to merge your existing data automatically.
              </p>
              <button
                type="button"
                disabled={connectingDrive}
                onClick={handleDriveConnect}
                className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-medium bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer disabled:opacity-60"
              >
                {connectingDrive
                  ? 'Connecting to Google Drive...'
                  : driveConnected
                  ? `Connected (${state.gdrive.lockedEmail || 'Google Drive'})`
                  : 'Connect Google Drive (Optional)'}
              </button>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium shadow-sm cursor-pointer"
                style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
              >
                <span>Open my planner</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
