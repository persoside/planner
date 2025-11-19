import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTasks } from '../context/TaskContext';
import { clearAuthToken } from '../lib/auth';
import { Pencil, Trash2, Check, X, User, LogOut } from 'lucide-react';

const Sidebar: React.FC = () => {
  const {
    state: { projects, activeProjectId },
    dispatch,
  } = useTasks();
  const navigate = useNavigate();
  const [projectName, setProjectName] = useState('');
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');

  const handleSelect = (id: string) => {
    dispatch({ type: 'setActiveProject', payload: { id } });
  };

  const handleAddProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim()) return;
    dispatch({ type: 'addProject', payload: { name: projectName.trim() } });
    setProjectName('');
  };

  const handleLogout = () => {
    clearAuthToken();
    navigate('/login');
  };

  return (
    <aside className="w-64 h-full border-r bg-white p-6 shadow-sm flex flex-col">
      <div className="mb-6">
        <h1 className="text-xl font-extrabold text-gray-900">Planner</h1>
        <p className="text-xs uppercase tracking-wide text-gray-400">Projects</p>
      </div>

      <div className="space-y-2 flex-1 overflow-auto pb-4">
        {projects.map((project) => {
          const isActive = project.id === activeProjectId;
          return (
            <button
              key={project.id}
              onClick={() => handleSelect(project.id)}
              className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-sm font-medium transition ${
                isActive ? 'border-purple-500 bg-purple-50 text-purple-700' : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <span className="flex flex-1 items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: project.color }} />
                {editingProjectId === project.id ? (
                  <input
                    value={editingValue}
                    onChange={(e) => setEditingValue(e.target.value)}
                    className="flex-1 rounded bg-white/60 px-2 py-1 text-xs text-gray-800 focus:outline-none"
                  />
                ) : (
                  <span className="truncate text-left">{project.name}</span>
                )}
              </span>
              <span className="flex items-center gap-1">
                {editingProjectId === project.id ? (
                  <>
                    <button
                      type="button"
                      className="rounded-full bg-white/70 p-1 text-xs text-purple-700"
                      onClick={() => {
                        if (editingValue.trim()) {
                          dispatch({ type: 'renameProject', payload: { id: project.id, name: editingValue.trim() } });
                        }
                        setEditingProjectId(null);
                        setEditingValue('');
                      }}
                    >
                      <Check size={14} />
                    </button>
                    <button
                      type="button"
                      className="rounded-full bg-white/70 p-1 text-xs text-gray-500"
                      onClick={() => {
                        setEditingProjectId(null);
                        setEditingValue('');
                      }}
                    >
                      <X size={14} />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="rounded-full bg-white/70 p-1 text-xs text-gray-500 hover:text-purple-700"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingProjectId(project.id);
                        setEditingValue(project.name);
                      }}
                      title="Rename project"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      className="rounded-full bg-white/70 p-1 text-xs text-gray-500 hover:text-red-600"
                      onClick={(e) => {
                        e.stopPropagation();
                        dispatch({ type: 'deleteProject', payload: { id: project.id } });
                      }}
                      title="Delete project"
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )}
                {isActive && <span className="text-[10px] font-semibold uppercase text-purple-700">Active</span>}
              </span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleAddProject} className="mt-6 space-y-2">
        <label className="text-xs font-semibold uppercase tracking-wide text-gray-500">Add project</label>
        <input
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          placeholder="Project name"
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
        />
        <button
          type="submit"
          className="w-full rounded-lg bg-purple-600 px-3 py-2 text-sm font-semibold text-white hover:bg-purple-700"
        >
          Create
        </button>
      </form>

      <div className="mt-6 border-t pt-4 space-y-2">
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
        >
          <span className="flex items-center gap-2">
            <User size={16} />
            <span>Profile</span>
          </span>
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
        >
          <span className="flex items-center gap-2">
            <LogOut size={16} />
            <span>Logout</span>
          </span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
