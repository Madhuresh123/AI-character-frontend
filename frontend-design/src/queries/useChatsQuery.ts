import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';
import { getChats, createChat } from '@/services/chat.service';
import { CHATS_STALE_TIME } from './QueryProvider';
import type { ChatSession } from '@/types/chat.types';

/**
 * React Query hook for fetching a paginated list of chat sessions.
 *
 * - Uses centralized query key factory for cache consistency
 * - staleTime: 60 seconds (CHATS_STALE_TIME)
 * - Supports pagination via page and pageSize params
 *
 * @param page - Current page number (1-based, default 1)
 * @param pageSize - Items per page (default 20)
 */
export function useChatsQuery(page: number = 1, pageSize: number = 20) {
  return useQuery({
    queryKey: queryKeys.chats.list(page, pageSize),
    queryFn: () => getChats(page, pageSize),
    staleTime: CHATS_STALE_TIME,
    placeholderData: (previousData) => previousData,
  });
}

/**
 * Mutation hook for creating a new chat session.
 *
 * On success, invalidates the chats cache so the new session
 * appears in the chat list.
 */
export function useCreateChatMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      characterId,
      userId,
      guestId,
    }: {
      characterId: string;
      userId?: string;
      guestId?: string;
    }) => createChat(characterId, userId, guestId),
    onSuccess: () => {
      // Invalidate all chats queries so the list refreshes
      queryClient.invalidateQueries({ queryKey: queryKeys.chats.all });
    },
  });
}

/**
 * Hook to access chat cache invalidation utilities.
 */
export function useInvalidateChats() {
  const queryClient = useQueryClient();

  return {
    /** Invalidate all chat queries (list + messages) */
    invalidateAll: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.chats.all }),

    /** Invalidate only the chat list queries */
    invalidateList: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.chats.all,
        predicate: (query) =>
          Array.isArray(query.queryKey) && query.queryKey[1] === 'list',
      }),
  };
}
