import React, { useEffect, useMemo, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import type { Task } from '../context/TaskContext';
import TaskQuickEditor from '../components/TaskQuickEditor';

type Mode = 'pomodoro' | 'short' | 'long';

const MODE_CONFIG: Record<Mode, { label: string; minutes: number; description: string }> = {
  pomodoro: {
    label: 'Pomodoro',
    minutes: 25,
    description: 'Focus deeply for 25 minutes.',
  },
  short: {
    label: 'Short Break',
    minutes: 5,
    description: 'Take a quick recharge.',
  },
  long: {
    label: 'Long Break',
    minutes: 15,
    description: 'Step away and reset fully.',
  },
};

const Pomodoro: React.FC = () => {
  const {
    state: { tasks, activeProjectId },
    dispatch,
  } = useTasks();
  const filteredTasks = activeProjectId ? tasks.filter((t) => t.projectId === activeProjectId) : tasks;
  const [mode, setMode] = useState<Mode>('pomodoro');
  const [secondsLeft, setSecondsLeft] = useState(MODE_CONFIG[mode].minutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // reset seconds when mode changes
  useEffect(() => {
    setSecondsLeft(MODE_CONFIG[mode].minutes * 60);
    setIsRunning(false);
  }, [mode]);

  useEffect(() => {
    if (!filteredTasks.length) {
      setSelectedTaskId('');
      return;
    }
    setSelectedTaskId((prev) => (prev && filteredTasks.some((task) => task.id === prev) ? prev : filteredTasks[0].id));
  }, [filteredTasks]);

  useEffect(() => {
    if (!isRunning) return;

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setIsRunning(false);
          if (selectedTaskId) {
            dispatch({ type: 'incrementPomodoro', payload: { id: selectedTaskId } });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isRunning, dispatch, selectedTaskId]);

  const formattedTime = useMemo(() => {
    const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const seconds = String(secondsLeft % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
  }, [secondsLeft]);

  const handleToggle = () => {
    if (secondsLeft === 0) {
      setSecondsLeft(MODE_CONFIG[mode].minutes * 60);
    }
    setIsRunning((prev) => !prev);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(MODE_CONFIG[mode].minutes * 60);
  };

  const focusTask = filteredTasks.find((t) => t.id === selectedTaskId) ?? filteredTasks[0];

  const customFieldKeys = useMemo(() => {
    const set = new Set<string>();
    filteredTasks.forEach((task) => {
      Object.keys(task.custom ?? {}).forEach((key) => {
        if (key !== 'listCategory') set.add(key);
      });
    });
    return Array.from(set);
  }, [filteredTasks]);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-[#a83232] p-8 text-white shadow-xl">
        <div className="flex flex-wrap gap-4">
          {Object.entries(MODE_CONFIG).map(([key, cfg]) => (
            <button
              key={key}
              onClick={() => setMode(key as Mode)}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                mode === key ? 'bg-white/90 text-[#a83232]' : 'bg-white/20 hover:bg-white/30'
              }`}
            >
              {cfg.label}
            </button>
          ))}
        </div>

        <div className="mt-8 text-center">
          <p className="text-sm uppercase tracking-widest text-white/80">{MODE_CONFIG[mode].description}</p>
          <div className="mt-4 text-7xl font-black tracking-wider">{formattedTime}</div>

          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              onClick={handleToggle}
              className="inline-flex items-center gap-3 rounded-full bg-white px-8 py-3 text-lg font-semibold text-[#a83232] shadow-lg"
            >
              {isRunning ? (
                <>
                  <Pause size={22} /> Pause
                </>
              ) : (
                <>
                  <Play size={22} /> Start
                </>
              )}
            </button>
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-full border border-white/40 px-5 py-3 text-sm font-semibold text-white"
            >
              <RotateCcw size={18} /> Reset
            </button>
          </div>
        </div>

        {focusTask ? (
          <div className="mt-10 text-center text-white/90">
            <p className="text-xs uppercase tracking-[0.2em]">Current task</p>
            <p className="mt-2 text-xl font-semibold">{focusTask.title}</p>
            <p className="text-sm text-white/70">Pomodoros logged: {focusTask.pomodoroCount}</p>
            <div className="mt-4 flex flex-col items-center gap-2">
              <label className="text-xs uppercase tracking-[0.3em] text-white/60">Switch task</label>
              <select
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className="w-64 rounded-xl border border-white/30 bg-white/20 px-3 py-2 text-sm text-white shadow-inner focus:outline-none focus:ring-2 focus:ring-white"
              >
                {filteredTasks.map((task) => (
                  <option key={task.id} value={task.id} className="text-gray-900">
                    {task.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <p className="mt-10 text-center text-white/80">Add a task to start focusing.</p>
        )}
      </section>

      <section className="rounded-2xl bg-white p-6 shadow">
        <header className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Tasks</p>
            <h2 className="text-xl font-bold text-gray-900">Focus queue</h2>
          </div>
          <span className="text-sm text-gray-500">{filteredTasks.length} total</span>
        </header>

        <div className="space-y-3">
          {filteredTasks.length === 0 && <p className="text-sm text-gray-500">No tasks yet. Add one from Cards or List.</p>}
          {filteredTasks.map((task, index) => (
            <button
              key={task.id}
              onClick={() => {
                setSelectedTaskId(task.id);
                setIsRunning(false);
                setSecondsLeft(MODE_CONFIG[mode].minutes * 60);
              }}
              onDoubleClick={() => setEditingTask(task)}
              className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                selectedTaskId === task.id
                  ? 'border-[#a83232] bg-rose-50'
                  : 'border-gray-200 bg-gray-50 hover:border-gray-300'
              }`}
            >
              <div>
                <p className="text-sm font-semibold text-gray-800">#{index + 1} · {task.title}</p>
                <p className="text-xs text-gray-500 capitalize">Priority: {task.priority}</p>
                <p className="text-xs text-gray-400">Pomodoros: {task.pomodoroCount}</p>
              </div>
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">{task.status}</span>
            </button>
          ))}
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

export default Pomodoro;
