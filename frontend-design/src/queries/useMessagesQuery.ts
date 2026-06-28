import { useInfiniteQuery } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';
import { getMessages } from '@/services/chat.service';
import { CHATS_STALE_TIME } from './QueryProvider';

/**
 * React Query infinite query hook for fetching chat messages with pagination.
 *
 * Messages are loaded oldest-first. The initial page loads the most recent
 * messages (page 1). Scrolling up fetches previous (older) pages by
 * incrementing the page number.
 *
 * @param chatId - The chat session ID
 * @param userId - The user ID (required by the API)
 * @param pageSize - Number of messages per page (default 50)
 */
export function useMessagesQuery(
  chatId: string | undefined | null,
  userId: string | undefined | null,
  pageSize: number = 50
) {
  return useInfiniteQuery({
    queryKey: queryKeys.chats.messages(chatId!, 1),
    queryFn: ({ pageParam = 1 }) => getMessages(chatId!, userId!, pageParam, pageSize),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      // If there are more pages of older messages, return the next page number
      if (lastPage.page < lastPage.pages) {
        return lastPage.page + 1;
      }
      return undefined;
    },
    enabled: !!chatId && !!userId,
    staleTime: CHATS_STALE_TIME,
  });
}
