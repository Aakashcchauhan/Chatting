import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ScreenCard, SectionShell } from '../components/shared-ui.jsx';

function ToggleRow({ title, description, enabled }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl bg-white/5 px-4 py-3">
      <div>
        <p className="font-medium text-white">{title}</p>
        <p className="text-sm text-slate-400">{description}</p>
      </div>
      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${enabled ? 'bg-online/20 text-online' : 'bg-white/10 text-slate-400'}`}>
        {enabled ? 'On' : 'Off'}
      </span>
    </div>
  );
}

export default function SettingsScreen({ onLogout }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    if (onLogout) onLogout();
    navigate('/join', { replace: true });
  };

  return (
    <SectionShell title="Settings" eyebrow="Preferences">
      <div className="space-y-4 pb-24">
        <ScreenCard>
          <div className="space-y-3">
            <ToggleRow title="Read receipts" description="Show when your messages have been seen." enabled />
            <ToggleRow title="Typing indicators" description="Display live typing status in chats." enabled />
            <ToggleRow title="Sound alerts" description="Play a short sound on new messages." enabled={false} />
            <ToggleRow title="Camera uploads" description="Allow image and photo attachments." enabled />
          </div>
        </ScreenCard>

        <ScreenCard>
          <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Appearance</p>
          <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
            <div className="rounded-2xl bg-brand-gradient px-4 py-4 text-center font-medium text-white shadow-glass">Midnight</div>
            <div className="rounded-2xl bg-white/5 px-4 py-4 text-center text-slate-300">Aurora</div>
            <div className="rounded-2xl bg-white/5 px-4 py-4 text-center text-slate-300">Mono</div>
          </div>
        </ScreenCard>

        <button type="button" onClick={handleLogout} className="block w-full rounded-2xl border border-white/10 px-5 py-4 text-center text-slate-200 hover:bg-white/5">
          Sign out
        </button>
      </div>
    </SectionShell>
  );
}