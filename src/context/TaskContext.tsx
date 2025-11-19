import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import apiFetch from '../lib/api';
import { clearAuthToken } from '../lib/auth';

export type TaskStatus = 'todo' | 'doing' | 'done' | 'on track' | 'at risk' | 'off track' | (string & {});
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Project {
  id: string;
  name: string;
  color: string;
  created_at?: string;
}

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee?: string;
  custom?: Record<string, string>;
  dueDate?: string;
  pomodoroCount: number;
  projectId: string;
  createdAt?: string;
}

interface TaskState {
  tasks: Task[];
  projects: Project[];
  activeProjectId: string;
}

type Action =
  | { type: 'setData'; payload: { tasks: Task[]; projects: Project[]; activeProjectId: string } }
  | { type: 'setActiveProject'; payload: { id: string } }
  | { type: 'add'; payload: { title: string; assignee?: string; status?: TaskStatus; priority?: TaskPriority; dueDate?: string; custom?: Record<string, string>; projectId?: string } }
  | { type: 'move'; payload: { id: string; status: TaskStatus } }
  | { type: 'delete'; payload: { id: string } }
  | { type: 'update'; payload: { id: string; updates: Partial<Omit<Task, 'id'>> } }
  | { type: 'incrementPomodoro'; payload: { id: string } }
  | { type: 'addProject'; payload: { name: string; color?: string } }
  | { type: 'renameProject'; payload: { id: string; name: string } }
  | { type: 'deleteProject'; payload: { id: string } };

const ACTIVE_PROJECT_STORAGE_KEY = 'planner_active_project';

const reducer = (state: TaskState, action: Action): TaskState => {
  switch (action.type) {
    case 'setData':
      return {
        tasks: action.payload.tasks,
        projects: action.payload.projects,
        activeProjectId: action.payload.activeProjectId,
      };
    case 'setActiveProject':
      return { ...state, activeProjectId: action.payload.id };
    default:
      return state;
  }
};

const TaskContext = createContext<{
  state: TaskState;
  dispatch: (action: Action) => void;
} | null>(null);

const ensureAuth = (res: Response) => {
  if (res.status === 401) {
    clearAuthToken();
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
    throw new Error('Unauthorized');
  }
};

export const TaskProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(reducer, { tasks: [], projects: [], activeProjectId: '' });

  const loadData = useCallback(async () => {
    try {
      const [projectsRes, tasksRes] = await Promise.all([apiFetch('/projects'), apiFetch('/tasks')]);
      ensureAuth(projectsRes);
      ensureAuth(tasksRes);
      const projects: Project[] = await projectsRes.json();
      const tasks: Task[] = await tasksRes.json();
      const storedId = typeof window !== 'undefined' ? localStorage.getItem(ACTIVE_PROJECT_STORAGE_KEY) : null;
      const activeProjectId = projects.find((project) => project.id === storedId)?.id ?? projects[0]?.id ?? '';
      dispatch({ type: 'setData', payload: { tasks, projects, activeProjectId } });
    } catch (error) {
      console.error('Failed to load planner data', error);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (state.activeProjectId && typeof window !== 'undefined') {
      localStorage.setItem(ACTIVE_PROJECT_STORAGE_KEY, state.activeProjectId);
    }
  }, [state.activeProjectId]);

  const enhancedDispatch = useCallback(
    (action: Action) => {
      const execute = async () => {
        try {
          switch (action.type) {
            case 'add': {
              const projectId = action.payload.projectId ?? state.activeProjectId;
              if (!projectId) return;
              await apiFetch('/tasks', {
                method: 'POST',
                body: { ...action.payload, projectId },
              });
              await loadData();
              break;
            }
            case 'move':
              await apiFetch(`/tasks/${action.payload.id}`, {
                method: 'PATCH',
                body: { status: action.payload.status },
              });
              await loadData();
              break;
            case 'delete':
              await apiFetch(`/tasks/${action.payload.id}`, { method: 'DELETE' });
              await loadData();
              break;
            case 'update':
              await apiFetch(`/tasks/${action.payload.id}`, {
                method: 'PATCH',
                body: action.payload.updates,
              });
              await loadData();
              break;
            case 'incrementPomodoro': {
              const task = state.tasks.find((t) => t.id === action.payload.id);
              const nextCount = (task?.pomodoroCount ?? 0) + 1;
              await apiFetch(`/tasks/${action.payload.id}`, {
                method: 'PATCH',
                body: { pomodoroCount: nextCount },
              });
              await loadData();
              break;
            }
            case 'addProject':
              await apiFetch('/projects', {
                method: 'POST',
                body: { name: action.payload.name, color: action.payload.color },
              });
              await loadData();
              break;
            case 'renameProject':
              await apiFetch(`/projects/${action.payload.id}`, {
                method: 'PATCH',
                body: { name: action.payload.name },
              });
              await loadData();
              break;
            case 'deleteProject':
              await apiFetch(`/projects/${action.payload.id}`, { method: 'DELETE' });
              await loadData();
              break;
            case 'setActiveProject':
              dispatch(action);
              break;
            default:
              break;
          }
        } catch (error) {
          console.error('Planner action failed', error);
        }
      };

      void execute();
    },
    [loadData, state.activeProjectId, state.tasks]
  );

  return <TaskContext.Provider value={{ state, dispatch: enhancedDispatch }}>{children}</TaskContext.Provider>;
};

export const useTasks = () => {
  const ctx = useContext(TaskContext);
  if (!ctx) throw new Error('useTasks must be used within TaskProvider');
  return ctx;
};
