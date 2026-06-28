"use client";

import { useState, startTransition } from "react";
import { Bookmark, MessageSquare, Star } from "lucide-react";
import type { Character } from "@/types/character.types";

/**
 * Truncates a description to the specified max length with an ellipsis.
 */
export function truncateDescription(
  description: string,
  maxLength: number = 120
): string {
  if (description.length <= maxLength) return description;
  return description.slice(0, maxLength) + "\u2026";
}

// Design tokens matching the original Figma prototype
const C = {
  primary: "#ec4899",
  primaryHover: "#db2777",
  headerColor: "#ffffff",
  paraColor: "#9ca3af",
  gradient: "linear-gradient(to right, #c084fc, #ec4899)",
};

// Default character colors for visual variety when no color is provided
const CHARACTER_COLORS = [
  "#818cf8", "#fb923c", "#38bdf8", "#f87171", "#34d399",
  "#facc15", "#c084fc", "#f472b6", "#22d3ee", "#a78bfa",
  "#fb7185", "#f97316", "#4ade80",
];

// Default emojis for characters
const CHARACTER_EMOJIS = [
  "🌙", "👨‍🍳", "💻", "🚀", "🧘", "🎮", "🐱", "🎵", "🌍", "✍️", "💪", "🐉", "🌿",
];

function getCharacterColor(id: string): string {
  const hash = id.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return CHARACTER_COLORS[hash % CHARACTER_COLORS.length];
}

function getCharacterEmoji(id: string, name: string): string {
  const hash = (id + name).split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return CHARACTER_EMOJIS[hash % CHARACTER_EMOJIS.length];
}

export interface CharacterCardProps {
  character: Character;
  onClick: (characterId: string) => void;
  priority?: boolean;
}

/**
 * Character card matching the original Figma prototype design:
 * - 3:4 aspect ratio cover with radial gradient
 * - Mesh grid overlay
 * - Large faded emoji background
 * - Centered emoji pill
 * - Role badge top-left
 * - Bookmark button top-right
 * - Bottom gradient fade with name
 * - Description and tags below
 */
export function CharacterCard({ character, onClick }: CharacterCardProps) {
  const [saved, setSaved] = useState(false);
  const [imgError, setImgError] = useState(false);
  const color = getCharacterColor(character.id);
  const emoji = getCharacterEmoji(character.id, character.name);

  // Try to load profile picture from /AI characters profile picture/{name}.png
  const profilePicUrl = `/AI characters profile picture/${character.name}.png`;

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => {
        startTransition(() => onClick(character.id));
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          startTransition(() => onClick(character.id));
        }
      }}
      className="group relative flex flex-col rounded-2xl overflow-hidden cursor-pointer transition-all duration-200 border"
      style={{ backgroundColor: "#1a1a1a", borderColor: "rgba(255,255,255,0.07)" }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = color + "66")}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)")}
      aria-label={`Chat with ${character.name}`}
    >
      {/* Cover */}
      <div className="relative w-full" style={{ aspectRatio: "3/4" }}>
        {/* Radial gradient background using character color */}
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse at 60% 25%, ${color}55 0%, ${color}11 55%, #0d0d0d 100%)`,
            backgroundColor: "#111",
          }}
        />
        {/* Mesh grid lines */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `repeating-linear-gradient(0deg,transparent,transparent 28px,${color}33 28px,${color}33 29px),repeating-linear-gradient(90deg,transparent,transparent 28px,${color}33 28px,${color}33 29px)`,
          }}
        />
        {/* Big faded emoji */}
        <div className="absolute inset-0 flex items-center justify-center select-none pointer-events-none">
          <span style={{ fontSize: 90, opacity: 0.12, lineHeight: 1 }}>{emoji}</span>
        </div>
        {/* Centered profile pic or emoji pill */}
        <div className="absolute inset-0 flex items-center justify-center">
          {!imgError ? (
            <img
              src={profilePicUrl}
              alt={character.name}
              className="absolute inset-0 w-full h-full object-cover"
              onError={() => setImgError(true)}
            />
          ) : (
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-lg"
              style={{ backgroundColor: color + "28", border: `1.5px solid ${color}55` }}
            >
              {emoji}
            </div>
          )}
        </div>
        {/* Role badge top-left */}
        <span
          className="absolute top-2.5 left-2.5 text-[9px] font-bold tracking-widest uppercase px-2 py-0.5 rounded-full"
          style={{ backgroundColor: color + "28", color: color, border: `1px solid ${color}44` }}
        >
          {character.name.split(' ').pop()}
        </span>
        {/* Bookmark button top-right */}
        <button
          onClick={(e) => { e.stopPropagation(); setSaved(!saved); }}
          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full flex items-center justify-center transition-all min-h-[44px] min-w-[44px]"
          style={{
            backgroundColor: saved ? "rgba(236,72,153,0.25)" : "rgba(0,0,0,0.45)",
            backdropFilter: "blur(4px)",
            color: saved ? C.primary : "#fff",
            border: saved ? `1px solid ${C.primary}55` : "1px solid rgba(255,255,255,0.15)",
          }}
          aria-label={saved ? `Remove ${character.name} from saved` : `Save ${character.name}`}
        >
          <Bookmark size={12} fill={saved ? "currentColor" : "none"} />
        </button>
        {/* Bottom gradient fade */}
        <div
          className="absolute bottom-0 left-0 right-0"
          style={{ height: "55%", background: "linear-gradient(to top, #1a1a1a 0%, transparent 100%)" }}
        />
        {/* Name overlay at bottom */}
        <div className="absolute bottom-0 left-0 right-0 px-3 pb-2.5">
          <p className="text-sm font-bold leading-tight" style={{ color: C.headerColor }}>{character.name}</p>
          <p className="text-[10px] mt-0.5 truncate" style={{ color: C.paraColor }}>
            {character.description.split(' ').slice(1, 3).join(' ')}
          </p>
        </div>
      </div>

      {/* Content below cover */}
      <div className="px-3 pt-2.5 pb-3 flex flex-col gap-2">
        {/* Description */}
        <p className="text-[11px] leading-relaxed line-clamp-2" style={{ color: C.paraColor }}>
          {truncateDescription(character.description)}
        </p>
        {/* Tags */}
        <div className="flex flex-wrap gap-1">
          <span
            className="text-[10px] font-medium px-2 py-0.5 rounded-full"
            style={{ backgroundColor: color + "22", color: color, border: `1px solid ${color}44` }}
          >
            Chat
          </span>
          <span
            className="text-[10px] font-medium px-2 py-0.5 rounded-full"
            style={{ background: "rgba(236,72,153,0.12)", color: C.primary, border: "1px solid rgba(236,72,153,0.25)" }}
          >
            AI
          </span>
        </div>
        {/* Stats */}
        <div className="flex items-center gap-3 pt-0.5">
          <span className="flex items-center gap-1 text-[11px]" style={{ color: C.paraColor }}>
            <MessageSquare size={11} />
            New
          </span>
          <span className="flex items-center gap-1 text-[11px]" style={{ color: C.paraColor }}>
            <Star size={11} style={{ color: "#f59e0b" }} fill="#f59e0b" />
            4.8
          </span>
        </div>
      </div>
    </article>
  );
}
