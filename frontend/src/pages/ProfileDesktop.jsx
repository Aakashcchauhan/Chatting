import React, { useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { api } from '../api.js';
import ChatList from '../components/ChatList.jsx';
import { Avatar, ScreenCard } from '../components/shared-ui.jsx';

export default function ProfileDesktop() {
  const { me } = useOutletContext();
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const [selectedContact, setSelectedContact] = useState(null);

  useEffect(() => {
    if (!conversationId || !me?.id) {
      setSelectedContact(null);
      return undefined;
    }

    let cancelled = false;
    api.getConversations(me.id).then((convos) => {
      if (cancelled) return;
      const match = convos.find((c) => c.id === conversationId);
      setSelectedContact(match || null);
    });
    return () => {
      cancelled = true;
    };
  }, [conversationId, me?.id]);

  const profile = selectedContact || {
    name: me?.name || 'You',
    avatar: me?.avatar || 'https://i.pravatar.cc/150?img=5',
    status: 'online',
    username: me?.username || 'you',
  };

  return (
    <div className="flex h-full min-h-0 overflow-hidden">
      <div className="flex w-[min(380px,34vw)] shrink-0 flex-col border-r border-white/5 bg-base-950/60 backdrop-blur-sm">
        <ChatList
          variant="desktop"
          selectedConversationId={conversationId}
          onSelectConversation={(id) => navigate(`/profile/chat/${id}`)}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto scroll-thin">
        <div className="relative h-44 shrink-0 overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1400&q=80"
            alt=""
            className="h-full w-full object-cover opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-base-950/20 to-base-950" />
          <div className="absolute right-6 top-6 flex gap-2">
            <button type="button" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 backdrop-blur-md hover:bg-white/15">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <rect x="2" y="6" width="14" height="12" rx="2" stroke="white" strokeWidth="1.8" />
                <path d="m16 10 6-3v10l-6-3z" stroke="white" strokeWidth="1.8" strokeLinejoin="round" />
              </svg>
            </button>
            <button type="button" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 backdrop-blur-md hover:bg-white/15">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.5 2.1L8 9.7a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.5 2.7.6a2 2 0 0 1 1.7 2.3z" stroke="white" strokeWidth="1.8" strokeLinejoin="round" />
              </svg>
            </button>
            {conversationId && (
              <button
                type="button"
                onClick={() => navigate(`/chat/${conversationId}`)}
                className="rounded-full bg-brand-gradient px-5 py-2 text-sm font-medium text-white shadow-glass"
              >
                Message
              </button>
            )}
          </div>
        </div>

        <div className="relative -mt-14 px-8 pb-8">
          <div className="flex flex-col items-center text-center">
            <div className="rounded-full p-1 ring-2 ring-cyan-400/60 ring-offset-4 ring-offset-base-950">
              <Avatar src={profile.avatar} alt={profile.name} size="lg" status={profile.status === 'online'} fallback={profile.name?.slice(0, 1)} />
            </div>
            <div className="mt-4 flex items-center gap-2">
              <h1 className="text-2xl font-semibold text-white">{profile.name}</h1>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-cyan-400">
                <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" />
              </svg>
            </div>
            <p className="mt-1 text-sm text-slate-400">@{profile.username || profile.name?.toLowerCase().replace(/\s+/g, '')}</p>
            <p className="mt-1 text-sm text-slate-300">Lead Technical Architect @ Lumina</p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-6">
              <ScreenCard>
                <p className="text-xs uppercase tracking-[0.25em] text-slate-500">About</p>
                <p className="mt-3 text-sm leading-7 text-slate-300">
                  {selectedContact
                    ? `${profile.name} is one of your contacts on Lumina Chat. Start a conversation to collaborate in real time.`
                    : 'Building polished chat experiences with presence, read receipts, and a clean desktop-first workflow.'}
                </p>
              </ScreenCard>

              <div className="grid grid-cols-2 gap-4">
                <ScreenCard className="!p-4">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500">Local time</p>
                  <p className="mt-2 text-lg font-semibold text-white">
                    {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </ScreenCard>
                <ScreenCard className="!p-4">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500">Current status</p>
                  <p className="mt-2 text-lg font-semibold text-white">{profile.status === 'online' ? 'Online' : 'Away'}</p>
                </ScreenCard>
              </div>

              <ScreenCard>
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Shared media</p>
                  <button type="button" className="text-xs text-brand-light hover:underline">View all</button>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[1, 2, 3].map((seed) => (
                    <img key={seed} src={`https://picsum.photos/seed/lumina${seed}/200/200`} alt="" className="aspect-square rounded-xl object-cover" />
                  ))}
                  <div className="flex aspect-square items-center justify-center rounded-xl bg-white/5 text-sm text-slate-400">+12</div>
                </div>
              </ScreenCard>
            </div>

            <div className="space-y-4">
              <ScreenCard>
                <p className="mb-4 text-xs uppercase tracking-[0.25em] text-slate-500">Chat settings</p>
                <div className="space-y-3 text-sm">
                  {['Mute notifications', 'Encryption details', 'Disappearing messages'].map((label) => (
                    <div key={label} className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3">
                      <span className="text-slate-200">{label}</span>
                      <span className="text-slate-500">{label === 'Disappearing messages' ? 'Off' : '›'}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between rounded-xl bg-rose-500/10 px-4 py-3 text-rose-300">
                    <span>Block contact</span>
                    <span>›</span>
                  </div>
                </div>
              </ScreenCard>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
