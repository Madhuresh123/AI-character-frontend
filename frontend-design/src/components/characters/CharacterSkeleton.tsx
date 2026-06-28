"use client";

/**
 * Skeleton placeholder matching the Figma character card design.
 * Uses the same 3:4 aspect ratio cover + content section.
 */
export function CharacterSkeleton() {
  return (
    <div
      className="flex flex-col rounded-2xl overflow-hidden border animate-pulse"
      style={{ backgroundColor: "#1a1a1a", borderColor: "rgba(255,255,255,0.07)" }}
    >
      {/* Cover area - matches 3:4 aspect ratio */}
      <div className="relative w-full" style={{ aspectRatio: "3/4" }}>
        <div
          className="absolute inset-0"
          style={{ background: "radial-gradient(ellipse at 60% 25%, rgba(128,128,128,0.15) 0%, rgba(128,128,128,0.05) 55%, #0d0d0d 100%)" }}
        />
        {/* Centered pill skeleton */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="w-16 h-16 rounded-2xl"
            style={{ backgroundColor: "rgba(255,255,255,0.08)" }}
          />
        </div>
        {/* Bottom gradient */}
        <div
          className="absolute bottom-0 left-0 right-0"
          style={{ height: "55%", background: "linear-gradient(to top, #1a1a1a 0%, transparent 100%)" }}
        />
        {/* Name skeleton */}
        <div className="absolute bottom-0 left-0 right-0 px-3 pb-2.5">
          <div className="h-4 w-20 rounded" style={{ backgroundColor: "rgba(255,255,255,0.1)" }} />
          <div className="h-2.5 w-14 rounded mt-1.5" style={{ backgroundColor: "rgba(255,255,255,0.06)" }} />
        </div>
      </div>

      {/* Content section */}
      <div className="px-3 pt-2.5 pb-3 flex flex-col gap-2">
        <div className="h-3 w-full rounded" style={{ backgroundColor: "rgba(255,255,255,0.06)" }} />
        <div className="h-3 w-3/4 rounded" style={{ backgroundColor: "rgba(255,255,255,0.06)" }} />
        <div className="flex gap-1 mt-1">
          <div className="h-4 w-10 rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.06)" }} />
          <div className="h-4 w-8 rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.06)" }} />
        </div>
      </div>
    </div>
  );
}

/**
 * Grid of skeleton cards matching the CharacterGrid layout.
 */
export function CharacterSkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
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
