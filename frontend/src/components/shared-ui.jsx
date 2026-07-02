import React from 'react';

export function Avatar({ src, alt, size = 'md', status = null, fallback }) {
  const sizes = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-11 w-11 text-sm',
    lg: 'h-16 w-16 text-base',
  };

  return (
    <div className={`relative shrink-0 ${sizes[size] || sizes.md}`}>
      <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white/10 text-slate-200 ring-1 ring-white/10">
        {src ? <img src={src} alt={alt} className="h-full w-full object-cover" /> : <span className="font-semibold">{fallback || alt?.slice(0, 1)}</span>}
      </div>
      {status && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-base-950 bg-online" />}
    </div>
  );
}

export function Timestamp({ value }) {
  return <span className="text-[11px] text-slate-500">{value}</span>;
}

export function ReadReceipt({ variant = 'double' }) {
  if (variant === 'single') {
    return (
      <svg width="14" height="10" viewBox="0 0 16 10" fill="none" aria-hidden="true">
        <path d="M1 5l3 3 6-7" stroke="#7C6FF0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  return (
    <svg width="14" height="10" viewBox="0 0 16 10" fill="none" aria-hidden="true">
      <path d="M1 5l3 3 6-7" stroke="#7C6FF0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 5l3 3 6-7" stroke="#7C6FF0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 rounded-2xl rounded-tl-md bg-bubble-in px-4 py-3">
      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-400" style={{ animationDelay: '0s' }} />
      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-400" style={{ animationDelay: '0.15s' }} />
      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-400" style={{ animationDelay: '0.3s' }} />
    </div>
  );
}

export function MessageBubble({ mine, image, text, time, read = true }) {
  return (
    <div className={`mb-3 flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[78%] flex-col ${mine ? 'items-end' : 'items-start'}`}>
        {image && (
          <div className={`mb-1 overflow-hidden rounded-2xl ${mine ? 'rounded-tr-md' : 'rounded-tl-md'}`}>
            <img src={image} alt="attachment" className="max-h-64 w-full object-cover" />
          </div>
        )}
        {text && (
          <div
            className={`rounded-2xl px-4 py-2.5 text-[15px] leading-snug ${
              mine ? 'rounded-tr-md bg-brand-gradient text-white' : 'rounded-tl-md bg-bubble-in text-slate-100'
            }`}
          >
            {text}
          </div>
        )}
        <div className="mt-1 flex items-center gap-1 px-1">
          <Timestamp value={time} />
          {mine && (read ? <ReadReceipt /> : <ReadReceipt variant="single" />)}
        </div>
      </div>
    </div>
  );
}

export function SectionShell({ title, eyebrow, children, actions = null }) {
  return (
    <section className="h-full overflow-y-auto px-4 py-5 scroll-thin">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          {eyebrow && <p className="text-[11px] uppercase tracking-[0.28em] text-slate-500">{eyebrow}</p>}
          <h2 className="text-2xl font-semibold text-white">{title}</h2>
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center rounded-[28px] border border-white/10 bg-white/5 px-6 py-10 text-center text-slate-300 shadow-glass">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-2xl">💬</div>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingSkeleton({ rows = 4 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-3 rounded-2xl border border-white/5 bg-white/5 px-3 py-3">
          <div className="h-12 w-12 animate-pulse rounded-full bg-white/10" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-2/5 animate-pulse rounded-full bg-white/10" />
            <div className="h-3 w-4/5 animate-pulse rounded-full bg-white/10" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErrorScreen({ title = 'Something went wrong', description = 'The content could not be loaded right now.', onRetry }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center rounded-[28px] border border-rose-500/20 bg-rose-500/10 px-6 py-10 text-center text-slate-200">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/20 text-2xl text-rose-200">!</div>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-300">{description}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-5 rounded-full bg-brand-gradient px-5 py-2.5 text-sm font-medium text-white shadow-glass">
          Try again
        </button>
      )}
    </div>
  );
}

export function IconButton({ label, children, onClick, active = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
        active ? 'bg-brand-gradient text-white shadow-glass' : 'bg-white/5 text-slate-300 hover:bg-white/10'
      }`}
    >
      {children}
    </button>
  );
}

export function ScreenCard({ children, className = '' }) {
  return <div className={`rounded-[28px] border border-white/10 bg-white/5 p-5 shadow-glass ${className}`}>{children}</div>;
}