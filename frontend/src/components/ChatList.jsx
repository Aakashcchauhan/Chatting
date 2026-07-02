import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { socket } from '../socket.js';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../constants.js';
import {
  Avatar,
  EmptyState,
  ErrorScreen,
  IconButton,
  LoadingSkeleton,
  SectionShell,
} from './shared-ui.jsx';

function formatTime(ts) {
  if (!ts) return '';
  const date = new Date(ts);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { weekday: 'short' });
}

const FILTERS = ['All Chats', 'Unread', 'Groups'];

export default function ChatList({
  variant = 'mobile',
  selectedConversationId = null,
  onSelectConversation = null,
}) {
  const navigate = useNavigate();
  const isDesktop = variant === 'desktop';
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem(AUTH_USER_KEY) || 'null');
    } catch {
      return null;
    }
  })();
  const [conversations, setConversations] = useState([]);
  const [filter, setFilter] = useState('All Chats');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [friendUsername, setFriendUsername] = useState('');
  const [friendRequestState, setFriendRequestState] = useState({ loading: false, message: '', error: '' });

  const loadConversations = () => {
    setError(null);
    api
      .getConversations(currentUser?.id)
      .then((data) => setConversations(data))
      .catch((requestError) => setError(requestError.message || 'Failed to load conversations'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadConversations();
  }, []);

  const openAddModal = () => {
    setFriendRequestState({ loading: false, message: '', error: '' });
    setShowAddModal(true);
  };

  const closeAddModal = () => {
    if (friendRequestState.loading) return;
    setShowAddModal(false);
    setFriendUsername('');
    setFriendRequestState({ loading: false, message: '', error: '' });
  };

  const handleSendFriendRequest = async (event) => {
    event.preventDefault();
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    const username = friendUsername.trim();

    if (!token) {
      setFriendRequestState({ loading: false, message: '', error: 'Please log in again.' });
      return;
    }

    if (!username) {
      setFriendRequestState({ loading: false, message: '', error: 'Username is required.' });
      return;
    }

    setFriendRequestState({ loading: true, message: '', error: '' });

    try {
      await api.sendFriendRequest(token, username);
      setFriendRequestState({ loading: false, message: `Request sent to ${username}.`, error: '' });
      setFriendUsername('');
      loadConversations();
    } catch (requestError) {
      const message = requestError.status === 404
        ? 'User not found.'
        : requestError.status === 409
          ? 'Friend request already sent or already exists.'
          : requestError.message || 'Could not send request.';
      setFriendRequestState({ loading: false, message: '', error: message });
    }
  };

  // Refresh previews live as messages arrive anywhere
  useEffect(() => {
    const handler = () => loadConversations();
    socket.on('receive_message', handler);
    socket.on('presence_update', handler);
    socket.on('notification', handler);
    return () => {
      socket.off('receive_message', handler);
      socket.off('presence_update', handler);
      socket.off('notification', handler);
    };
  }, []);

  const visible = useMemo(() => conversations.filter((c) => {
    if (filter === 'Unread') return c.unreadCount > 0;
    if (filter === 'Groups') return c.isGroup;
    return true;
  }).filter((c) => {
    if (!search.trim()) return true;
    const term = search.trim().toLowerCase();
    return [c.name, c.lastMessage?.text, c.lastMessage?.image ? 'image' : '', c.otherUserId]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term));
  }), [conversations, filter, search]);

  const openConversation = (id) => {
    if (onSelectConversation) {
      onSelectConversation(id);
      return;
    }
    navigate(`/chat/${id}`);
  };

  const listContent = (
    <>
      <div className={`${isDesktop ? 'px-5 pt-6' : ''}`}>
        {isDesktop ? (
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-2xl font-semibold text-white">Messages</h2>
            <IconButton label="Compose new message" onClick={openAddModal}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              </svg>
            </IconButton>
          </div>
        ) : null}

        <div className={`mb-4 ${isDesktop ? '' : 'rounded-[24px] border border-white/10 bg-white/5 px-4 py-3 shadow-glass'}`}>
          <label className={`flex items-center gap-3 rounded-2xl px-3 py-2 ${isDesktop ? 'border border-white/10 bg-white/5' : 'bg-white/5'}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="shrink-0 text-slate-400">
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
              <path d="m21 21-4.3-4.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isDesktop ? 'Search conversations...' : 'Search chats, people, or messages'}
              className="w-full bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"
            />
          </label>
        </div>
      </div>

      {!isDesktop && (
        <>
          <div className="mb-4 flex gap-4 overflow-x-auto pb-1 scroll-thin">
            <div className="flex flex-col items-center gap-1.5">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-white/30">
                <span className="text-2xl leading-none text-white/60">+</span>
              </div>
              <span className="text-xs text-slate-400">Your Story</span>
            </div>
            {conversations
              .filter((c) => c.status === 'online')
              .map((c) => (
                <div key={c.id} className="flex flex-col items-center gap-1.5">
                  <div className="relative h-14 w-14 rounded-full p-[2px] bg-brand-gradient">
                    <img src={c.avatar} alt={c.name} className="h-full w-full rounded-full object-cover" />
                    <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-base-950 bg-online" />
                  </div>
                  <span className="max-w-[56px] truncate text-xs text-slate-300">{c.name?.split(' ')[0]}</span>
                </div>
              ))}
          </div>

          <div className="flex gap-2 px-5 pb-4">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  filter === f ? 'bg-brand-gradient text-white shadow-glass' : 'bg-white/10 text-slate-300 hover:bg-white/15'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </>
      )}

      <div className={`flex-1 overflow-y-auto scroll-thin ${isDesktop ? 'px-3 pb-4' : 'pb-24'}`}>
        {loading && <LoadingSkeleton rows={5} />}
        {!loading && error && <ErrorScreen title="Unable to load chats" description={error} onRetry={loadConversations} />}
        {!loading && !error && visible.length === 0 && (
          <EmptyState
            title={search.trim() ? 'No matches found' : 'No conversations here yet'}
            description={search.trim() ? 'Try a different search term or clear the filters.' : 'Start a new chat to populate your inbox.'}
            action={
              <button type="button" onClick={openAddModal} className="rounded-full bg-brand-gradient px-5 py-2.5 text-sm font-medium text-white shadow-glass">
                New message
              </button>
            }
          />
        )}
        {!loading && !error && visible.map((c) => {
          const isSelected = selectedConversationId === c.id;
          return (
            <button
              key={c.id}
              onClick={() => openConversation(c.id)}
              className={`mb-1 flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors ${
                isSelected
                  ? 'bg-white/10 ring-1 ring-white/10'
                  : 'border border-transparent hover:bg-white/5'
              }`}
            >
              <div className="relative shrink-0">
                <Avatar src={c.avatar} alt={c.name} status={c.status === 'online'} fallback={c.name?.slice(0, 1)} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-medium text-slate-100">{c.name}</span>
                  <span className="shrink-0 text-xs text-slate-500">{formatTime(c.lastMessage?.createdAt)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm text-slate-400">
                    {c.lastMessage ? (c.lastMessage.image ? 'Sent an image' : c.lastMessage.text) : 'Say hello 👋'}
                  </span>
                  {c.unreadCount > 0 && (
                    <span className="flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-semibold text-white">
                      {c.unreadCount}
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {!isDesktop && (
        <button
          onClick={openAddModal}
          className="absolute bottom-6 right-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-gradient shadow-glass"
          aria-label="Add person by username"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" stroke="white" strokeWidth="2" strokeLinejoin="round" />
            <path d="M12 8v4M10 10h4" stroke="white" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      )}

      {showAddModal && (
        <div className={`${isDesktop ? 'fixed' : 'absolute'} inset-0 z-30 flex items-center justify-center bg-black/65 px-4 backdrop-blur-sm`}>
          <div className="w-full max-w-sm rounded-[28px] border border-white/10 bg-base-900 p-5 shadow-glass">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.28em] text-slate-500">Add people</p>
                <h3 className="mt-1 text-xl font-semibold text-white">Send request by username</h3>
                <p className="mt-2 text-sm leading-6 text-slate-400">Type the username of the person you want to add. They will get a real-time request.</p>
              </div>
              <button type="button" onClick={closeAddModal} className="rounded-full bg-white/5 px-3 py-1.5 text-sm text-slate-300 hover:bg-white/10">
                Close
              </button>
            </div>

            <form className="mt-5 space-y-3" onSubmit={handleSendFriendRequest}>
              <input
                value={friendUsername}
                onChange={(e) => setFriendUsername(e.target.value)}
                placeholder="username"
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500"
              />
              <button
                type="submit"
                disabled={friendRequestState.loading}
                className="w-full rounded-2xl bg-brand-gradient px-4 py-3 font-medium text-white shadow-glass disabled:cursor-not-allowed disabled:opacity-70"
              >
                {friendRequestState.loading ? 'Sending...' : 'Send request'}
              </button>
              {friendRequestState.message && <p className="text-sm text-emerald-300">{friendRequestState.message}</p>}
              {friendRequestState.error && <p className="text-sm text-rose-300">{friendRequestState.error}</p>}
            </form>
          </div>
        </div>
      )}
    </>
  );

  if (isDesktop) {
    return <div className="flex h-full min-h-0 flex-col overflow-hidden">{listContent}</div>;
  }

  return (
    <SectionShell
      title="Messages"
      eyebrow="Inbox"
      actions={
        <div className="flex gap-2">
          <IconButton label="Add person by username" onClick={openAddModal}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </IconButton>
          <IconButton label="Search">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
              <path d="m21 21-4.3-4.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </IconButton>
        </div>
      }
    >
      {listContent}
    </SectionShell>
  );
}
