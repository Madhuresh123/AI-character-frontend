import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';
import { getCharacters, getCharacter } from '@/services/character.service';
import { CHARACTERS_STALE_TIME } from './QueryProvider';

/**
 * React Query hook for fetching a paginated list of characters.
 *
 * - Uses the centralized query key factory for cache consistency
 * - staleTime: 5 minutes (character data changes infrequently)
 * - Supports pagination via page and pageSize params
 *
 * @param page - Current page number (1-based, default 1)
 * @param pageSize - Items per page (default 20)
 */
export function useCharactersQuery(page: number = 1, pageSize: number = 20) {
  return useQuery({
    queryKey: queryKeys.characters.list(page, pageSize),
    queryFn: () => getCharacters(page, pageSize),
    staleTime: CHARACTERS_STALE_TIME,
    placeholderData: (previousData) => previousData,
  });
}

/**
 * React Query hook for fetching a single character by ID.
 *
 * - Enabled only when a valid id is provided
 * - staleTime: 5 minutes
 *
 * @param id - Character ID (null/undefined disables the query)
 */
export function useCharacterQuery(id: string | undefined | null) {
  return useQuery({
    queryKey: queryKeys.characters.detail(id!),
    queryFn: () => getCharacter(id!),
    staleTime: CHARACTERS_STALE_TIME,
    enabled: !!id,
  });
}

/**
 * Hook to access character cache invalidation utilities.
 *
 * Provides methods to invalidate the characters cache when needed
 * (e.g., after an admin action that modifies character data).
 */
export function useInvalidateCharacters() {
  const queryClient = useQueryClient();

  return {
    /** Invalidate all character queries (list + details) */
    invalidateAll: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.characters.all }),

    /** Invalidate only the character list queries */
    invalidateList: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.characters.all,
        predicate: (query) =>
          Array.isArray(query.queryKey) &&
          query.queryKey[1] === 'list',
      }),

    /** Invalidate a specific character detail query */
    invalidateDetail: (id: string) =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.characters.detail(id),
      }),
  };
}
