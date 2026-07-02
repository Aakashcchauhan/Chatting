import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { socket } from '../socket.js';
import { AUTH_USER_KEY } from '../constants.js';
import {
  Avatar,
  ErrorScreen,
  IconButton,
  LoadingSkeleton,
  MessageBubble,
  SectionShell,
  TypingIndicator,
} from './shared-ui.jsx';

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ChatDetail({ variant = 'mobile', conversationId: conversationIdProp = null }) {
  const { conversationId: routeConversationId } = useParams();
  const conversationId = conversationIdProp || routeConversationId;
  const isDesktop = variant === 'desktop';
  const navigate = useNavigate();
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem(AUTH_USER_KEY) || 'null');
    } catch {
      return null;
    }
  })();

  const [messages, setMessages] = useState([]);
  const [peer, setPeer] = useState(null); // { name, avatar, status }
  const [draft, setDraft] = useState('');
  const [peerTyping, setPeerTyping] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [emojiOpen, setEmojiOpen] = useState(false);

  const bottomRef = useRef(null);
  const typingTimeout = useRef(null);
  const emojiList = ['😀', '😂', '🥹', '😍', '👍', '👀', '🎉', '🔥'];

  // Load history + peer info, join the room
  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError(null);

    api
      .getMessages(conversationId)
      .then((data) => {
        if (!cancelled) setMessages(data);
      })
      .catch((requestError) => {
        if (!cancelled) setError(requestError.message || 'Unable to load messages');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    api.getConversations(currentUser?.id).then((convos) => {
      const match = convos.find((c) => c.id === conversationId);
      if (!cancelled && match) setPeer(match);
    });

    socket.emit('join_conversation', conversationId);

    return () => {
      cancelled = true;
    };
  }, [conversationId]);

  // Live message + typing events
  useEffect(() => {
    const onReceive = ({ conversationId: cid, message }) => {
      if (cid !== conversationId) return;
      setMessages((prev) => [...prev, message]);
    };
    const onTyping = ({ conversationId: cid, userId }) => {
      if (cid === conversationId && userId !== currentUser?.id) setPeerTyping(true);
    };
    const onStopTyping = ({ conversationId: cid, userId }) => {
      if (cid === conversationId && userId !== currentUser?.id) setPeerTyping(false);
    };

    socket.on('receive_message', onReceive);
    socket.on('typing', onTyping);
    socket.on('stop_typing', onStopTyping);

    return () => {
      socket.off('receive_message', onReceive);
      socket.off('typing', onTyping);
      socket.off('stop_typing', onStopTyping);
    };
  }, [conversationId, currentUser?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, peerTyping]);

  const sendMessage = () => {
    const text = draft.trim();
    if (!text) return;

    socket.emit('send_message', { conversationId, senderId: currentUser?.id, text }, (response) => {
      if (response?.error) console.error(response.error);
    });
    socket.emit('stop_typing', { conversationId, userId: currentUser?.id });
    setDraft('');
    setEmojiOpen(false);
  };

  const handleDraftChange = (value) => {
    setDraft(value);
    socket.emit('typing', { conversationId, userId: currentUser?.id });
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      socket.emit('stop_typing', { conversationId, userId: currentUser?.id });
    }, 1200);
  };

  const chatBody = (
    <div className={`flex h-full flex-col ${isDesktop ? 'overflow-hidden' : ''}`}>
      {!isDesktop && (
        <div className="mb-4 flex items-center gap-3 rounded-[24px] border border-white/10 bg-white/5 px-4 py-3 shadow-glass">
          {peer ? <Avatar src={peer.avatar} alt={peer.name} status={peer.status === 'online'} fallback={peer.name?.slice(0, 1)} /> : <div className="h-11 w-11 rounded-full bg-white/10" />}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-100">{peer?.name || 'Loading conversation'}</p>
            <p className={`text-xs ${peerTyping ? 'text-brand-light' : 'text-online'}`}>{peerTyping ? 'typing…' : peer?.status === 'online' ? 'Online' : 'Offline'}</p>
          </div>
          <button onClick={() => navigate('/')} className="rounded-full border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/5">
            Back
          </button>
        </div>
      )}

      {isDesktop && (
        <header className="flex shrink-0 items-center justify-between border-b border-white/5 px-6 py-4">
          <div className="flex items-center gap-3">
            {peer ? <Avatar src={peer.avatar} alt={peer.name} status={peer.status === 'online'} fallback={peer.name?.slice(0, 1)} /> : <div className="h-11 w-11 rounded-full bg-white/10" />}
            <div>
              <p className="font-semibold text-white">{peer?.name || 'Loading...'}</p>
              <p className={`text-xs ${peerTyping ? 'text-brand-light' : peer?.status === 'online' ? 'text-online' : 'text-slate-500'}`}>
                {peerTyping ? 'typing…' : peer?.status === 'online' ? 'Online' : 'Offline'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <IconButton label="Call">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.5 2.1L8 9.7a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.5 2.7.6a2 2 0 0 1 1.7 2.3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              </svg>
            </IconButton>
            <IconButton label="Video call">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <rect x="2" y="6" width="14" height="12" rx="2" stroke="currentColor" strokeWidth="1.8" />
                <path d="m16 10 6-3v10l-6-3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              </svg>
            </IconButton>
            <IconButton label="Search">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
                <path d="m21 21-4.3-4.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </IconButton>
            <IconButton label="More options">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="5" r="1.5" fill="currentColor" />
                <circle cx="12" cy="12" r="1.5" fill="currentColor" />
                <circle cx="12" cy="19" r="1.5" fill="currentColor" />
              </svg>
            </IconButton>
          </div>
        </header>
      )}

      <div className={`flex-1 overflow-y-auto scroll-thin ${isDesktop ? 'px-6 py-4' : 'pb-4'}`}>
        {loading && <LoadingSkeleton rows={4} />}
        {!loading && error && <ErrorScreen title="Unable to load messages" description={error} onRetry={() => window.location.reload()} />}
        {!loading && !error && (
          <>
            <div className="my-3 flex justify-center">
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-400">Today</span>
            </div>

            {messages.map((m) => {
              const isMine = m.senderId === currentUser?.id;
              return <MessageBubble key={m.id} mine={isMine} image={m.image} text={m.text} time={formatTime(m.createdAt)} read={isMine} />;
            })}

            {peerTyping && (
              <div className="flex items-end gap-2">
                {peer && <Avatar src={peer.avatar} alt={peer.name} size="sm" fallback={peer.name?.slice(0, 1)} />}
                <TypingIndicator />
              </div>
            )}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      <div className={`shrink-0 ${isDesktop ? 'border-t border-white/5 px-6 py-4' : 'mt-3'}`}>
        <div className={`${isDesktop ? '' : 'rounded-[28px] border border-white/10 bg-white/5 px-3 py-3 backdrop-blur-md'}`}>
          {!isDesktop && (
            <div className="mb-3 flex items-center gap-2 overflow-x-auto pb-1 scroll-thin">
              <IconButton label="Attachment">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </IconButton>
              <IconButton label="Camera">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="7" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="2" />
                  <path d="M8 7l1.5-3h5L16 7" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                  <circle cx="12" cy="13" r="3" stroke="currentColor" strokeWidth="2" />
                </svg>
              </IconButton>
              <IconButton label="Voice">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <rect x="9" y="4" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="2" />
                  <path d="M5 12a7 7 0 0 0 14 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <path d="M12 19v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </IconButton>
              <IconButton label="Emoji" active={emojiOpen} onClick={() => setEmojiOpen((value) => !value)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                  <circle cx="9" cy="10" r="1" fill="currentColor" />
                  <circle cx="15" cy="10" r="1" fill="currentColor" />
                  <path d="M8 14s1.5 2 4 2 4-2 4-2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </IconButton>
            </div>
          )}

          {emojiOpen && (
            <div className="mb-3 grid grid-cols-8 gap-2 rounded-[22px] border border-white/10 bg-base-900/90 p-3">
              {emojiList.map((emoji) => (
                <button key={emoji} type="button" onClick={() => setDraft((value) => `${value}${emoji}`)} className="rounded-xl bg-white/5 py-2 text-lg hover:bg-white/10">
                  {emoji}
                </button>
              ))}
            </div>
          )}

          <div className={`flex items-center gap-2 rounded-[22px] px-4 py-3 ${isDesktop ? 'border border-white/10 bg-white/5' : 'bg-white/10'}`}>
            {!isDesktop ? null : (
              <IconButton label="Attachment">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </IconButton>
            )}
            <input
              value={draft}
              onChange={(e) => handleDraftChange(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Type a message..."
              className="flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-500 outline-none"
            />
            <button onClick={sendMessage} disabled={!draft.trim()} className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-gradient disabled:opacity-40" aria-label="Send">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M22 2 11 13" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M22 2 15 22l-4-9-9-4z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (isDesktop) {
    return chatBody;
  }

  return (
    <SectionShell
      title={peer?.name || 'Conversation'}
      eyebrow={peerTyping ? 'Typing now' : peer?.status === 'online' ? 'Online' : 'Offline'}
      actions={
        <div className="flex items-center gap-2">
          <IconButton label="Video call">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <rect x="2" y="6" width="14" height="12" rx="2" stroke="currentColor" strokeWidth="2" />
              <path d="m16 10 6-3v10l-6-3z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            </svg>
          </IconButton>
          <IconButton label="Call">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.5 2.1L8 9.7a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.5 2.7.6a2 2 0 0 1 1.7 2.3z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          </IconButton>
        </div>
      }
    >
      {chatBody}
    </SectionShell>
  );
}
