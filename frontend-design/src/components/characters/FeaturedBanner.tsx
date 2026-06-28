'use client';

import { Star, ArrowUpRight } from 'lucide-react';

const C = {
  headerColor: "#ffffff",
  paraColor: "#9ca3af",
  gradient: "linear-gradient(to right, #c084fc, #ec4899)",
};

/**
 * Featured banner matching the Figma design exactly:
 * - Dark card with subtle gradient glows
 * - Left: MJ-style icon pill + "Aether AI" title + description
 * - Right: star rating + saves count + "Explore" button
 */
export function FeaturedBanner() {
  return (
    <div
      className="relative mb-7 rounded-2xl overflow-hidden border p-4 lg:p-6 hidden sm:flex items-center gap-6"
      style={{ backgroundColor: "#1e1e1e", borderColor: "rgba(255,255,255,0.08)" }}
    >
      {/* Subtle gradient glows */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at 10% 50%, rgba(236,72,153,0.1) 0%, transparent 55%), radial-gradient(ellipse at 80% 50%, rgba(192,132,252,0.08) 0%, transparent 55%)",
        }}
      />

      {/* Left: Icon + text */}
      <div className="relative flex items-center gap-5 flex-1 min-w-0">
        <div
          className="w-14 h-14 rounded-xl flex items-center justify-center text-sm font-mono font-bold shrink-0"
          style={{ backgroundColor: "rgba(168,85,247,0.22)", color: "#a855f7" }}
        >
          MJ
        </div>
        <div className="min-w-0">
          <h2
            className="text-xl font-semibold"
            style={{ fontFamily: "'DM Serif Display', serif", color: C.headerColor }}
          >
            Aether AI
          </h2>
          <p className="text-sm mt-0.5 truncate" style={{ color: C.paraColor }}>
            Create stunning, photorealistic and artistic images from natural language descriptions.
          </p>
        </div>
      </div>

      {/* Right: Rating + Explore button */}
      <div className="relative flex items-center gap-3 shrink-0">
        <div className="text-right">
          <div className="flex items-center gap-1 justify-end text-sm mb-0.5" style={{ color: "#f59e0b" }}>
            <Star size={13} fill="currentColor" />
            <span className="font-mono font-medium">4.9</span>
          </div>
          <p className="text-xs font-mono" style={{ color: C.paraColor }}>18.4k saves</p>
        </div>
        <button
          className="flex items-center gap-1.5 px-4 py-2 text-white text-sm rounded-lg transition-opacity hover:opacity-90 font-medium"
          style={{ background: C.gradient }}
        >
          Explore <ArrowUpRight size={13} />
        </button>
      </div>
    </div>
  );
}
