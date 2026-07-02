import React from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../constants.js';

export default function JoinScreen({ onLogin }) {
  const navigate = useNavigate();
  const [username, setUsername] = React.useState('aakash');
  const [error, setError] = React.useState('');
  const [mode, setMode] = React.useState('create');

  const isCreateMode = mode === 'create';

  const handleJoin = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const result = isCreateMode ? await api.createAccount(username) : await api.accessAccount(username);
      if (onLogin) {
        onLogin(result.user, result.token);
      } else {
        localStorage.setItem(AUTH_TOKEN_KEY, result.token);
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(result.user));
      }
      navigate('/');
    } catch (joinError) {
      if (joinError.status === 409 && isCreateMode) {
        setError('Username already exist. Access mode me login karke try karo.');
      } else if (joinError.status === 404 && !isCreateMode) {
        setError('User not found. Create mode me naya username bana sakte ho.');
      } else if (joinError.status === 404 && isCreateMode) {
        setError('Server could not create the account. Please try again.');
      } else {
        setError(joinError.message || 'Could not join');
      }
    }
  };

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-base-950 px-4 text-white lg:px-8">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(109,95,243,0.24),_transparent_36%),radial-gradient(circle_at_bottom,_rgba(34,197,94,0.12),_transparent_30%)]" />
      <div className="relative z-10 w-full max-w-md rounded-[32px] border border-white/10 bg-white/5 p-6 shadow-glass backdrop-blur-md lg:max-w-lg lg:p-8">
        <p className="text-[11px] uppercase tracking-[0.3em] text-slate-500">Join chat</p>
        <h1 className="mt-2 text-3xl font-semibold">{isCreateMode ? 'Create account' : 'Access account'}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          {isCreateMode
            ? 'Enter a new username. If it already exists, you will be asked to switch to access mode.'
            : 'Enter your existing username to access the account that was already created.'}
        </p>

        <div className="mt-5 grid grid-cols-2 rounded-2xl border border-white/10 bg-white/5 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('create');
              setError('');
            }}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
              isCreateMode ? 'bg-brand-gradient text-white shadow-glass' : 'text-slate-300 hover:bg-white/5'
            }`}
          >
            Create
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('access');
              setError('');
            }}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
              !isCreateMode ? 'bg-brand-gradient text-white shadow-glass' : 'text-slate-300 hover:bg-white/5'
            }`}
          >
            Access
          </button>
        </div>

        <form className="mt-6 space-y-4" onSubmit={handleJoin}>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none placeholder:text-slate-500"
            placeholder="username"
          />
          <button type="submit" className="w-full rounded-2xl bg-brand-gradient px-4 py-3 font-medium text-white shadow-glass">
            {isCreateMode ? 'Create account' : 'Access account'}
          </button>
          {error && <p className="text-sm text-rose-300">{error}</p>}
        </form>
      </div>
    </div>
  );
}