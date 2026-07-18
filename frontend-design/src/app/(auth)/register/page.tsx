'use client';

import { RegisterForm } from '@/components/auth/RegisterForm';

const C = {
  headerColor: "#ffffff",
  paraColor: "#9ca3af",
};

// Character data for blurred background
const CHARS = [
  { id: 1, color: "#818cf8", emoji: "🌙" },
  { id: 2, color: "#fb923c", emoji: "👨‍🍳" },
  { id: 3, color: "#38bdf8", emoji: "💻" },
  { id: 4, color: "#f87171", emoji: "🚀" },
  { id: 5, color: "#34d399", emoji: "🧘" },
  { id: 6, color: "#facc15", emoji: "🎮" },
  { id: 7, color: "#c084fc", emoji: "🐱" },
  { id: 8, color: "#f472b6", emoji: "🎵" },
];

export default function RegisterPage() {
  return (
    <div
      className="flex min-h-screen items-center justify-center p-4 relative overflow-hidden"
      style={{ backgroundColor: 'rgba(0,0,0,0.95)' }}
    >
      {/* Blurred character grid background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="grid grid-cols-4 gap-2 opacity-20 scale-110 blur-sm h-full">
          {CHARS.map((c) => (
            <div
              key={c.id}
              className="rounded-xl h-full min-h-48 flex items-center justify-center text-6xl"
              style={{ background: `radial-gradient(ellipse at 50% 30%, ${c.color}55, #0d0d0d)` }}
            >
              {c.emoji}
            </div>
          ))}
        </div>
      </div>

      {/* Register card */}
      <div
        className="relative w-full max-w-sm rounded-2xl p-8 flex flex-col items-center gap-4 shadow-2xl border"
        style={{ backgroundColor: '#1a1a24', borderColor: 'rgba(255,255,255,0.1)' }}
      >
        {/* Close button */}
        <button
          onClick={() => window.history.back()}
          className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center transition-colors hover:bg-white/15 z-10"
          style={{ color: '#ffffff', backgroundColor: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)' }}
          aria-label="Close"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>

        <div className="text-center mb-2">
          <h2
            className="text-2xl font-bold mb-1"
            style={{ color: C.headerColor, fontFamily: "'DM Serif Display', serif" }}
          >
            Sign Up for Free
          </h2>
          <p className="text-sm" style={{ color: C.paraColor }}>
            1,000,000+ AI companions are waiting for you.
          </p>
        </div>

        <RegisterForm />
      </div>
    </div>
  );
}
