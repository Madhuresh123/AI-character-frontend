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
 * Uses useInfiniteQuery to support scroll-up pagination where older
 * messages are fetched on demand as the user scrolls to the top.
 *
 * @param chatId - The chat session ID
 * @param pageSize - Number of messages per page (default 50)
 */
export function useMessagesQuery(
  chatId: string | undefined | null,
  pageSize: number = 50
) {
  return useInfiniteQuery({
    queryKey: queryKeys.chats.messages(chatId!, 1),
    queryFn: ({ pageParam = 1 }) => getMessages(chatId!, pageParam, pageSize),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      // If there are more pages of older messages, return the next page number
      if (lastPage.page < lastPage.pages) {
        return lastPage.page + 1;
      }
      return undefined;
    },
    enabled: !!chatId,
    staleTime: CHATS_STALE_TIME,
  });
}
