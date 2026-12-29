import React, { useMemo, useState } from 'react';
import { ChevronLeft, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { PageHeading } from '../components/artwork/PageHeading';
import { usePlanner } from '../context/PlannerContext';
import { NoteItem } from '../types/planner';
import { toISODate } from '../utils/dateUtils';

export const NotesView: React.FC = () => {
  const { state, tokens, now, updateState, markDeleted } = usePlanner();
  const todayIso = toISODate(now);

  const [query, setQuery] = useState('');
  const [folderFilter, setFolderFilter] = useState('All');
  const [selectedId, setSelectedId] = useState<string | null>(() => state.notes[0]?.id ?? null);
  const [mobileShowEditor, setMobileShowEditor] = useState(false);

  const folders = useMemo(() => {
    const set = new Set(state.notes.map((n) => n.folder || 'Personal'));
    return ['All', ...Array.from(set)];
  }, [state.notes]);

  const filteredNotes = useMemo(() => {
    return [...state.notes]
      .filter((n) => (folderFilter === 'All' ? true : n.folder === folderFilter))
      .filter(
        (n) =>
          !query.trim() ||
          n.title.toLowerCase().includes(query.toLowerCase()) ||
          n.body.toLowerCase().includes(query.toLowerCase())
      )
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [state.notes, folderFilter, query]);

  const activeNote = useMemo(
    () => filteredNotes.find((n) => n.id === selectedId) ?? filteredNotes[0] ?? null,
    [filteredNotes, selectedId]
  );

  const createNote = () => {
    const item: NoteItem = {
      id: `nt-${Date.now()}`,
      title: 'Untitled note',
      folder: folderFilter === 'All' ? 'Personal' : folderFilter,
      body: '',
      pinned: false,
      tags: [],
      createdAt: todayIso,
      updatedAt: new Date().toISOString(),
    };
    updateState((prev) => ({
      ...prev,
      notes: [item, ...prev.notes],
    }));
    setSelectedId(item.id);
    setMobileShowEditor(true);
  };

  const updateNote = (patch: Partial<NoteItem>) => {
    if (!activeNote) return;
    updateState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === activeNote.id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n
      ),
    }));
  };

  const deleteNote = (id: string) => {
    updateState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
    markDeleted(id);
    setMobileShowEditor(false);
  };

  return (
    <div className="space-y-4">
      <PageHeading
        title="Notes"
        tokens={tokens}
        rightSlot={
          <button
            type="button"
            onClick={createNote}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium shadow-sm cursor-pointer"
            style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
          >
            <Plus className="w-4 h-4" />
            <span>New note</span>
          </button>
        }
      />

      {/* Search + Folder chips */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {folders.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFolderFilter(f)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer border ${
                folderFilter === f
                  ? 'text-white border-transparent'
                  : 'bg-white/75 text-slate-700 border-white hover:bg-white'
              }`}
              style={folderFilter === f ? { backgroundColor: tokens.buttonPrimaryBg } : undefined}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes..."
            className="w-full rounded-xl bg-white/85 border border-white pl-9 pr-3 py-2 text-xs sm:text-sm focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {/* Notes list */}
        <div className={`md:col-span-4 space-y-2.5 ${mobileShowEditor ? 'hidden md:block' : 'block'}`}>
          {filteredNotes.length === 0 ? (
            <div
              className="glass-card rounded-2xl p-6 text-center text-sm text-slate-500 border"
              style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
            >
              No matching notes.
            </div>
          ) : (
            filteredNotes.map((n) => {
              const isSelected = activeNote?.id === n.id;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(n.id);
                    setMobileShowEditor(true);
                  }}
                  className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'glass-dark-card text-white border-white/20 shadow-md'
                      : 'bg-white/65 hover:bg-white/90 text-slate-800 border-white/80'
                  }`}
                  style={isSelected ? { background: tokens.darkCardGradient } : undefined}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium truncate">{n.title || 'Untitled note'}</span>
                    {n.pinned && <Pin className="w-3.5 h-3.5 shrink-0 opacity-75" />}
                  </div>
                  <div className={`text-[11px] mt-0.5 ${isSelected ? 'text-white/65' : 'text-slate-400'}`}>
                    {n.folder}
                  </div>
                  <p className={`text-xs mt-1.5 line-clamp-2 ${isSelected ? 'text-white/75' : 'text-slate-500'}`}>
                    {n.body.trim() || 'Empty note...'}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Note editor */}
        <section
          className={`md:col-span-8 glass-card rounded-[22px] p-5 sm:p-6 border min-h-[380px] flex flex-col ${
            !mobileShowEditor && filteredNotes.length > 0 ? 'hidden md:flex' : 'flex'
          }`}
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          {!activeNote ? (
            <div className="my-auto text-center text-sm text-slate-500">
              Select a note or create a new one.
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setMobileShowEditor(false)}
                className="md:hidden inline-flex items-center gap-1 text-xs font-medium text-slate-600 mb-3 self-start cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Back to notes
              </button>

              <div className="flex items-center justify-between gap-3 mb-3">
                <input
                  type="text"
                  value={activeNote.folder}
                  onChange={(e) => updateNote({ folder: e.target.value })}
                  aria-label="Note folder"
                  className="px-2.5 py-1 rounded-lg bg-white/80 border border-slate-200 text-xs font-medium text-slate-700 w-32"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateNote({ pinned: !activeNote.pinned })}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer border ${
                      activeNote.pinned
                        ? 'bg-amber-100 border-amber-300 text-amber-900'
                        : 'bg-white/80 border-slate-200 text-slate-600'
                    }`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                    <span>{activeNote.pinned ? 'Pinned' : 'Pin'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNote(activeNote.id)}
                    aria-label="Delete note"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={activeNote.title}
                onChange={(e) => updateNote({ title: e.target.value })}
                placeholder="Note title"
                className="font-display text-2xl sm:text-3xl font-medium text-slate-900 bg-transparent focus:outline-none mb-3"
              />

              <textarea
                value={activeNote.body}
                onChange={(e) => updateNote({ body: e.target.value })}
                placeholder="Write notes, lists, or ideas..."
                className="flex-1 w-full min-h-[250px] resize-none bg-transparent text-sm sm:text-[15px] leading-relaxed text-slate-800 focus:outline-none"
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
};
