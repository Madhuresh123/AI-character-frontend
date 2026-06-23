import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';
import { sendMessage } from '@/services/chat.service';
import type { Message } from '@/types/chat.types';
import type { PaginatedResponse } from '@/types/api.types';
import type { CreditsResponse } from './useCreditsQuery';
import type { InfiniteData } from '@tanstack/react-query';

interface SendMessageVariables {
  chatId: string;
  content: string;
  userId: string;
}

/**
 * Mutation hook for sending a message in a chat session.
 *
 * Implements optimistic update:
 * - On mutate: immediately adds the user's message to the messages cache
 * - On success: appends the AI response message to the cache, invalidates credits
 * - On error: rolls back the optimistic update by restoring the previous cache state
 */
export function useSendMessageMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ chatId, content, userId }: SendMessageVariables) =>
      sendMessage(chatId, content, userId),

    onMutate: async ({ chatId, content, userId }) => {
      const messagesKey = queryKeys.chats.messages(chatId, 1);

      // Cancel outgoing refetches so they don't overwrite our optimistic update
      await queryClient.cancelQueries({ queryKey: messagesKey });

      // Snapshot the previous value for rollback
      const previousMessages = queryClient.getQueryData<
        InfiniteData<PaginatedResponse<Message>>
      >(messagesKey);

      // Create an optimistic user message
      const optimisticMessage: Message = {
        id: `optimistic-${Date.now()}`,
        session_id: chatId,
        role: 'user',
        content,
        created_at: new Date().toISOString(),
      };

      // Optimistically update the messages cache
      queryClient.setQueryData<InfiniteData<PaginatedResponse<Message>>>(
        messagesKey,
        (old) => {
          if (!old) {
            return {
              pages: [
                {
                  items: [optimisticMessage],
                  total: 1,
                  page: 1,
                  page_size: 50,
                  pages: 1,
                },
              ],
              pageParams: [1],
            };
          }

          const newPages = [...old.pages];
          const firstPage = { ...newPages[0] };
          firstPage.items = [...firstPage.items, optimisticMessage];
          firstPage.total = firstPage.total + 1;
          newPages[0] = firstPage;

          return {
            ...old,
            pages: newPages,
          };
        }
      );

      return { previousMessages, messagesKey };
    },

    onSuccess: (aiResponse, { chatId }) => {
      const messagesKey = queryKeys.chats.messages(chatId, 1);

      // Add the AI response message to the cache
      const aiMessage: Message = {
        id: aiResponse.message_id,
        session_id: chatId,
        role: 'assistant',
        content: aiResponse.content,
        created_at: aiResponse.created_at,
      };

      queryClient.setQueryData<InfiniteData<PaginatedResponse<Message>>>(
        messagesKey,
        (old) => {
          if (!old) return old;

          const newPages = [...old.pages];
          const firstPage = { ...newPages[0] };
          firstPage.items = [...firstPage.items, aiMessage];
          firstPage.total = firstPage.total + 1;
          newPages[0] = firstPage;

          return {
            ...old,
            pages: newPages,
          };
        }
      );

      // Invalidate credits cache since sending a message consumes credits
      // If the response includes remaining_credits, directly update the cache (server-authoritative)
      if (aiResponse.remaining_credits !== undefined) {
        queryClient.setQueryData<CreditsResponse>(
          queryKeys.credits.all,
          (old) => ({
            remaining_credits: aiResponse.remaining_credits!,
            daily_limit: old?.daily_limit ?? 0,
            tier: old?.tier ?? 'guest',
          })
        );
      } else {
        queryClient.invalidateQueries({ queryKey: queryKeys.credits.all });
      }

      // Invalidate chats list to update last_message_preview
      queryClient.invalidateQueries({ queryKey: queryKeys.chats.all });
    },

    onError: (_error, _variables, context) => {
      // Roll back the optimistic update
      if (context?.previousMessages && context?.messagesKey) {
        queryClient.setQueryData(context.messagesKey, context.previousMessages);
      }
    },
  });
}
