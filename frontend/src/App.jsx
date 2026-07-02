import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { socket } from './socket.js';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from './constants.js';
import ChatList from './components/ChatList.jsx';
import ChatDetail from './components/ChatDetail.jsx';
import ProfileScreen from './screens/ProfileScreen.jsx';
import SettingsScreen from './screens/SettingsScreen.jsx';
import JoinScreen from './screens/JoinScreen.jsx';
import DesktopLayout from './layouts/DesktopLayout.jsx';
import ChatsDesktop from './pages/ChatsDesktop.jsx';
import ProfileDesktop from './pages/ProfileDesktop.jsx';
import SettingsDesktop from './pages/SettingsDesktop.jsx';
import { api } from './api.js';

function RequestsPanel({ friendRequests, usersById, requestActionError, onClose, onRespond }) {
  return createPortal(
    <>
      <button
        type="button"
        aria-label="Close requests panel"
        onClick={onClose}
        className="fixed inset-0 z-[9998] cursor-default bg-black/35 backdrop-blur-sm"
      />
      <div className="fixed right-4 top-20 z-[9999] w-[min(92vw,22rem)] rounded-[24px] border border-white/10 bg-base-900 p-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-slate-500">Friend requests</p>
            <p className="text-sm text-slate-300">Accept or reject incoming requests</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full bg-white/5 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10">
            Close
          </button>
        </div>

        {requestActionError && <p className="mb-3 text-sm text-rose-300">{requestActionError}</p>}

        <div className="max-h-80 space-y-3 overflow-y-auto pr-1 scroll-thin">
          {friendRequests.length === 0 ? (
            <div className="rounded-2xl border border-white/5 bg-white/5 px-4 py-4 text-sm text-slate-400">No pending requests.</div>
          ) : (
            friendRequests.map((notification) => {
              const sender = usersById[notification.senderId];
              const senderLabel = sender?.username || sender?.name || notification.senderId;
              return (
                <div key={notification.id} className="rounded-2xl border border-white/5 bg-white/5 px-4 py-4">
                  <p className="text-sm text-slate-200">
                    <span className="font-semibold text-white">{senderLabel}</span> wants to add you.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => onRespond(notification, 'accept')} className="flex-1 rounded-full bg-brand-gradient px-4 py-2 text-sm font-medium text-white shadow-glass">
                      Accept
                    </button>
                    <button type="button" onClick={() => onRespond(notification, 'reject')} className="flex-1 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10">
                      Reject
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </>,
    document.body
  );
}

function MobileAppShell({ children, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [me, setMe] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(AUTH_USER_KEY) || 'null');
    } catch {
      return null;
    }
  });
  const [notifications, setNotifications] = useState([]);
  const [usersById, setUsersById] = useState({});
  const [showRequests, setShowRequests] = useState(false);
  const [requestActionError, setRequestActionError] = useState('');
  const navItems = [
    { to: '/', label: 'Chats' },
    { to: '/profile', label: 'Profile' },
    { to: '/settings', label: 'Settings' },
  ];

  useEffect(() => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) return undefined;
    api
      .me(token)
      .then((data) => {
        setMe(data.user);
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(data.user));
      })
      .catch(() => {});
    return undefined;
  }, []);

  useEffect(() => {
    if (!me) return undefined;
    api.getNotifications(me.id).then(setNotifications).catch(() => {});
    api
      .getUsers()
      .then((users) => {
        const map = users.reduce((accumulator, user) => {
          accumulator[user.id] = user;
          return accumulator;
        }, {});
        setUsersById(map);
      })
      .catch(() => {});
    const handleNotification = (payload) => setNotifications((current) => [payload, ...current]);
    socket.on('notification', handleNotification);
    return () => socket.off('notification', handleNotification);
  }, [me]);

  const friendRequests = notifications.filter((notification) => notification.type === 'friend_request');

  const handleRespondToRequest = async (notification, action) => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) {
      setRequestActionError('Please log in again.');
      return;
    }
    setRequestActionError('');
    try {
      await api.respondFriendRequest(token, notification.requestId, action);
      setNotifications((current) => current.filter((item) => item.id !== notification.id));
      if (action === 'accept') {
        setShowRequests(false);
        navigate('/');
      }
    } catch (error) {
      setRequestActionError(error.message || 'Could not update request.');
    }
  };

  return (
    <div className="relative mx-auto flex h-full w-full max-w-md flex-col overflow-hidden bg-base-950 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(109,95,243,0.20),_transparent_36%),radial-gradient(circle_at_bottom_right,_rgba(34,197,94,0.09),_transparent_28%)]" />
      <header className="relative z-10 flex items-center justify-between border-b border-white/5 px-4 py-3 backdrop-blur-sm">
        <div>
          <p className="text-[11px] uppercase tracking-[0.3em] text-slate-500">Pulse Chat</p>
          <h1 className="text-lg font-semibold text-white">Realtime Inbox</h1>
          <p className="text-xs text-slate-400">
            {me?.name || 'Guest'} {notifications.length ? `· ${notifications.length} notifications` : ''}
          </p>
        </div>
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowRequests((current) => !current)}
            className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200 hover:bg-white/10"
          >
            Requests
            {friendRequests.length > 0 && (
              <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-semibold text-white">{friendRequests.length}</span>
            )}
          </button>
          {showRequests && (
            <RequestsPanel
              friendRequests={friendRequests}
              usersById={usersById}
              requestActionError={requestActionError}
              onClose={() => setShowRequests(false)}
              onRespond={handleRespondToRequest}
            />
          )}
        </div>
      </header>
      <nav className="relative z-10 flex gap-2 border-b border-white/5 px-3 py-3">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                isActive ? 'bg-brand-gradient text-white shadow-glass' : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
        <span className="ml-auto rounded-full border border-white/10 px-3 py-2 text-xs text-slate-400">
          {location.pathname === '/' ? 'Inbox' : location.pathname.replace('/', '').toUpperCase() || 'HOME'}
        </span>
      </nav>
      <div className="relative z-10 flex-1 overflow-hidden">{children}</div>
    </div>
  );
}

function MobileRoutes({ onLogout }) {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <MobileAppShell onLogout={onLogout}>
            <ChatList />
          </MobileAppShell>
        }
      />
      <Route
        path="/chat/:conversationId"
        element={
          <MobileAppShell onLogout={onLogout}>
            <ChatDetail />
          </MobileAppShell>
        }
      />
      <Route
        path="/profile"
        element={
          <MobileAppShell onLogout={onLogout}>
            <ProfileScreen />
          </MobileAppShell>
        }
      />
      <Route
        path="/settings"
        element={
          <MobileAppShell onLogout={onLogout}>
            <SettingsScreen onLogout={onLogout} />
          </MobileAppShell>
        }
      />
    </Routes>
  );
}

function DesktopRoutes({ onLogout }) {
  return (
    <Routes>
      <Route element={<DesktopLayout onLogout={onLogout} />}>
        <Route path="/" element={<ChatsDesktop />} />
        <Route path="/chat/:conversationId" element={<ChatsDesktop />} />
        <Route path="/profile" element={<ProfileDesktop />} />
        <Route path="/profile/chat/:conversationId" element={<ProfileDesktop />} />
        <Route path="/settings" element={<SettingsDesktop onLogout={onLogout} />} />
      </Route>
    </Routes>
  );
}

function AuthenticatedApp({ onLogout }) {
  return (
    <>
      <div className="h-full lg:hidden">
        <MobileRoutes onLogout={onLogout} />
      </div>
      <div className="hidden h-full lg:block">
        <DesktopRoutes onLogout={onLogout} />
      </div>
    </>
  );
}

export default function App() {
  const [authUser, setAuthUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(AUTH_USER_KEY) || 'null');
    } catch {
      return null;
    }
  });

  const handleLogin = React.useCallback((user, token) => {
    setAuthUser(user);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  }, []);

  const handleLogout = React.useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    setAuthUser(null);
    socket.disconnect();
  }, []);

  useEffect(() => {
    if (!authUser?.id) {
      socket.disconnect();
      return undefined;
    }
    socket.connect();
    const onConnect = () => {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      if (authUser?.id) {
        socket.emit('identify', token ? { userId: authUser.id, token } : authUser.id);
      }
    };
    socket.on('connect', onConnect);
    if (socket.connected) onConnect();
    return () => {
      socket.off('connect', onConnect);
      if (socket.connected) socket.disconnect();
    };
  }, [authUser]);

  return (
    <div className="h-full w-full bg-base-950 text-white">
      <Routes>
        <Route path="/join" element={<JoinScreen onLogin={handleLogin} />} />
        {authUser ? (
          <Route path="/*" element={<AuthenticatedApp onLogout={handleLogout} />} />
        ) : (
          <Route path="*" element={<Navigate to="/join" replace />} />
        )}
      </Routes>
    </div>
  );
}
