import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { PageHeading } from '../components/artwork/PageHeading';
import { Modal } from '../components/ui/Modal';
import { usePlanner } from '../context/PlannerContext';
import { TodoItem } from '../types/planner';
import { formatShortDate, toISODate } from '../utils/dateUtils';

export const TodoView: React.FC = () => {
  const { state, tokens, now, updateState, markDeleted } = usePlanner();
  const todayIso = toISODate(now);

  const [selectedListId, setSelectedListId] = useState<string>('everything');
  const [newTodoTitle, setNewTodoTitle] = useState('');
  const [newTodoDate, setNewTodoDate] = useState('');
  const [showFinished, setShowFinished] = useState(false);

  const [listModalOpen, setListModalOpen] = useState(false);
  const [newListName, setNewListName] = useState('');

  const openTodos = useMemo(() => state.todos.filter((t) => !t.completed), [state.todos]);

  const counts = useMemo(() => {
    const everything = openTodos.length;
    const dueToday = openTodos.filter((t) => t.dueDate === todayIso).length;
    const byList: Record<string, number> = {};
    for (const l of state.todoLists) {
      byList[l.id] = openTodos.filter((t) => t.listId === l.id).length;
    }
    return { everything, dueToday, byList };
  }, [openTodos, state.todoLists, todayIso]);

  const { activeTasks, finishedTasks, currentListTitle } = useMemo(() => {
    let pool = state.todos;
    let title = 'Everything';
    if (selectedListId === 'due_today') {
      pool = state.todos.filter((t) => t.dueDate === todayIso);
      title = 'Due today';
    } else if (selectedListId !== 'everything') {
      pool = state.todos.filter((t) => t.listId === selectedListId);
      title = state.todoLists.find((l) => l.id === selectedListId)?.name ?? 'List';
    }
    return {
      activeTasks: pool.filter((t) => !t.completed),
      finishedTasks: pool.filter((t) => t.completed),
      currentListTitle: title,
    };
  }, [state.todos, state.todoLists, selectedListId, todayIso]);

  const groupedActive = useMemo(() => {
    const todayItems: TodoItem[] = [];
    const upcomingItems: TodoItem[] = [];
    const somedayItems: TodoItem[] = [];

    for (const t of activeTasks) {
      if (t.dueDate === todayIso) {
        todayItems.push(t);
      } else if (t.dueDate) {
        upcomingItems.push(t);
      } else {
        somedayItems.push(t);
      }
    }
    upcomingItems.sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
    return { todayItems, upcomingItems, somedayItems };
  }, [activeTasks, todayIso]);

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodoTitle.trim()) return;
    const targetListId =
      selectedListId === 'everything' || selectedListId === 'due_today'
        ? state.todoLists[0]?.id ?? 'personal'
        : selectedListId;
    const due =
      newTodoDate || (selectedListId === 'due_today' ? todayIso : undefined);

    const created: TodoItem = {
      id: `td-${Date.now()}`,
      listId: targetListId,
      title: newTodoTitle.trim(),
      dueDate: due || undefined,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    updateState((prev) => ({
      ...prev,
      todos: [created, ...prev.todos],
    }));
    setNewTodoTitle('');
    setNewTodoDate('');
  };

  const toggleTodo = (id: string) => {
    const stamp = new Date().toISOString();
    updateState((prev) => ({
      ...prev,
      todos: prev.todos.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? todayIso : undefined,
              updatedAt: stamp,
            }
          : t
      ),
    }));
  };

  const deleteTodo = (id: string) => {
    updateState((prev) => ({
      ...prev,
      todos: prev.todos.filter((t) => t.id !== id),
    }));
    markDeleted(id);
  };

  const handleAddList = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    const id = `list-${Date.now()}`;
    updateState((prev) => ({
      ...prev,
      todoLists: [...prev.todoLists, { id, name: newListName.trim(), updatedAt: new Date().toISOString() }],
    }));
    setSelectedListId(id);
    setNewListName('');
    setListModalOpen(false);
  };

  const deleteCustomList = (id: string) => {
    if (state.todoLists.length <= 1) return;
    updateState((prev) => ({
      ...prev,
      todoLists: prev.todoLists.filter((l) => l.id !== id),
      todos: prev.todos.map((t) =>
        t.listId === id ? { ...t, listId: prev.todoLists.find((l) => l.id !== id)?.id ?? 'personal' } : t
      ),
    }));
    markDeleted(id);
    if (selectedListId === id) setSelectedListId('everything');
  };

  const formatDueBadge = (due?: string) => {
    if (!due) return '';
    if (due === todayIso) return 'Today';
    return formatShortDate(due);
  };

  const renderGroup = (label: string, items: TodoItem[]) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-1.5">
        <h3 className="text-xs font-medium text-slate-500 pt-2">{label}</h3>
        <div className="divide-y divide-slate-200/60">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 py-2.5 group">
              <button
                type="button"
                onClick={() => toggleTodo(item.id)}
                className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
              >
                <span className="w-5 h-5 rounded-md border border-slate-400/80 bg-white/80 flex items-center justify-center shrink-0 hover:border-slate-700 transition-colors" />
                <span className="text-sm text-slate-800 truncate">{item.title}</span>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                {item.dueDate && (
                  <span
                    className={`text-xs ${
                      item.dueDate < todayIso
                        ? 'text-rose-600 font-medium'
                        : item.dueDate === todayIso
                        ? 'text-slate-600'
                        : 'text-slate-400'
                    }`}
                  >
                    {formatDueBadge(item.dueDate)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => deleteTodo(item.id)}
                  aria-label="Delete task"
                  className="p-1 rounded-lg text-slate-400 hover:text-rose-600 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const listTiles = [
    { id: 'everything', name: 'Everything', count: counts.everything, custom: false },
    { id: 'due_today', name: 'Due today', count: counts.dueToday, custom: false },
    ...state.todoLists.map((l) => ({
      id: l.id,
      name: l.name,
      count: counts.byList[l.id] ?? 0,
      custom: state.todoLists.length > 1,
    })),
  ];

  return (
    <div>
      <PageHeading title="To-do" tokens={tokens} />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left List Switcher (horizontal scrollable chips on small screens, stacked cards on md+) */}
        <div className="md:col-span-4 space-y-2.5">
          <div className="flex md:flex-col gap-2 overflow-x-auto pb-1 md:pb-0">
            {listTiles.map((tile) => {
              const isSelected = selectedListId === tile.id;
              return (
                <div key={tile.id} className="relative group shrink-0 md:shrink">
                  <button
                    type="button"
                    onClick={() => setSelectedListId(tile.id)}
                    className={`w-full min-w-[138px] md:min-w-0 text-left px-4 py-3 rounded-2xl transition-all cursor-pointer border ${
                      isSelected
                        ? 'glass-dark-card text-white border-white/20 shadow-md'
                        : 'bg-white/60 hover:bg-white/85 text-slate-800 border-white/75'
                    }`}
                    style={isSelected ? { background: tokens.darkCardGradient } : undefined}
                  >
                    <div className="text-sm font-medium pr-5 truncate">{tile.name}</div>
                    <div className={`text-xs mt-0.5 ${isSelected ? 'text-white/75' : 'text-slate-500'}`}>
                      {tile.count} to do
                    </div>
                  </button>
                  {tile.custom && (
                    <button
                      type="button"
                      onClick={() => deleteCustomList(tile.id)}
                      aria-label={`Delete ${tile.name} list`}
                      className={`absolute top-2.5 right-2.5 p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer ${
                        isSelected ? 'text-white/70 hover:text-white' : 'text-slate-400 hover:text-rose-600'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setListModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-white/80 hover:bg-white text-slate-800 border border-white/80 shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add list</span>
          </button>
        </div>

        {/* Right Active List Pane */}
        <section
          className="md:col-span-8 glass-card rounded-[22px] p-5 sm:p-6 border"
          style={{ backgroundColor: tokens.lightCardBg, borderColor: tokens.lightCardBorder }}
        >
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-slate-900 mb-4">
            {currentListTitle}
          </h2>

          {/* Add input row */}
          <form onSubmit={handleAddTodo} className="flex flex-col sm:flex-row gap-2 mb-5">
            <input
              type="text"
              value={newTodoTitle}
              onChange={(e) => setNewTodoTitle(e.target.value)}
              placeholder="Add a to-do"
              className="flex-1 rounded-xl border border-slate-300/70 bg-white/85 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
            />
            <div className="flex gap-2">
              <input
                type="date"
                value={newTodoDate}
                onChange={(e) => setNewTodoDate(e.target.value)}
                aria-label="Due date"
                className="flex-1 sm:w-40 rounded-xl border border-slate-300/70 bg-white/85 px-3 py-2 text-xs sm:text-sm text-slate-700"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-sm font-medium bg-white/95 hover:bg-white text-slate-800 border border-slate-200/80 shadow-xs cursor-pointer shrink-0"
              >
                Add
              </button>
            </div>
          </form>

          {activeTasks.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center bg-white/40 rounded-xl">
              All clear in {currentListTitle}.
            </p>
          ) : (
            <div className="space-y-3">
              {renderGroup('Today', groupedActive.todayItems)}
              {renderGroup('Scheduled', groupedActive.upcomingItems)}
              {renderGroup('Anytime', groupedActive.somedayItems)}
            </div>
          )}

          {/* Collapsible Finished Section */}
          {finishedTasks.length > 0 && (
            <div className="mt-5 pt-3 border-t border-slate-200/60">
              <button
                type="button"
                onClick={() => setShowFinished((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                {showFinished ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                <span>
                  {showFinished ? 'Hide' : 'Show'} {finishedTasks.length} finished
                </span>
              </button>

              {showFinished && (
                <div className="mt-2 divide-y divide-slate-200/50">
                  {finishedTasks.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 py-2">
                      <button
                        type="button"
                        onClick={() => toggleTodo(item.id)}
                        className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <span
                          className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 text-white"
                          style={{ backgroundColor: tokens.buttonPrimaryBg }}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-sm text-slate-400 line-through truncate">
                          {item.title}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTodo(item.id)}
                        aria-label="Delete finished task"
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <Modal open={listModalOpen} onClose={() => setListModalOpen(false)} title="Create new list">
        <form onSubmit={handleAddList} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">List name</label>
            <input
              type="text"
              required
              autoFocus
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="e.g., Work, Errands, Packing"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-medium cursor-pointer"
              style={{ backgroundColor: tokens.buttonPrimaryBg, color: tokens.buttonPrimaryText }}
            >
              Create list
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
