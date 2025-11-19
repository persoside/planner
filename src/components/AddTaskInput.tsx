import React, { useState } from 'react';
import { useTasks } from '../context/TaskContext';
import type { TaskStatus } from '../context/TaskContext';

interface Props {
  column: TaskStatus;
}

const AddTaskInput: React.FC<Props> = ({ column }) => {
  const [title, setTitle] = useState('');
  const {
    state: { activeProjectId },
    dispatch,
  } = useTasks();

  const [due, setDue] = useState<string>('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !activeProjectId) return;
    dispatch({
      type: 'add',
      payload: {
        title: title.trim(),
        status: column,
        dueDate: due ? new Date(due).toISOString() : undefined,
        projectId: activeProjectId,
      },
    });
    setTitle('');
    setDue('');
  };

  return (
    <form onSubmit={submit} className="mt-2 flex flex-col gap-1">
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Task title"
        className="rounded border px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
      />
      <input
        type="datetime-local"
        value={due}
        onChange={(e) => setDue(e.target.value)}
        className="rounded border px-2 py-1 text-xs text-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500"
      />
      <button
        type="submit"
        className="rounded bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700 self-end"
      >
        Add
      </button>
    </form>
  );
};

export default AddTaskInput;
