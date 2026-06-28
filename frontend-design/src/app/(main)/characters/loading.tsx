import { CharacterSkeletonGrid } from '@/components/characters/CharacterSkeleton';

/**
 * Loading UI for the characters route.
 * Displays a skeleton grid matching the CharacterGrid layout.
 * Uses exact same dimensions/spacing as the actual page to prevent CLS.
 *
 * Next.js App Router automatically shows this while the page is loading.
 */
export default function CharactersLoading() {
  return (
    <section className="mx-auto min-h-content max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header skeleton: matches h1 (text-2xl = ~32px line-height) + p (text-sm = ~20px) */}
      <div className="mb-6">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" aria-hidden="true" />
        <div className="mt-2 h-5 w-72 animate-pulse rounded bg-muted" aria-hidden="true" />
      </div>
      <CharacterSkeletonGrid count={8} />
    </section>
  );
}
