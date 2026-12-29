import React, { useMemo, useRef, useState } from 'react';
import { Bell, ChevronLeft, Mic, MicOff, Plus, Sparkles, Trash2 } from 'lucide-react';
import { PageHeading } from '../components/artwork/PageHeading';
import { Modal } from '../components/ui/Modal';
import { usePlanner } from '../context/PlannerContext';
import { JournalEntry } from '../types/planner';
import { formatFullDate, formatTimestamp, toISODate } from '../utils/dateUtils';

const REFLECTION_PROMPTS = [
  'What small moment brought you quiet joy today?',
  'What are three things you want to protect your energy for this week?',
  'If today had a single sentence summary, what would it be?',
  'What feels lighter now than it did a month ago?',
  'Who are you grateful for right now, and why?',
];

export const JournalView: React.FC = () => {
  const { state, tokens, now, updateState } = usePlanner();

  const sortedEntries = useMemo(
    () => [...state.journalEntries].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.journalEntries]
  );

  const [selectedId, setSelectedId] = useState<string | null>(() => sortedEntries[0]?.id ?? null);
  const [mobileShowEditor, setMobileShowEditor] = useState(false);

  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [dictating, setDictating] = useState(false);
  const [speechNote, setSpeechNote] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const activeEntry = useMemo(
    () => sortedEntries.find((e) => e.id === selectedId) ?? sortedEntries[0] ?? null,
    [sortedEntries, selectedId]
  );

  const handleNewEntry = () => {
    const timestamp = new Date().toISOString();
    const created: JournalEntry = {
      id: `jr-${Date.now()}`,
      date: toISODate(now),
      title: formatFullDate(now),
      body: '',
      mood: null,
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
    const remaining = sortedEntries.filter((e) => e.id !== activeEntry.id);
    updateState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.filter((e) => e.id !== activeEntry.id),
    }));
    setSelectedId(remaining[0]?.id ?? null);
    setMobileShowEditor(false);
  };

  const toggleDictation = () => {
    if (dictating && recognitionRef.current) {
      recognitionRef.current.stop();
      setDictating(false);
      return;
    }

    const SpeechCtor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setSpeechNote('Voice dictation is supported in Chrome, Edge, and Safari.');
      window.setTimeout(() => setSpeechNote(null), 3500);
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
    rec.onerror = () => {
      setDictating(false);
    };
    rec.onend = () => {
      setDictating(false);
    };

    recognitionRef.current = rec;
    rec.start();
    setDictating(true);
  };

  const insertPrompt = () => {
    if (!activeEntry) return;
    const prompt = REFLECTION_PROMPTS[Math.floor(Math.random() * REFLECTION_PROMPTS.length)];
    const spacer = activeEntry.body.trim() ? '\n\n' : '';
    updateActiveEntry({ body: `${activeEntry.body}${spacer}${prompt}\n` });
  };

  const toggleReminder = async (enabled: boolean, time: string) => {
    if (enabled && 'Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // fallback to in-app banner only
      }
    }
    updateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        journalReminderEnabled: enabled,
        journalReminderTime: time,
      },
    }));
  };

  return (
    <div className="space-y-4">
      <PageHeading
        title="Journal"
        tokens={tokens}
        rightSlot={
          <button
            type="button"
            onClick={handleNewEntry}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium shadow-sm cursor-pointer"
            style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
          >
            <Plus className="w-4 h-4" />
            <span>New entry</span>
          </button>
        }
      />

      {/* Daily Reminder Banner */}
      <div
        className="glass-card rounded-[20px] px-5 py-3.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
      >
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Daily reminder</h2>
          <p className="text-xs text-slate-600">
            {state.settings.journalReminderEnabled
              ? `Active daily nudge at ${state.settings.journalReminderTime}.`
              : 'Pick a time and get a nudge to write each day.'}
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

      {/* Split Entries + Editor */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {/* Entry List */}
        <div
          className={`md:col-span-4 space-y-2.5 ${
            mobileShowEditor ? 'hidden md:block' : 'block'
          }`}
        >
          {sortedEntries.length === 0 ? (
            <div
              className="glass-card rounded-2xl p-6 text-center text-sm text-slate-500 border"
              style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
            >
              No journal entries yet. Tap <strong>New entry</strong> to begin.
            </div>
          ) : (
            sortedEntries.map((entry) => {
              const isSelected = activeEntry?.id === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(entry.id);
                    setMobileShowEditor(true);
                  }}
                  className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'glass-dark-card text-white border-white/20 shadow-md'
                      : 'bg-white/65 hover:bg-white/90 text-slate-800 border-white/75'
                  }`}
                  style={isSelected ? { background: tokens.darkCardGradient } : undefined}
                >
                  <div className={`text-xs font-semibold ${isSelected ? 'text-white' : 'text-slate-800'}`}>
                    {formatTimestamp(entry.createdAt, state.settings.timeFormat)}
                  </div>
                  <p className={`text-xs mt-1 line-clamp-2 ${isSelected ? 'text-white/75' : 'text-slate-500'}`}>
                    {entry.body.trim() || 'Empty entry...'}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Editor */}
        <section
          className={`md:col-span-8 glass-card rounded-[22px] p-5 sm:p-6 border min-h-[380px] flex flex-col ${
            !mobileShowEditor && sortedEntries.length > 0 ? 'hidden md:flex' : 'flex'
          }`}
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          {!activeEntry ? (
            <div className="my-auto text-center text-sm text-slate-500">
              Select an entry or create a new one.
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
                Created {formatTimestamp(activeEntry.createdAt, state.settings.timeFormat)}. Last edited{' '}
                {formatTimestamp(activeEntry.updatedAt, state.settings.timeFormat)}.
              </p>

              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 my-4">
                <div className="flex items-center gap-2">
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
                    <span>{dictating ? 'Stop dictating' : 'Dictate'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={insertPrompt}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/90 hover:bg-white text-slate-700 border border-slate-200/80 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Prompt</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={deleteActiveEntry}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete entry</span>
                </button>
              </div>

              {speechNote && (
                <div className="mb-3 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  {speechNote}
                </div>
              )}

              <textarea
                value={activeEntry.body}
                onChange={(e) => updateActiveEntry({ body: e.target.value })}
                placeholder="Write freely... your thoughts save automatically on this device."
                className="flex-1 w-full min-h-[240px] resize-none bg-transparent text-sm sm:text-[15px] leading-relaxed text-slate-800 focus:outline-none"
              />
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
            Choose a daily check-in time. While this planner is open (or installed), it will nudge you at that minute.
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
