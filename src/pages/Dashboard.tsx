import React from 'react';
import { Doughnut } from 'react-chartjs-2';
import { Chart, ArcElement, Tooltip, Legend } from 'chart.js';
import { useTasks } from '../context/TaskContext';

Chart.register(ArcElement, Tooltip, Legend);

const Card: React.FC<{ title: string; value: number }> = ({ title, value }) => (
  <div className="rounded bg-white p-4 shadow-sm">
    <p className="text-sm text-gray-500">{title}</p>
    <p className="mt-2 text-2xl font-bold">{value}</p>
  </div>
);

const Dashboard: React.FC = () => {
  const {
    state: { tasks, activeProjectId },
  } = useTasks();

  const filteredTasks = activeProjectId ? tasks.filter((t) => t.projectId === activeProjectId) : tasks;

  const total = filteredTasks.length;
  const completed = filteredTasks.filter((t) => t.status === 'done').length;
  const incomplete = total - completed;

  const data = {
    labels: ['Incomplete', 'Complete'],
    datasets: [
      {
        label: 'Tasks',
        data: [incomplete, completed],
        backgroundColor: ['#a78bfa', '#34d399'],
        borderWidth: 1,
      },
    ],
  };

  return (
    <div className="space-y-6">
      {/* cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card title="Total tasks" value={total} />
        <Card title="Completed" value={completed} />
        <Card title="Incomplete" value={incomplete} />
      </div>

      {/* donut chart */}
      <div className="max-w-xs">
        <Doughnut data={data} />
      </div>
    </div>
  );
};

export default Dashboard;
