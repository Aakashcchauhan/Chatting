import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Avatar } from '../components/shared-ui.jsx';

const navItems = [
  {
    to: '/',
    label: 'Home',
    end: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    to: '/',
    label: 'Chats',
    end: false,
    match: (path) => path === '/' || path.startsWith('/chat'),
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    to: '/settings',
    label: 'Settings',
    match: (path) => path.startsWith('/settings'),
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    to: '/profile',
    label: 'Profile',
    match: (path) => path.startsWith('/profile'),
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.8" />
        <path d="M4 20c0-3.3 3.6-6 8-6s8 2.7 8 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
];

function NavItem({ item, currentPath }) {
  const isActive = item.match ? item.match(currentPath) : item.to === currentPath || (item.end ? currentPath === item.to : currentPath.startsWith(item.to));

  return (
    <NavLink
      to={item.to}
      end={item.end}
      title={item.label}
      className={`group relative flex w-full flex-col items-center gap-1.5 rounded-2xl px-2 py-3 text-[10px] font-medium uppercase tracking-[0.18em] transition-colors ${
        isActive ? 'text-white' : 'text-slate-500 hover:text-slate-300'
      }`}
    >
      {isActive && <span className="absolute -left-3 top-1/2 h-8 w-1 -translate-y-1/2 rounded-r-full bg-brand-gradient shadow-[0_0_12px_rgba(109,95,243,0.6)]" />}
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${isActive ? 'bg-white/10 text-white' : 'text-slate-400 group-hover:bg-white/5'}`}>
        {item.icon}
      </span>
      <span>{item.label}</span>
    </NavLink>
  );
}

export default function DesktopSidebar({ me, onLogout }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <aside className="flex w-[88px] shrink-0 flex-col items-center border-r border-white/5 bg-base-950/80 py-5 backdrop-blur-md">
      <button
        type="button"
        onClick={() => navigate('/')}
        className="mb-8 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-gradient shadow-glass"
        aria-label="Lumina Chat home"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path d="M13 2 3 14h8l-1 8 10-12h-8l1-8z" fill="white" />
        </svg>
      </button>

      <nav className="flex flex-1 flex-col items-center gap-1 px-2">
        {navItems.map((item) => (
          <NavItem key={item.label} item={item} currentPath={pathname} />
        ))}
      </nav>

      <button
        type="button"
        onClick={() => navigate('/profile')}
        className="mt-auto flex flex-col items-center gap-2 rounded-2xl p-2 transition-colors hover:bg-white/5"
        title={me?.name || 'Profile'}
      >
        <Avatar src={me?.avatar} alt={me?.name} size="sm" status fallback={me?.name?.slice(0, 1) || 'U'} />
      </button>

      {onLogout && (
        <button
          type="button"
          onClick={onLogout}
          className="mt-3 text-[10px] uppercase tracking-wider text-slate-600 hover:text-slate-400"
        >
          Sign out
        </button>
      )}
    </aside>
  );
}
