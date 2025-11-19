import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { nanoid } from 'nanoid';
import { useTasks } from '../context/TaskContext';
import type { Task } from '../context/TaskContext';
import TaskQuickEditor from '../components/TaskQuickEditor';

type ListId = string;

interface CardList {
  id: ListId;
  title: string;
  description: string;
  background: string;
  textColor: string;
}

const DEFAULT_LISTS: CardList[] = [
  {
    id: 'today',
    title: 'Today',
    description: 'Knock out the most urgent wins.',
    background: 'bg-[#fde68a]',
    textColor: '#5c4b17',
  },
  {
    id: 'week',
    title: 'This Week',
    description: 'Keep momentum going through the week.',
    background: 'bg-[#99f6e4]',
    textColor: '#0f5132',
  },
  {
    id: 'later',
    title: 'Later',
    description: 'Park ideas for when there’s time.',
    background: 'bg-[#f5f5f4]',
    textColor: '#3f3f46',
  },
];

const pastelPalette = ['bg-[#fde68a]', 'bg-[#fbcfe8]', 'bg-[#bfdbfe]', 'bg-[#d8b4fe]', 'bg-[#a7f3d0]', 'bg-[#fecaca]'];

const loadLists = (): CardList[] => {
  try {
    const raw = localStorage.getItem('cardLists');
    if (raw) return JSON.parse(raw);
  } catch {}
  return DEFAULT_LISTS;
};

const Cards: React.FC = () => {
  const {
    state: { tasks, activeProjectId },
    dispatch,
  } = useTasks();
  const filteredTasks = activeProjectId ? tasks.filter((t) => t.projectId === activeProjectId) : tasks;
  const [lists, setLists] = useState<CardList[]>(() => loadLists());
  const [drafts, setDrafts] = useState<Record<ListId, string>>({});
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [newListTitle, setNewListTitle] = useState('');
  const [newListDescription, setNewListDescription] = useState('');

  useEffect(() => {
    if (!lists.length) {
      setLists(DEFAULT_LISTS);
      return;
    }
    localStorage.setItem('cardLists', JSON.stringify(lists));
  }, [lists]);

  useEffect(() => {
    setDrafts((prev) => {
      const next = { ...prev };
      lists.forEach((list) => {
        if (!(list.id in next)) next[list.id] = '';
      });
      return next;
    });
  }, [lists]);

  const fallbackListId = lists[0]?.id ?? 'unassigned';

  const tasksByList = useMemo(() => {
    const grouped: Record<ListId, typeof tasks> = {};
    lists.forEach((list) => {
      grouped[list.id] = [];
    });
    filteredTasks.forEach((task) => {
      const listId = (task.custom?.listCategory as ListId) ?? fallbackListId;
      if (!grouped[listId]) grouped[listId] = [];
      grouped[listId].push(task);
    });
    return grouped;
  }, [filteredTasks, lists, fallbackListId]);

  const handleAdd = (listId: ListId) => {
    const title = drafts[listId].trim();
    if (!title) return;
    dispatch({
      type: 'add',
      payload: {
        title,
        status: 'todo',
        priority: 'medium',
        custom: { listCategory: listId },
      },
    });
    setDrafts((prev) => ({ ...prev, [listId]: '' }));
  };

  const handleDelete = (id: string) => {
    dispatch({ type: 'delete', payload: { id } });
  };

  const handleMove = (taskId: string, listId: ListId, currentCustom?: Record<string, string>) => {
    dispatch({
      type: 'update',
      payload: { id: taskId, updates: { custom: { ...(currentCustom ?? {}), listCategory: listId } } },
    });
  };

  const customFieldKeys = useMemo(() => {
    const set = new Set<string>();
    filteredTasks.forEach((task) => {
      Object.keys(task.custom ?? {}).forEach((key) => {
        if (key !== 'listCategory') set.add(key);
      });
    });
    return Array.from(set);
  }, [filteredTasks]);

  const handleAddList = () => {
    const trimmed = newListTitle.trim();
    if (!trimmed) return;
    const paletteIndex = lists.length % pastelPalette.length;
    const newList: CardList = {
      id: nanoid(),
      title: trimmed,
      description: newListDescription.trim() || 'Capture related work here.',
      background: pastelPalette[paletteIndex],
      textColor: '#1f2937',
    };
    setLists((prev) => [...prev, newList]);
    setNewListTitle('');
    setNewListDescription('');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">Quick capture</p>
        <h1 className="text-3xl font-bold text-gray-900">Card lists</h1>
        <p className="mt-2 text-gray-600">
          Draft lightweight plans before promoting them into detailed tasks. Cards are synced with your global task
          list, so edits here are reflected everywhere.
        </p>
      </div>

      <section className="rounded-3xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-pink-500 p-6 shadow-xl">
        <div className="flex gap-4 overflow-x-auto pb-2">
          {lists.map((list) => (
            <article
              key={list.id}
              className={`w-72 flex-shrink-0 rounded-2xl px-4 py-4 shadow-lg shadow-black/10 ${list.background}`}
              style={{ color: list.textColor }}
            >
              <header className="mb-4 flex items-center justify-between text-sm font-semibold">
                <span>{list.title}</span>
                <div className="flex items-center gap-2 text-xs opacity-70">
                  <ArrowUpRight size={16} />
                  <MoreHorizontal size={16} />
                </div>
              </header>
              <p className="mb-4 text-xs font-medium opacity-80">{list.description}</p>

              <div className="space-y-3">
                {tasksByList[list.id].map((task) => (
                  <div
                    key={task.id}
                    className="rounded-xl bg-white/80 p-3 shadow-inner text-gray-800"
                    onDoubleClick={() => setEditingTask(task)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{task.title}</p>
                        <p className="text-xs text-gray-500">Pomodoros logged: {task.pomodoroCount}</p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingTask(task)}
                          className="rounded-full p-1 text-gray-500 hover:bg-gray-100"
                          title="Edit card"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(task.id)}
                          className="rounded-full p-1 text-gray-500 hover:bg-gray-100"
                          title="Delete card"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 text-xs">
                      <label className="text-gray-500">List</label>
                      <select
                        value={(task.custom?.listCategory as ListId) ?? fallbackListId}
                        onChange={(e) => handleMove(task.id, e.target.value as ListId, task.custom)}
                        className="mt-1 w-full rounded-md border border-gray-200 bg-white px-2 py-1 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-400"
                      >
                        {lists.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}

                {!tasksByList[list.id].length && (
                  <p className="rounded-xl bg-white/40 p-3 text-xs font-medium text-current/70">
                    No cards yet—add your first one below.
                  </p>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAdd(list.id);
                  }}
                  className="rounded-xl bg-white/30 p-3"
                >
                  <label className="text-xs font-semibold uppercase tracking-wide text-current/70">Add card</label>
                  <input
                    value={drafts[list.id] ?? ''}
                    onChange={(e) => setDrafts((prev) => ({ ...prev, [list.id]: e.target.value }))}
                    placeholder="Card title"
                    className="mt-2 w-full rounded-lg bg-white/80 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                  <button
                    type="submit"
                    className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white/90 px-3 py-2 text-sm font-semibold text-gray-800 shadow hover:bg-white"
                  >
                    <Plus size={16} /> Add
                  </button>
                </form>
              </div>
            </article>
          ))}
          <article className="w-72 flex-shrink-0 rounded-2xl border border-dashed border-white/70 bg-white/10 p-4 text-white">
            <p className="text-sm font-semibold">Add new list</p>
            <input
              value={newListTitle}
              onChange={(e) => setNewListTitle(e.target.value)}
              placeholder="List title"
              className="mt-3 w-full rounded-lg bg-white/20 px-3 py-2 text-sm text-white placeholder:text-white/70 focus:outline-none focus:ring-2 focus:ring-white"
            />
            <textarea
              value={newListDescription}
              onChange={(e) => setNewListDescription(e.target.value)}
              placeholder="Description (optional)"
              className="mt-3 w-full rounded-lg bg-white/20 px-3 py-2 text-sm text-white placeholder:text-white/70 focus:outline-none focus:ring-2 focus:ring-white"
              rows={3}
            />
            <button
              type="button"
              onClick={handleAddList}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white/90 px-3 py-2 text-sm font-semibold text-purple-600"
            >
              <Plus size={16} /> Create list
            </button>
          </article>
        </div>
      </section>
      {editingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <TaskQuickEditor
            task={editingTask}
            customFieldKeys={customFieldKeys}
            onCancel={() => setEditingTask(null)}
            onSaved={() => setEditingTask(null)}
          />
        </div>
      )}
    </div>
  );
};

export default Cards;
