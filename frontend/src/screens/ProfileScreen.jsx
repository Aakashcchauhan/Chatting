import React from 'react';
import { Link } from 'react-router-dom';
import { Avatar, ScreenCard, SectionShell } from '../components/shared-ui.jsx';

export default function ProfileScreen() {
  return (
    <SectionShell title="Profile" eyebrow="Account">
      <div className="space-y-4 pb-24">
        <ScreenCard>
          <div className="flex items-center gap-4">
            <Avatar src="https://i.pravatar.cc/150?img=5" alt="You" size="lg" status fallback="Y" />
            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold text-white">You</p>
              <p className="text-sm text-slate-400">Design lead · Available for chat</p>
            </div>
          </div>
        </ScreenCard>

        <ScreenCard>
          <div className="space-y-4">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Bio</p>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                Building polished chat experiences with presence, read receipts, and a clean mobile-first workflow.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm text-slate-300">
              <div className="rounded-2xl bg-white/5 px-4 py-3">
                <p className="text-slate-500">Messages</p>
                <p className="mt-1 text-lg font-semibold text-white">128</p>
              </div>
              <div className="rounded-2xl bg-white/5 px-4 py-3">
                <p className="text-slate-500">Active chats</p>
                <p className="mt-1 text-lg font-semibold text-white">12</p>
              </div>
            </div>
          </div>
        </ScreenCard>

        <Link to="/settings" className="block rounded-2xl bg-brand-gradient px-5 py-4 text-center font-medium text-white shadow-glass">
          Open settings
        </Link>
      </div>
    </SectionShell>
  );
}