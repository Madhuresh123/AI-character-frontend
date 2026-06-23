"use client";

import { Skeleton } from "@/components/ui/skeleton";

/**
 * Skeleton placeholder for a single character card.
 * Matches the layout of CharacterCard for consistent loading UI.
 */
export function CharacterSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-border bg-card">
      <Skeleton className="aspect-square w-full" />
      <div className="flex flex-col gap-2 p-4">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}

/**
 * Grid of skeleton cards for loading state.
 * Displays a configurable number of placeholder cards.
 */
export function CharacterSkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 gap-4 transition-all duration-100 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      aria-label="Loading characters"
      aria-busy="true"
      role="status"
    >
      {Array.from({ length: count }, (_, i) => (
        <CharacterSkeleton key={i} />
      ))}
      <span className="sr-only">Loading characters...</span>
    </div>
  );
}
