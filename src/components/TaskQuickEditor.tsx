import React, { useEffect, useMemo, useState } from 'react';
import { useTasks } from '../context/TaskContext';
import type { Task, TaskPriority, TaskStatus } from '../context/TaskContext';

const STATUS_OPTIONS: TaskStatus[] = ['todo', 'doing', 'done', 'on track', 'at risk', 'off track'];
const PRIORITY_OPTIONS: TaskPriority[] = ['low', 'medium', 'high'];

interface TaskQuickEditorProps {
  task: Task;
  customFieldKeys?: string[];
  onCancel: () => void;
  onSaved?: () => void;
  className?: string;
}

interface FormState {
  title: string;
  assignee: string;
  dueDate: string;
  priority: TaskPriority;
  status: TaskStatus;
  custom: Record<string, string>;
}

const toInputDateTime = (iso?: string) => {
  if (!iso) return '';
  const date = new Date(iso);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const fromInputDateTime = (value: string) => {
  if (!value) return undefined;
  const asDate = new Date(value);
  return asDate.toISOString();
};

const buildFormState = (task: Task, customFieldKeys: string[]): FormState => {
  const custom: Record<string, string> = {};
  customFieldKeys.forEach((key) => {
    custom[key] = task.custom?.[key] ?? '';
  });

  return {
    title: task.title,
    assignee: task.assignee ?? '',
    dueDate: toInputDateTime(task.dueDate),
    priority: task.priority,
    status: task.status,
    custom,
  };
};

const TaskQuickEditor: React.FC<TaskQuickEditorProps> = ({
  task,
  customFieldKeys = [],
  onCancel,
  onSaved,
  className,
}) => {
  const { dispatch } = useTasks();
  const [form, setForm] = useState<FormState>(() => buildFormState(task, customFieldKeys));
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setForm(buildFormState(task, customFieldKeys));
  }, [task, customFieldKeys]);

  const customKeys = useMemo(
    () => customFieldKeys.filter((key, idx) => customFieldKeys.indexOf(key) === idx),
    [customFieldKeys]
  );

  const handleChange = (key: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleCustomChange = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, custom: { ...prev.custom, [key]: value } }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) return;

    setIsSubmitting(true);

    const updates: Partial<Omit<Task, 'id'>> = {
      title: trimmedTitle,
      assignee: form.assignee.trim() || undefined,
      priority: form.priority,
      status: form.status,
      dueDate: fromInputDateTime(form.dueDate),
    };

    if (customKeys.length) {
      const nextCustom = { ...(task.custom ?? {}) } as Record<string, string>;
      customKeys.forEach((key) => {
        const val = form.custom[key]?.trim();
        if (val) {
          nextCustom[key] = val;
        } else {
          delete nextCustom[key];
        }
      });
      updates.custom = Object.keys(nextCustom).length ? nextCustom : {};
    }

    dispatch({ type: 'update', payload: { id: task.id, updates } });

    if (onSaved) onSaved();
    setIsSubmitting(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-xl ${className ?? ''}`}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <label className="text-sm font-medium text-gray-600">
          Name
          <input
            value={form.title}
            onChange={(e) => handleChange('title', e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </label>
        <label className="text-sm font-medium text-gray-600">
          Assignee
          <input
            value={form.assignee}
            onChange={(e) => handleChange('assignee', e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            placeholder="Unassigned"
          />
        </label>
        <label className="text-sm font-medium text-gray-600">
          Status
          <select
            value={form.status}
            onChange={(e) => handleChange('status', e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm capitalize focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status} className="capitalize">
                {status}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-gray-600">
          Priority
          <select
            value={form.priority}
            onChange={(e) => handleChange('priority', e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm capitalize focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            {PRIORITY_OPTIONS.map((priority) => (
              <option key={priority} value={priority} className="capitalize">
                {priority}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-gray-600">
          Due date
          <input
            type="datetime-local"
            value={form.dueDate}
            onChange={(e) => handleChange('dueDate', e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </label>
      </div>

      {customKeys.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          {customKeys.map((key) => (
            <label key={key} className="text-sm font-medium text-gray-600">
              {key}
              <input
                value={form.custom[key] ?? ''}
                onChange={(e) => handleCustomChange(key, e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </label>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
        >
          Save changes
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center justify-center rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
};

export default TaskQuickEditor;
