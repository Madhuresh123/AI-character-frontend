import { CharacterSkeletonGrid } from '@/components/characters/CharacterSkeleton';

/**
 * Loading UI for the characters route.
 * Displays a skeleton grid matching the CharacterGrid layout.
 *
 * Next.js App Router automatically shows this while the page is loading.
 */
export default function CharactersLoading() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="mt-2 h-4 w-72 animate-pulse rounded bg-muted" />
      </div>
      <CharacterSkeletonGrid count={8} />
    </section>
  );
}
