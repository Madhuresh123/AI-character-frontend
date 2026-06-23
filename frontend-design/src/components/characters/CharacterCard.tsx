"use client";

import Image from "next/image";
import { useState } from "react";
import type { Character } from "@/types/character.types";

/**
 * Truncates a description to the specified max length with an ellipsis.
 * Returns the full string if its length is 120 characters or fewer,
 * or truncates to exactly 120 characters followed by "…" if longer.
 */
export function truncateDescription(
  description: string,
  maxLength: number = 120
): string {
  if (description.length <= maxLength) return description;
  return description.slice(0, maxLength) + "\u2026";
}

export interface CharacterCardProps {
  character: Character;
  onClick: (characterId: string) => void;
}

/**
 * Individual character card displaying avatar, name, and truncated description.
 *
 * - Truncates description to 120 characters + ellipsis if longer
 * - Shows fallback placeholder on avatar load failure
 * - Accessible: alt text uses character name, keyboard operable
 * - Minimum 44x44px touch target on mobile
 */
export function CharacterCard({ character, onClick }: CharacterCardProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onClick(character.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick(character.id);
        }
      }}
      className="group flex min-h-[44px] min-w-[44px] cursor-pointer flex-col overflow-hidden rounded-lg border border-border bg-card transition-all duration-100 hover:border-primary/50 hover:bg-card/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      aria-label={`Chat with ${character.name}`}
    >
      <div className="relative aspect-square w-full overflow-hidden bg-muted">
        {imgError ? (
          <div
            className="flex h-full w-full items-center justify-center bg-muted text-muted-foreground"
            aria-hidden="true"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M20 21a8 8 0 0 0-16 0" />
            </svg>
          </div>
        ) : (
          <Image
            src={character.avatar_url}
            alt={character.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform group-hover:scale-105"
            onError={() => setImgError(true)}
          />
        )}
      </div>
      <div className="flex flex-col gap-1 p-4">
        <h3 className="text-sm font-semibold text-foreground">
          {character.name}
        </h3>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {truncateDescription(character.description)}
        </p>
      </div>
    </article>
  );
}
