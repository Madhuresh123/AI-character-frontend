'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useCharactersQuery } from '@/queries/useCharactersQuery';
import { CharacterGrid } from '@/components/characters/CharacterGrid';

/**
 * Characters page — displays the character catalog with pagination.
 *
 * - Reads `page` from URL search params (defaults to 1)
 * - Uses useCharactersQuery hook for data fetching with React Query
 * - On page change: updates URL query params via router.push
 * - On card click: navigates to /chat/new/{characterId} to start a new chat
 *
 * Requirements: 9.1, 9.8, 16.1
 */
export default function CharactersPage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const currentPage = Number(searchParams.get('page')) || 1;
  const pageSize = 20;

  const { data, isLoading, error, refetch } = useCharactersQuery(currentPage, pageSize);

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (page === 1) {
      params.delete('page');
    } else {
      params.set('page', String(page));
    }
    const query = params.toString();
    router.push(query ? `/characters?${query}` : '/characters');
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Characters</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Browse AI characters and start a conversation
        </p>
      </header>

      <CharacterGrid
        characters={data?.items ?? []}
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        pagination={
          data
            ? {
                page: data.page,
                pages: data.pages,
                total: data.total,
                page_size: data.page_size,
              }
            : null
        }
        onPageChange={handlePageChange}
      />
    </section>
  );
}
