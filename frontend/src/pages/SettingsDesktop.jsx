import React, { useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { ScreenCard } from '../components/shared-ui.jsx';

function ToggleSwitch({ enabled, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={() => onChange(!enabled)}
      className={`relative h-7 w-12 rounded-full transition-colors ${enabled ? 'bg-brand' : 'bg-white/10'}`}
    >
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-transform ${enabled ? 'left-6' : 'left-1'}`} />
    </button>
  );
}

function ToggleRow({ title, description, enabled, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl bg-white/5 px-4 py-3">
      <div>
        <p className="font-medium text-white">{title}</p>
        {description && <p className="text-sm text-slate-400">{description}</p>}
      </div>
      <ToggleSwitch enabled={enabled} onChange={onChange} />
    </div>
  );
}

const ACCENT_COLORS = ['#C3C7FF', '#67E8F9', '#A78BFA', '#FDBA74', '#86EFAC'];

export default function SettingsDesktop({ onLogout }) {
  const { me } = useOutletContext();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('General');
  const [theme, setTheme] = useState('Midnight');
  const [accent, setAccent] = useState(ACCENT_COLORS[0]);
  const [glassIntensity, setGlassIntensity] = useState(60);
  const [desktopPush, setDesktopPush] = useState(true);
  const [soundEffects, setSoundEffects] = useState(false);
  const [messagePreview, setMessagePreview] = useState(true);

  const handleLogout = () => {
    if (onLogout) onLogout();
    navigate('/join', { replace: true });
  };

  const tabs = ['General', 'Privacy', 'Devices'];

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="shrink-0 border-b border-white/5 px-8 py-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-slate-500">Lumina Chat</p>
            <h1 className="mt-1 text-3xl font-semibold text-white">Settings</h1>
          </div>
          <div className="flex gap-2">
            <button type="button" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-slate-300 hover:bg-white/10">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              </svg>
            </button>
            <button type="button" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-slate-300 hover:bg-white/10">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
                <path d="m21 21-4.3-4.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        <div className="mt-6 flex gap-6">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`pb-2 text-sm font-medium transition-colors ${
                activeTab === tab ? 'border-b-2 border-brand-light text-white' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-8 py-6 scroll-thin">
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <ScreenCard className="xl:col-span-2">
            <div className="mb-5 flex items-center gap-2">
              <span className="text-lg">🎨</span>
              <h2 className="text-lg font-semibold text-white">Appearance</h2>
            </div>

            <p className="mb-3 text-sm text-slate-400">Interface theme</p>
            <div className="mb-6 grid grid-cols-2 gap-3">
              {['Midnight', 'Prism'].map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setTheme(option)}
                  className={`rounded-2xl border px-4 py-5 text-left transition-colors ${
                    theme === option ? 'border-brand-light bg-brand/10' : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <p className="font-medium text-white">{option}</p>
                  <p className="mt-1 text-xs text-slate-400">{option === 'Midnight' ? 'Dark' : 'Light'}</p>
                  {theme === option && <span className="mt-2 inline-block text-xs text-brand-light">✓ Selected</span>}
                </button>
              ))}
            </div>

            <p className="mb-3 text-sm text-slate-400">Accent color</p>
            <div className="mb-6 flex gap-3">
              {ACCENT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setAccent(color)}
                  className={`h-9 w-9 rounded-full transition-transform hover:scale-110 ${accent === color ? 'ring-2 ring-white ring-offset-2 ring-offset-base-900' : ''}`}
                  style={{ backgroundColor: color }}
                  aria-label={`Accent ${color}`}
                />
              ))}
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-medium text-white">Glassmorphism intensity</p>
                <p className="text-sm text-slate-400">Adjust panel blur and transparency</p>
              </div>
              <span className="text-sm text-slate-300">{glassIntensity}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={glassIntensity}
              onChange={(e) => setGlassIntensity(Number(e.target.value))}
              className="mt-3 w-full accent-brand"
            />
          </ScreenCard>

          <ScreenCard>
            <div className="mb-5 flex items-center gap-2">
              <span className="text-lg">🔔</span>
              <h2 className="text-lg font-semibold text-white">Notifications</h2>
            </div>
            <div className="space-y-3">
              <ToggleRow title="Desktop push" enabled={desktopPush} onChange={setDesktopPush} />
              <ToggleRow title="Sound effects" enabled={soundEffects} onChange={setSoundEffects} />
              <ToggleRow title="Message preview" enabled={messagePreview} onChange={setMessagePreview} />
            </div>
            <button type="button" className="mt-4 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200 hover:bg-white/10">
              Advanced preferences
            </button>
          </ScreenCard>

          <ScreenCard>
            <div className="mb-5 flex items-center gap-2">
              <span className="text-lg">👤</span>
              <h2 className="text-lg font-semibold text-white">Account</h2>
            </div>
            <div className="space-y-4 text-sm">
              <div>
                <p className="text-slate-500">Email address</p>
                <p className="mt-1 text-white">{me?.email || `${me?.username || 'user'}@lumina.chat`}</p>
              </div>
              <div>
                <p className="text-slate-500">Plan</p>
                <p className="mt-1 flex items-center gap-2 text-white">
                  Lumina Pro
                  <span className="rounded-full bg-brand/20 px-2 py-0.5 text-[10px] uppercase tracking-wider text-brand-light">Annual</span>
                </p>
              </div>
              <button type="button" className="flex w-full items-center justify-between rounded-xl bg-white/5 px-4 py-3 text-slate-200 hover:bg-white/10">
                Change password <span>›</span>
              </button>
              <button type="button" className="flex w-full items-center justify-between rounded-xl bg-white/5 px-4 py-3 text-slate-200 hover:bg-white/10">
                Two-factor auth <span className="rounded-full bg-online/20 px-2 py-0.5 text-[10px] text-online">Active</span>
              </button>
              <button type="button" onClick={handleLogout} className="flex w-full items-center justify-between rounded-xl bg-rose-500/10 px-4 py-3 text-rose-300 hover:bg-rose-500/15">
                Sign out
              </button>
            </div>
          </ScreenCard>

          <ScreenCard>
            <div className="mb-5 flex items-center gap-2">
              <span className="text-lg">💾</span>
              <h2 className="text-lg font-semibold text-white">Storage</h2>
            </div>
            <div className="mb-2 flex h-3 overflow-hidden rounded-full bg-white/10">
              <div className="w-[55%] bg-cyan-400" />
              <div className="w-[35%] bg-brand-light" />
            </div>
            <div className="mb-4 flex justify-between text-xs text-slate-400">
              <span>Media (4.2 GB)</span>
              <span>Chats (2.8 GB)</span>
            </div>
            <button type="button" className="w-full rounded-2xl bg-brand-gradient px-4 py-3 text-sm font-medium text-white shadow-glass">
              Optimize database
            </button>
          </ScreenCard>

          <ScreenCard>
            <div className="mb-5 flex items-center gap-2">
              <span className="text-lg">🔗</span>
              <h2 className="text-lg font-semibold text-white">Integrations</h2>
            </div>
            <div className="space-y-3">
              {[
                { name: 'DiscordSync', status: 'Connected' },
                { name: 'CloudBackup', status: 'Last sync 2h ago' },
              ].map((item) => (
                <div key={item.name} className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3">
                  <div>
                    <p className="font-medium text-white">{item.name}</p>
                    <p className="text-xs text-slate-400">{item.status}</p>
                  </div>
                  <span className="text-slate-500">↗</span>
                </div>
              ))}
            </div>
          </ScreenCard>
        </div>
      </div>

      <footer className="flex shrink-0 items-center justify-between border-t border-white/5 px-8 py-4">
        <p className="text-xs text-slate-500">Lumina Desktop Build v2.4.0-alpha · Settings are stored locally</p>
        <div className="flex gap-3">
          <button type="button" className="rounded-full border border-white/10 px-5 py-2.5 text-sm text-slate-300 hover:bg-white/5">
            Cancel changes
          </button>
          <button type="button" className="rounded-full bg-brand-gradient px-5 py-2.5 text-sm font-medium text-white shadow-glass">
            Save all settings
          </button>
        </div>
      </footer>
    </div>
  );
}
