import apiClient from './api-client';
import type { ChatSession, Message, AIMessageResponse } from '@/types/chat.types';
import type { PaginatedResponse } from '@/types/api.types';

/**
 * Chat service — handles API calls for chat sessions and messages.
 *
 * Endpoints:
 * - POST /v1/chats → creates a new chat session
 * - GET /v1/chats?page={page}&page_size={pageSize} → PaginatedResponse<ChatSession>
 * - GET /v1/chats/{chatId}/messages?page={page}&page_size={pageSize} → PaginatedResponse<Message>
 * - POST /v1/chats/{chatId}/messages → sends a message, returns AI response
 * - GET /v1/credits → returns credit info (fallback)
 */

/**
 * Create a new chat session with a character.
 *
 * @param characterId - The character's unique identifier
 * @param userId - Optional user ID for authenticated users
 * @param guestId - Optional guest ID for guest users
 * @returns The created chat session
 */
export async function createChat(
  characterId: string,
  userId?: string,
  guestId?: string
): Promise<ChatSession> {
  const body: Record<string, string> = { character_id: characterId };
  if (userId) body.user_id = userId;
  if (guestId) body.guest_id = guestId;

  const response = await apiClient.post<ChatSession>('/v1/chats', body);
  return response.data;
}

/**
 * Fetch a paginated list of chat sessions.
 *
 * @param page - Page number (1-based)
 * @param pageSize - Number of sessions per page
 * @returns Paginated response with chat session items and metadata
 */
export async function getChats(
  page: number = 1,
  pageSize: number = 20
): Promise<PaginatedResponse<ChatSession>> {
  const response = await apiClient.get<PaginatedResponse<ChatSession>>(
    '/v1/chats',
    {
      params: {
        page,
        page_size: pageSize,
      },
    }
  );
  return response.data;
}

/**
 * Fetch a paginated list of messages for a chat session.
 *
 * @param chatId - The chat session ID
 * @param page - Page number (1-based)
 * @param pageSize - Number of messages per page
 * @returns Paginated response with message items and metadata
 */
export async function getMessages(
  chatId: string,
  page: number = 1,
  pageSize: number = 50
): Promise<PaginatedResponse<Message>> {
  const response = await apiClient.get<PaginatedResponse<Message>>(
    `/v1/chats/${chatId}/messages`,
    {
      params: {
        page,
        page_size: pageSize,
      },
    }
  );
  return response.data;
}

/**
 * Send a message in a chat session. The backend processes the message
 * and returns the AI character's response.
 *
 * @param chatId - The chat session ID
 * @param content - The message text content
 * @param userId - The sender's user ID
 * @returns The AI response message with message_id, content, and created_at
 */
export async function sendMessage(
  chatId: string,
  content: string,
  userId: string
): Promise<AIMessageResponse> {
  const response = await apiClient.post<AIMessageResponse>(
    `/v1/chats/${chatId}/messages`,
    { content, user_id: userId }
  );
  return response.data;
}

/**
 * Fetch credit information (fallback endpoint).
 *
 * Used when we need to check credit status outside of a message send flow.
 *
 * @returns Credit information object
 */
export async function getCreditsFallback(): Promise<unknown> {
  const response = await apiClient.get('/v1/credits');
  return response.data;
}
