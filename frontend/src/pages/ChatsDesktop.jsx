import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ChatList from '../components/ChatList.jsx';
import ChatDetail from '../components/ChatDetail.jsx';

function ChatPlaceholder() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center border-l border-white/5 bg-base-950/40 px-8 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/5 text-3xl">💬</div>
      <h2 className="text-xl font-semibold text-white">Lumina Chat</h2>
      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">
        Select a conversation from the list to start messaging, or send a friend request to connect with someone new.
      </p>
    </div>
  );
}

export default function ChatsDesktop() {
  const { conversationId } = useParams();
  const navigate = useNavigate();

  return (
    <div className="flex h-full min-h-0 overflow-hidden">
      <div className="flex w-[min(380px,34vw)] shrink-0 flex-col border-r border-white/5 bg-base-950/60 backdrop-blur-sm">
        <ChatList
          variant="desktop"
          selectedConversationId={conversationId}
          onSelectConversation={(id) => navigate(`/chat/${id}`)}
        />
      </div>
      {conversationId ? (
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <ChatDetail variant="desktop" conversationId={conversationId} />
        </div>
      ) : (
        <ChatPlaceholder />
      )}
    </div>
  );
}
