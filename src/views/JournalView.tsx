import React, { useMemo, useRef, useState } from 'react';
import {
  Bell,
  ChevronLeft,
  CloudRain,
  CloudSnow,
  Download,
  Flame,
  ImagePlus,
  Mic,
  MicOff,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Wind,
  Cloud,
  X,
} from 'lucide-react';
import { PageHeading } from '../components/artwork/PageHeading';
import { Modal } from '../components/ui/Modal';
import { usePlanner } from '../context/PlannerContext';
import { JournalEntry, MoodValue, WeatherStamp } from '../types/planner';
import {
  calculateHabitStreak,
  formatFullDate,
  formatTimestamp,
  getLastNDays,
  toISODate,
} from '../utils/dateUtils';

const PROMPT_CATEGORIES: Record<string, string[]> = {
  Morning: [
    'What is the one thing that would make today feel meaningful?',
    'How do I want to carry my energy into today’s conversations?',
    'What gentle boundary will protect my focus today?',
  ],
  Gratitude: [
    'What small ordinary moment brought me quiet joy today?',
    'Who made my week slightly softer or easier, and why?',
    'What part of my daily routine am I deeply thankful for right now?',
  ],
  Evening: [
    'What went better than expected today?',
    'What can I forgive myself for and leave behind tonight?',
    'If today were a chapter title, what would I name it?',
  ],
  Clarity: [
    'What feels lighter now than it did a month ago?',
    'Where am I spending energy out of habit instead of intention?',
    'Three things I want this season: ...',
  ],
};

const MOOD_STAMPS: { value: MoodValue; label: string; emoji: string }[] = [
  { value: 1, label: 'Heavy', emoji: '😔' },
  { value: 2, label: 'Tired', emoji: '😌' },
  { value: 3, label: 'Steady', emoji: '🙂' },
  { value: 4, label: 'Bright', emoji: '😊' },
  { value: 5, label: 'Radiant', emoji: '✨' },
];

const WEATHER_STAMPS: { value: WeatherStamp; label: string; icon: typeof Sun }[] = [
  { value: 'sunny', label: 'Sunny', icon: Sun },
  { value: 'cloudy', label: 'Misty', icon: Cloud },
  { value: 'rainy', label: 'Rainy', icon: CloudRain },
  { value: 'snowy', label: 'Snowy', icon: CloudSnow },
  { value: 'breezy', label: 'Breezy', icon: Wind },
  { value: 'starry', label: 'Night', icon: Moon },
];

async function compressImageToDataUrl(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.readAsDataURL(file);
  });

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 640;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export const JournalView: React.FC = () => {
  const { state, tokens, now, updateState, markDeleted, pushToast } = usePlanner();
  const todayIso = toISODate(now);

  const sortedEntries = useMemo(
    () => [...state.journalEntries].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.journalEntries]
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(() => sortedEntries[0]?.id ?? null);
  const [mobileShowEditor, setMobileShowEditor] = useState(false);

  const [promptCat, setPromptCat] = useState<string>('Morning');
  const [gratitudeDraft, setGratitudeDraft] = useState('');
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [dictating, setDictating] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedEntries;
    return sortedEntries.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.body.toLowerCase().includes(q) ||
        (e.gratitude ?? []).some((g) => g.toLowerCase().includes(q))
    );
  }, [sortedEntries, searchQuery]);

  const activeEntry = useMemo(
    () => filteredEntries.find((e) => e.id === selectedId) ?? filteredEntries[0] ?? null,
    [filteredEntries, selectedId]
  );

  const writtenDates = useMemo(
    () => Array.from(new Set(state.journalEntries.map((e) => e.date))),
    [state.journalEntries]
  );
  const journalStreak = useMemo(
    () => calculateHabitStreak(writtenDates, todayIso),
    [writtenDates, todayIso]
  );
  const last14Days = useMemo(() => getLastNDays(todayIso, 14), [todayIso]);
  const writtenSet = useMemo(() => new Set(writtenDates), [writtenDates]);

  const handleNewEntry = () => {
    const timestamp = new Date().toISOString();
    const created: JournalEntry = {
      id: `jr-${Date.now()}`,
      date: todayIso,
      title: formatFullDate(now),
      body: '',
      mood: null,
      weather: null,
      gratitude: [],
      tags: [],
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    updateState((prev) => ({
      ...prev,
      journalEntries: [created, ...prev.journalEntries],
    }));
    setSelectedId(created.id);
    setMobileShowEditor(true);
  };

  const updateActiveEntry = (patch: Partial<JournalEntry>) => {
    if (!activeEntry) return;
    updateState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.map((entry) =>
        entry.id === activeEntry.id
          ? { ...entry, ...patch, updatedAt: new Date().toISOString() }
          : entry
      ),
    }));
  };

  const deleteActiveEntry = () => {
    if (!activeEntry) return;
    const deletedId = activeEntry.id;
    const remaining = sortedEntries.filter((e) => e.id !== deletedId);
    updateState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.filter((e) => e.id !== deletedId),
    }));
    markDeleted(deletedId);
    setSelectedId(remaining[0]?.id ?? null);
    setMobileShowEditor(false);
    pushToast('Journal entry deleted.', 'info');
  };

  const addGratitudeItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEntry || !gratitudeDraft.trim()) return;
    const current = activeEntry.gratitude ?? [];
    updateActiveEntry({ gratitude: [...current, gratitudeDraft.trim()] });
    setGratitudeDraft('');
  };

  const removeGratitudeItem = (idx: number) => {
    if (!activeEntry) return;
    updateActiveEntry({
      gratitude: (activeEntry.gratitude ?? []).filter((_, i) => i !== idx),
    });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeEntry) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      updateActiveEntry({ photoDataUrl: compressed });
      pushToast('Memory photo attached to entry.', 'success');
    } catch {
      pushToast('Could not attach photo.', 'error');
    }
    e.target.value = '';
  };

  const exportEntryMarkdown = () => {
    if (!activeEntry) return;
    const lines = [
      `# ${activeEntry.title}`,
      `Date: ${activeEntry.date}`,
      activeEntry.mood ? `Mood: ${MOOD_STAMPS.find((m) => m.value === activeEntry.mood)?.label}` : '',
      activeEntry.gratitude?.length
        ? `\n## Small Joys\n${activeEntry.gratitude.map((g) => `- ${g}`).join('\n')}`
        : '',
      `\n${activeEntry.body}`,
    ]
      .filter(Boolean)
      .join('\n');
    const blob = new Blob([lines], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `journal-${activeEntry.date}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleDictation = () => {
    if (dictating && recognitionRef.current) {
      recognitionRef.current.stop();
      setDictating(false);
      return;
    }

    const SpeechCtor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!SpeechCtor) {
      pushToast('Voice dictation is supported in Chrome, Edge, and Safari.', 'warning');
      return;
    }

    const rec = new SpeechCtor();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = 'en-US';
    rec.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) {
          transcript += event.results[i][0].transcript + ' ';
        }
      }
      if (transcript.trim() && activeEntry) {
        const prefix = activeEntry.body && !activeEntry.body.endsWith('\n') ? ' ' : '';
        updateActiveEntry({ body: activeEntry.body + prefix + transcript.trim() });
      }
    };
    rec.onerror = () => setDictating(false);
    rec.onend = () => setDictating(false);

    recognitionRef.current = rec;
    rec.start();
    setDictating(true);
  };

  const insertPrompt = () => {
    if (!activeEntry) return;
    const pool = PROMPT_CATEGORIES[promptCat] ?? PROMPT_CATEGORIES.Morning;
    const prompt = pool[Math.floor(Math.random() * pool.length)];
    const spacer = activeEntry.body.trim() ? '\n\n' : '';
    updateActiveEntry({ body: `${activeEntry.body}${spacer}${prompt}\n` });
  };

  const toggleReminder = async (enabled: boolean, time: string) => {
    if (enabled && 'Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // fallback to in-app banner
      }
    }
    updateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        journalReminderEnabled: enabled,
        journalReminderTime: time,
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const wordCount = activeEntry?.body.trim()
    ? activeEntry.body.trim().split(/\s+/).length
    : 0;

  return (
    <div className="space-y-4">
      <PageHeading
        title="Journal"
        tokens={tokens}
        rightSlot={
          <button
            type="button"
            onClick={handleNewEntry}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium shadow-sm cursor-pointer transition-transform active:scale-95"
            style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
          >
            <Plus className="w-4 h-4" />
            <span>New entry</span>
          </button>
        }
      />

      {/* Streak + 14-day Rhythm + Daily Reminder Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div
          className="lg:col-span-5 glass-dark-card rounded-[20px] p-4 border border-white/15 text-white flex items-center justify-between gap-3 animate-rise"
          style={{ background: tokens.darkCardGradient }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/12 flex items-center justify-center">
              <Flame className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="text-sm font-semibold">
                {journalStreak} day{journalStreak === 1 ? '' : 's'} writing streak
              </div>
              <div className="text-[11px] text-white/70">
                {state.journalEntries.length} total entr{state.journalEntries.length === 1 ? 'y' : 'ies'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1" title="Last 14 days activity">
            {last14Days.map((iso) => (
              <span
                key={iso}
                className={`w-2 h-5 rounded-full transition-all ${
                  writtenSet.has(iso) ? 'bg-amber-300 scale-y-105' : 'bg-white/18'
                }`}
              />
            ))}
          </div>
        </div>

        <div
          className="lg:col-span-7 glass-card rounded-[20px] px-5 py-3.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-rise"
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Daily reminder</h2>
            <p className="text-xs text-slate-600">
              {state.settings.journalReminderEnabled
                ? `Active daily nudge at ${state.settings.journalReminderTime}.`
                : 'Pick a quiet evening or morning time to reflect.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReminderModalOpen(true)}
            className="px-4 py-2 rounded-xl text-xs font-medium self-start sm:self-auto cursor-pointer shrink-0 shadow-xs"
            style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
          >
            {state.settings.journalReminderEnabled ? 'Edit reminder' : 'Set a reminder'}
          </button>
        </div>
      </div>

      {/* Split Entries + Studio Editor */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {/* Entry List Column */}
        <div className={`md:col-span-4 space-y-2.5 ${mobileShowEditor ? 'hidden md:block' : 'block'}`}>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search memories..."
              className="w-full rounded-xl bg-white/80 border border-white pl-9 pr-3 py-2 text-xs sm:text-sm focus:outline-none"
            />
          </div>

          {filteredEntries.length === 0 ? (
            <div
              className="glass-card rounded-2xl p-7 text-center text-sm text-slate-500 border space-y-3"
              style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
            >
              <p>Your journal is empty and ready for your first reflection.</p>
              <button
                type="button"
                onClick={handleNewEntry}
                className="px-4 py-2 rounded-xl text-xs font-medium cursor-pointer"
                style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
              >
                Write today&apos;s first entry
              </button>
            </div>
          ) : (
            filteredEntries.map((entry, idx) => {
              const isSelected = activeEntry?.id === entry.id;
              const moodObj = MOOD_STAMPS.find((m) => m.value === entry.mood);
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(entry.id);
                    setMobileShowEditor(true);
                  }}
                  style={{
                    animationDelay: `${Math.min(idx, 6) * 40}ms`,
                    ...(isSelected ? { background: tokens.darkCardGradient } : undefined),
                  }}
                  className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer animate-rise ${
                    isSelected
                      ? 'glass-dark-card text-white border-white/20 shadow-md'
                      : 'bg-white/65 hover:bg-white/90 text-slate-800 border-white/75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-semibold ${isSelected ? 'text-white' : 'text-slate-800'}`}>
                      {formatTimestamp(entry.createdAt, state.settings.timeFormat)}
                    </span>
                    {moodObj && <span className="text-sm">{moodObj.emoji}</span>}
                  </div>
                  <p className={`text-xs mt-1 line-clamp-2 ${isSelected ? 'text-white/75' : 'text-slate-500'}`}>
                    {entry.body.trim() || 'Empty page — tap to start writing...'}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Studio Editor */}
        <section
          className={`md:col-span-8 glass-card rounded-[24px] p-5 sm:p-6 border min-h-[460px] flex flex-col ${
            !mobileShowEditor && filteredEntries.length > 0 ? 'hidden md:flex' : 'flex'
          }`}
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          {!activeEntry ? (
            <div className="my-auto text-center space-y-3 py-10">
              <p className="font-display text-2xl text-slate-800">A quiet page awaits</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Capture daily reflections, three small joys, voice notes, or a memory photo — synced across devices.
              </p>
              <button
                type="button"
                onClick={handleNewEntry}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer"
                style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
              >
                <Plus className="w-4 h-4" />
                <span>Start writing</span>
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setMobileShowEditor(false)}
                className="md:hidden inline-flex items-center gap-1 text-xs font-medium text-slate-600 mb-3 self-start cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Back to entries
              </button>

              <input
                type="text"
                value={activeEntry.title}
                onChange={(e) => updateActiveEntry({ title: e.target.value })}
                className="font-display text-2xl sm:text-3xl font-medium text-slate-900 bg-transparent border-none focus:outline-none w-full"
              />

              <p className="text-[11px] text-slate-500 mt-1">
                Created {formatTimestamp(activeEntry.createdAt, state.settings.timeFormat)} · Last edited{' '}
                {formatTimestamp(activeEntry.updatedAt, state.settings.timeFormat)}
              </p>

              {/* Mood & Weather Stamp Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 my-4 pb-3 border-b border-slate-200/65">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-500 mr-1">Feeling</span>
                  {MOOD_STAMPS.map((m) => {
                    const active = activeEntry.mood === m.value;
                    return (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() => updateActiveEntry({ mood: active ? null : m.value })}
                        title={m.label}
                        className={`px-2.5 py-1 rounded-full text-xs border transition-all cursor-pointer ${
                          active
                            ? 'animate-spring-pop text-white border-transparent shadow-xs'
                            : 'bg-white/75 border-slate-200/70 text-slate-700 hover:bg-white'
                        }`}
                        style={active ? { backgroundColor: tokens.buttonPrimaryBg } : undefined}
                      >
                        {m.emoji} {m.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1">
                  {WEATHER_STAMPS.map((w) => {
                    const Icon = w.icon;
                    const active = activeEntry.weather === w.value;
                    return (
                      <button
                        key={w.value}
                        type="button"
                        onClick={() => updateActiveEntry({ weather: active ? null : w.value })}
                        title={w.label}
                        aria-label={`Weather: ${w.label}`}
                        className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                          active
                            ? 'animate-spring-pop text-white shadow-xs'
                            : 'text-slate-500 hover:bg-white/80'
                        }`}
                        style={active ? { backgroundColor: tokens.buttonPrimaryBg } : undefined}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Studio Action Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleDictation}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition-colors ${
                      dictating
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white/90 hover:bg-white text-slate-700 border-slate-200/80'
                    }`}
                  >
                    {dictating ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    <span>{dictating ? 'Stop' : 'Dictate'}</span>
                    {dictating && (
                      <span className="inline-flex items-end gap-0.5 h-3 ml-1">
                        <span className="w-0.5 h-3 bg-white rounded-full animate-eq" />
                        <span
                          className="w-0.5 h-3 bg-white rounded-full animate-eq"
                          style={{ animationDelay: '0.2s' }}
                        />
                        <span
                          className="w-0.5 h-3 bg-white rounded-full animate-eq"
                          style={{ animationDelay: '0.4s' }}
                        />
                      </span>
                    )}
                  </button>

                  {/* Prompt Category + Insert */}
                  <div className="inline-flex items-center rounded-xl bg-white/90 border border-slate-200/80 overflow-hidden">
                    <select
                      value={promptCat}
                      onChange={(e) => setPromptCat(e.target.value)}
                      aria-label="Prompt category"
                      className="text-xs px-2.5 py-1.5 bg-transparent text-slate-700 focus:outline-none border-r border-slate-200/80"
                    >
                      {Object.keys(PROMPT_CATEGORIES).map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={insertPrompt}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      <span>Prompt</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/90 hover:bg-white text-slate-700 border border-slate-200/80 cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Photo</span>
                  </button>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={exportEntryMarkdown}
                    title="Export entry as Markdown"
                    aria-label="Export entry"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-white/80 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={deleteActiveEntry}
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              {/* Optional Attached Memory Photo */}
              {activeEntry.photoDataUrl && (
                <div className="relative mb-4 self-start rounded-2xl overflow-hidden border-4 border-white shadow-md max-w-xs animate-spring-pop">
                  <img
                    src={activeEntry.photoDataUrl}
                    alt="Journal memory"
                    className="max-h-48 w-auto object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => updateActiveEntry({ photoDataUrl: undefined })}
                    aria-label="Remove memory photo"
                    className="absolute top-2 right-2 p-1 rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Gratitude Pills */}
              <div className="mb-3 rounded-2xl bg-white/55 border border-white/80 p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                  <span>Small joys &amp; gratitude</span>
                  <span>{(activeEntry.gratitude ?? []).length}</span>
                </div>
                {(activeEntry.gratitude ?? []).length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {(activeEntry.gratitude ?? []).map((item, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-xs text-slate-700 border border-slate-200/70 shadow-2xs animate-spring-pop"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => removeGratitudeItem(idx)}
                          aria-label="Remove gratitude item"
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <form onSubmit={addGratitudeItem} className="flex gap-2">
                  <input
                    type="text"
                    value={gratitudeDraft}
                    onChange={(e) => setGratitudeDraft(e.target.value)}
                    placeholder="Add something you're grateful for today..."
                    className="flex-1 bg-white/90 rounded-xl px-3 py-1.5 text-xs border border-slate-200/70 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-xl text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    Add
                  </button>
                </form>
              </div>

              <textarea
                value={activeEntry.body}
                onChange={(e) => updateActiveEntry({ body: e.target.value })}
                placeholder="Write freely... your thoughts save locally and sync to Google Drive when connected."
                className="flex-1 w-full min-h-[200px] resize-none bg-transparent text-sm sm:text-[15px] leading-relaxed text-slate-800 focus:outline-none"
              />

              <div className="pt-2 mt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  {wordCount} {wordCount === 1 ? 'word' : 'words'} ·{' '}
                  {Math.max(1, Math.ceil(wordCount / 200))} min read
                </span>
                <span>Auto-saving</span>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Daily Reminder Modal */}
      <Modal
        open={reminderModalOpen}
        onClose={() => setReminderModalOpen(false)}
        title="Daily journal reminder"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Choose a daily check-in time. While this planner is open, it will nudge you at that minute.
          </p>
          <div className="flex items-center justify-between bg-white rounded-xl p-3 border border-slate-200">
            <div className="flex items-center gap-2.5 text-sm font-medium text-slate-800">
              <Bell className="w-4 h-4 text-slate-500" />
              <span>Enable reminder</span>
            </div>
            <input
              type="checkbox"
              checked={state.settings.journalReminderEnabled}
              onChange={(e) =>
                toggleReminder(e.target.checked, state.settings.journalReminderTime)
              }
              className="w-4 h-4"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Reminder time</label>
            <input
              type="time"
              value={state.settings.journalReminderTime}
              onChange={(e) =>
                toggleReminder(state.settings.journalReminderEnabled, e.target.value)
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setReminderModalOpen(false)}
              className="px-5 py-2 rounded-xl text-sm font-medium cursor-pointer"
              style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
            >
              Done
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
