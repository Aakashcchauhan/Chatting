import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Outlet, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { socket } from '../socket.js';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../constants.js';
import DesktopSidebar from './DesktopSidebar.jsx';

function RequestsPanel({ friendRequests, usersById, requestActionError, onClose, onRespond }) {
  return createPortal(
    <>
      <button
        type="button"
        aria-label="Close requests panel"
        onClick={onClose}
        className="fixed inset-0 z-[9998] cursor-default bg-black/35 backdrop-blur-sm"
      />
      <div className="fixed right-6 top-6 z-[9999] w-[min(92vw,22rem)] rounded-[24px] border border-white/10 bg-base-900 p-4 shadow-2xl">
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
                    <button type="button" onClick={() => onRespond(notification, 'accept')} className="flex-1 rounded-full bg-brand-gradient px-4 py-2 text-sm font-medium text-white">
                      Accept
                    </button>
                    <button type="button" onClick={() => onRespond(notification, 'reject')} className="flex-1 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 hover:bg-white/10">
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

export default function DesktopLayout({ onLogout }) {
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

  const friendRequests = useMemo(
    () => notifications.filter((notification) => notification.type === 'friend_request'),
    [notifications]
  );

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
    <div className="flex h-full w-full overflow-hidden bg-base-950 text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(109,95,243,0.12),_transparent_40%),radial-gradient(circle_at_bottom_right,_rgba(34,197,94,0.06),_transparent_30%)]" />
      <DesktopSidebar me={me} onLogout={onLogout} />

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="absolute right-6 top-4 z-20">
          <button
            type="button"
            onClick={() => setShowRequests((current) => !current)}
            className="flex items-center gap-2 rounded-full border border-white/10 bg-base-900/80 px-4 py-2 text-xs text-slate-200 backdrop-blur-md hover:bg-white/10"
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

        <Outlet context={{ me, usersById }} />
      </div>
    </div>
  );
}
