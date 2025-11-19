import React, { useMemo, useState, useEffect } from 'react';
import { useTasks } from '../context/TaskContext';
import type { Task } from '../context/TaskContext';
import TaskQuickEditor from '../components/TaskQuickEditor';

const DEFAULT_COLS = ['Name', 'Assignee', 'Due date', 'Priority', 'Status'];

const pillColors: Record<string, string> = {
  low: 'bg-green-100 text-green-800',
  medium: 'bg-yellow-100 text-yellow-800',
  high: 'bg-red-100 text-red-800',
  todo: 'bg-gray-100 text-gray-800',
  doing: 'bg-blue-100 text-blue-800',
  done: 'bg-purple-100 text-purple-800',
  'on track': 'bg-sky-100 text-sky-800',
  'at risk': 'bg-yellow-100 text-yellow-800',
  'off track': 'bg-red-100 text-red-800',
};

const List: React.FC = () => {
  const {
    state: { tasks, activeProjectId },
    dispatch,
  } = useTasks();

  const filteredTasks = activeProjectId ? tasks.filter((t) => t.projectId === activeProjectId) : tasks;

  const [columns, setColumns] = useState<string[]>(() => {
    const saved = localStorage.getItem('listColumns');
    return saved ? JSON.parse(saved) : DEFAULT_COLS;
  });

  useEffect(() => {
    localStorage.setItem('listColumns', JSON.stringify(columns));
  }, [columns]);

  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const toggleSort = (col: string) => {
    if (sortCol === col) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortCol(col);
      setSortDir('asc');
    }
  };

  const addColumn = () => {
    const name = prompt('New column name');
    if (name && name.trim()) {
      setColumns([...columns, name.trim()]);
    }
  };

  const removeColumn = (col: string) => {
    if (DEFAULT_COLS.includes(col)) return;
    setColumns((prev) => prev.filter((c) => c !== col));
    setDraft((prev) => {
      const { [col]: _removed, ...rest } = prev;
      return rest;
    });
  };

  /* state for inline row inputs */
  const [draft, setDraft] = useState<Record<string, string>>({});
  const customColumns = useMemo(() => columns.filter((c) => !DEFAULT_COLS.includes(c)), [columns]);

  const handleInput = (col: string, val: string) => {
    setDraft((d) => ({ ...d, [col]: val }));
  };

  const sortedTasks = useMemo(() => {
    const arr = [...filteredTasks];
    if (sortCol) {
      arr.sort((a, b) => {
        const getVal = (task: Task): string => {
          if (sortCol === 'Name') return task.title?.toLowerCase() ?? '';
          if (sortCol === 'Assignee') return task.assignee?.toLowerCase() ?? '';
          if (sortCol === 'Due date') return task.dueDate ?? '';
          if (sortCol === 'Priority') return task.priority ?? '';
          if (sortCol === 'Status') return task.status ?? '';
          return (task.custom?.[sortCol] as string | undefined) ?? '';
        };
        const aVal = getVal(a);
        const bVal = getVal(b);
        if (aVal === bVal) return 0;
        if (sortDir === 'asc') {
          return aVal > bVal ? 1 : -1;
        }
        return aVal < bVal ? 1 : -1;
      });
    }
    return arr;
  }, [filteredTasks, sortCol, sortDir]);

  const createTask = () => {
    const name = draft['Name']?.trim();
    if (!name) return alert('Name required');

    const payload: any = {
      title: name,
      assignee: draft['Assignee'] || undefined,
      priority: (draft['Priority'] as any) || 'medium',
      status: (draft['Status'] as any) || 'todo',
      dueDate: draft['Due date'] ? new Date(draft['Due date']).toISOString() : undefined,
      custom: {}
    };

    columns.forEach((c) => {
      if (!['Name', 'Assignee', 'Due date', 'Priority', 'Status'].includes(c)) {
        if (draft[c]) payload.custom[c] = draft[c];
      }
    });

    dispatch({ type: 'add', payload });
    setDraft({});
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      createTask();
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-300">
        <thead className="bg-gray-50">
          <tr>
            {columns.map((col) => {
              const isDefault = DEFAULT_COLS.includes(col);
              return (
                <th
                  key={col}
                  onClick={() => toggleSort(col)}
                  className="cursor-pointer select-none px-2 py-2 text-left text-sm font-semibold text-gray-600"
                >
                  <div className="flex items-center gap-2">
                    <span>{col}</span>
                    {!isDefault && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeColumn(col);
                        }}
                        className="text-xs text-gray-400 hover:text-red-500"
                        title="Remove column"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </th>
              );
            })}
            <th className="w-10 text-center">
              <button onClick={addColumn} className="text-xl font-bold text-gray-500">+</button>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white">
          {/* inline new row */}
          <tr onKeyDown={onKey}>
            {columns.map((col) => {
              switch (col) {
                case 'Priority':
                  return (
                    <td key={col} className="px-2 py-1">
                      <select
                        value={draft[col] || ''}
                        onChange={(e) => handleInput(col, e.target.value)}
                        className="w-full rounded border px-2 py-1 text-sm"
                      >
                        <option value="">--</option>
                        <option value="low">low</option>
                        <option value="medium">medium</option>
                        <option value="high">high</option>
                      </select>
                    </td>
                  );
                case 'Status':
                  return (
                    <td key={col} className="px-2 py-1">
                      <select
                        value={draft[col] || ''}
                        onChange={(e) => handleInput(col, e.target.value)}
                        className="w-full rounded border px-2 py-1 text-sm"
                      >
                        <option value="">--</option>
                        <option value="todo">todo</option>
                        <option value="doing">doing</option>
                        <option value="done">done</option>
                        <option value="on track">on track</option>
                        <option value="at risk">at risk</option>
                        <option value="off track">off track</option>
                      </select>
                    </td>
                  );
                case 'Due date':
                  return (
                    <td key={col} className="px-2 py-1">
                      <input
                        type="datetime-local"
                        value={draft[col] || ''}
                        onChange={(e) => handleInput(col, e.target.value)}
                        className="w-full rounded border px-2 py-1 text-sm"
                      />
                    </td>
                  );
                default:
                  return (
                    <td key={col} className="px-2 py-1">
                      <input
                        type="text"
                        value={draft[col] || ''}
                        onChange={(e) => handleInput(col, e.target.value)}
                        placeholder={col}
                        className="w-full rounded border px-2 py-1 text-sm"
                      />
                    </td>
                  );
              }
            })}
            <td className="w-10 text-center">
              <button onClick={createTask} className="text-green-600">✓</button>
            </td>
          </tr>
          {sortedTasks.map((t) => (
            <tr
              key={t.id}
              onDoubleClick={() => setEditingTask(t)}
              className={`odd:bg-white even:bg-gray-50 ${sortCol ? 'cursor-pointer' : ''}`}
            >
              {columns.map((col) => {
                switch (col) {
                  case 'Name':
                    return (
                      <td key={col} className="whitespace-nowrap px-2 py-2 text-sm text-gray-800">
                        {t.title}
                      </td>
                    );
                  case 'Priority':
                    return (
                      <td key={col} className="whitespace-nowrap px-2 py-2">
                        <span className={`inline-flex rounded-full px-2 text-xs font-medium ${pillColors[t.priority]}`}>{t.priority}</span>
                      </td>
                    );
                  case 'Status':
                    return (
                      <td key={col} className="whitespace-nowrap px-2 py-2">
                        <span className={`inline-flex rounded-full px-2 text-xs font-medium ${pillColors[t.status]}`}>{t.status}</span>
                      </td>
                    );
                  case 'Due date':
                    return (
                      <td key={col} className="whitespace-nowrap px-2 py-2 text-sm text-gray-600">
                        {t.dueDate ? new Date(t.dueDate).toLocaleString() : '-'}
                      </td>
                    );
                  case 'Assignee':
                    return (
                      <td key={col} className="whitespace-nowrap px-2 py-2 text-sm text-gray-800">
                        {t.assignee || '-'}
                      </td>
                    );
                  default:
                    return (
                      <td key={col} className="whitespace-nowrap px-2 py-2 text-sm text-gray-800">
                        {t.custom && t.custom[col] ? t.custom[col] : '-'}
                      </td>
                    );
                }
              })}
              <td className="w-10 text-center">
                <button 
                  onClick={() => dispatch({ type: 'delete', payload: { id: t.id } })}
                  className="text-red-500 hover:text-red-700 text-sm font-medium"
                  title="Delete task"
                >
                  ×
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {editingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <TaskQuickEditor
            task={editingTask}
            customFieldKeys={customColumns}
            onCancel={() => setEditingTask(null)}
            onSaved={() => setEditingTask(null)}
          />
        </div>
      )}
    </div>
  );
};

export default List;
