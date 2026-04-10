import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { label: 'Dashboard', path: '/dashboard', roles: ['admin', 'manager'] },
  { label: 'Users', path: '/dashboard/users', roles: ['admin'] },
  { label: 'Deliveries', path: '/dashboard/deliveries', roles: ['admin', 'manager'] },
  { label: 'Route Optimizer', path: '/dashboard/optimize', roles: ['admin', 'manager'] },
  { label: 'Simulation', path: '/dashboard/simulation', roles: ['admin', 'manager'] },
  { label: 'Settings', path: '/dashboard/settings', roles: ['admin'] },
  { label: 'My Deliveries', path: '/agent', roles: ['agent', 'admin', 'manager'] },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const visible = navItems.filter(item => item.roles.includes(user?.role));

  return (
    <aside className="w-60 min-h-screen bg-gray-900 border-r border-gray-800 flex flex-col">
      <div className="px-6 py-5 border-b border-gray-800">
        <h1 className="text-white font-bold text-lg tracking-tight">SDMS</h1>
        <p className="text-gray-500 text-xs mt-0.5">Delivery Management</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {visible.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/dashboard'}
            className={({ isActive }) =>
              `flex items-center px-3 py-2.5 rounded-lg text-sm transition ${
                isActive
                  ? 'bg-blue-600 text-white font-medium'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-gray-800">
        <div className="mb-3">
          <p className="text-white text-sm font-medium truncate">{user?.name}</p>
          <p className="text-gray-500 text-xs truncate">{user?.email}</p>
          <span className="inline-block mt-1 text-xs px-2 py-0.5 rounded-full bg-blue-900 text-blue-300 capitalize">
            {user?.role}
          </span>
        </div>
        <button
          onClick={handleLogout}
          className="w-full text-left text-sm text-gray-400 hover:text-red-400 transition px-3 py-2 rounded-lg hover:bg-gray-800"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}