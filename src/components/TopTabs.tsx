import React from 'react';
import { NavLink } from 'react-router-dom';

const tabs = [
  { label: 'Dashboard', path: '/dashboard' },
  { label: 'List', path: '/list' },
  { label: 'Cards', path: '/cards' },
  { label: 'Pomodoro', path: '/pomodoro' },
];

const TopTabs: React.FC = () => {
  return (
    <header className="border-b bg-white px-4">
      <nav className="flex space-x-6 overflow-x-auto">
        {tabs.map((tab) => (
          <NavLink
            key={tab.path}
            to={tab.path}
            className={({ isActive }) =>
              `inline-block py-3 text-sm font-medium transition-colors duration-200 ${
                isActive ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600 hover:text-blue-600'
              }`
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
};

export default TopTabs;
