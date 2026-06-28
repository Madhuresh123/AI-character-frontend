"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";
import type { Character } from "@/types/character.types";
import type { ApiError } from "@/types/api.types";
import type { PaginationMeta } from "@/types/credit.types";
import { CharacterCard } from "./CharacterCard";
import { CharacterSkeletonGrid } from "./CharacterSkeleton";

export interface CharacterGridProps {
  characters: Character[];
  isLoading: boolean;
  error: ApiError | Error | null;
  onRetry: () => void;
  pagination: PaginationMeta | null;
  onPageChange: (page: number) => void;
}

/**
 * Extracts a user-friendly error message from ApiError or standard Error.
 */
function getErrorMessage(error: ApiError | Error): string {
  if ("error" in error && error.error?.message) {
    return error.error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "Failed to load characters. Please try again.";
}

/**
 * CharacterGrid renders a responsive grid of character cards.
 *
 * Handles:
 * - Loading state (skeleton grid)
 * - Error state with retry button
 * - Empty state message
 * - Pagination controls when multiple pages exist
 * - On card click: navigates to chat page with character_id
 *
 * Responsive: single-column below 768px, multi-column grid (≥2 cols) at ≥768px
 */
export function CharacterGrid({
  characters,
  isLoading,
  error,
  onRetry,
  pagination,
  onPageChange,
}: CharacterGridProps) {
  const router = useRouter();

  const handleCardClick = (characterId: string) => {
    // Use startTransition to keep interactions responsive (INP < 200ms).
    // Navigation state updates are non-urgent and shouldn't block the main thread.
    startTransition(() => {
      router.push(`/chat/new/${characterId}`);
    });
  };

  // Loading state
  if (isLoading && characters.length === 0) {
    return <CharacterSkeletonGrid count={8} />;
  }

  // Error state
  if (error) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-4 py-16"
        role="alert"
      >
        <p className="text-center text-muted-foreground">
          {getErrorMessage(error)}
        </p>
        <button
          onClick={onRetry}
          className="min-h-[44px] min-w-[44px] rounded-md bg-primary px-4 py-2 text-sm font-medium text-white transition-all duration-100 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Retry
        </button>
      </div>
    );
  }

  // Empty state
  if (!isLoading && characters.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-16">
        <p className="text-center text-muted-foreground">
          No characters available at the moment.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Character grid - responsive: 2 cols mobile, 3 cols sm, 4 cols lg (matches Figma) */}
      <div
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
        aria-label="Characters"
      >
        {characters.map((character, index) => (
          <CharacterCard
            key={character.id}
            character={character}
            onClick={handleCardClick}
            priority={index < 4}
          />
        ))}
      </div>

      {/* Pagination controls */}
      {pagination && pagination.pages > 1 && (
        <nav
          aria-label="Character pagination"
          className="flex items-center justify-center gap-2"
        >
          <button
            onClick={() => onPageChange(pagination.page - 1)}
            disabled={pagination.page <= 1}
            className="min-h-[44px] min-w-[44px] rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground transition-all duration-100 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            aria-label="Previous page"
          >
            Previous
          </button>
          <span className="text-sm text-muted-foreground" aria-current="page">
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            onClick={() => onPageChange(pagination.page + 1)}
            disabled={pagination.page >= pagination.pages}
            className="min-h-[44px] min-w-[44px] rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground transition-all duration-100 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            aria-label="Next page"
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
