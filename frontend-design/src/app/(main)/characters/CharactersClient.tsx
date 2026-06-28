'use client';

import { useRef, useCallback, useEffect } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { queryKeys } from '@/queries/queryKeys';
import { getCharacters } from '@/services/character.service';
import { CHARACTERS_STALE_TIME } from '@/queries/QueryProvider';
import { CharacterGrid } from '@/components/characters/CharacterGrid';
import { CharacterSkeletonGrid } from '@/components/characters/CharacterSkeleton';
import type { Character } from '@/types/character.types';
import type { PaginationMeta } from '@/types/credit.types';
import type { PaginatedResponse } from '@/types/api.types';

interface CharactersClientProps {
  initialCharacters: Character[] | null;
  initialPagination: PaginationMeta | null;
}

/**
 * Client-side infinite scroll wrapper for the Characters page.
 * Loads more characters as the user scrolls to the bottom.
 */
export function CharactersClient({
  initialCharacters,
  initialPagination,
}: CharactersClientProps) {
  const pageSize = 20;
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Build initialData for page 1
  const initialData = initialCharacters && initialPagination
    ? {
        pages: [{
          items: initialCharacters,
          page: initialPagination.page,
          pages: initialPagination.pages,
          total: initialPagination.total,
          page_size: initialPagination.page_size,
        }],
        pageParams: [1],
      }
    : undefined;

  const {
    data,
    isLoading,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: [...queryKeys.characters.all, 'infinite'],
    queryFn: ({ pageParam = 1 }) => getCharacters(pageParam, pageSize),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      if (lastPage.page < lastPage.pages) {
        return lastPage.page + 1;
      }
      return undefined;
    },
    initialData,
    initialDataUpdatedAt: Date.now(),
    staleTime: CHARACTERS_STALE_TIME,
  });

  // Intersection Observer for infinite scroll
  const lastCardRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (isFetchingNextPage) return;

      if (observerRef.current) {
        observerRef.current.disconnect();
      }

      observerRef.current = new IntersectionObserver((entries) => {
        if (entries[0]?.isIntersecting && hasNextPage) {
          fetchNextPage();
        }
      }, { threshold: 0.1 });

      if (node) {
        observerRef.current.observe(node);
      }
    },
    [isFetchingNextPage, hasNextPage, fetchNextPage]
  );

  // Flatten all pages into a single character array
  const characters = data?.pages.flatMap((page) => page.items) ?? initialCharacters ?? [];
  const totalCount = data?.pages[0]?.total ?? initialPagination?.total ?? 0;

  return (
    <div>
      <CharacterGrid
        characters={characters}
        isLoading={isLoading && characters.length === 0}
        error={error}
        onRetry={() => refetch()}
        pagination={null}
        onPageChange={() => {}}
      />

      {/* Infinite scroll trigger element */}
      {hasNextPage && (
        <div ref={lastCardRef} className="py-6">
          {isFetchingNextPage && (
            <CharacterSkeletonGrid count={4} />
          )}
        </div>
      )}

      {/* End of list indicator */}
      {!hasNextPage && characters.length > 0 && characters.length >= pageSize && (
        <p className="text-center text-xs py-4" style={{ color: '#9ca3af' }}>
          All {totalCount} companions loaded
        </p>
      )}
    </div>
  );
}
