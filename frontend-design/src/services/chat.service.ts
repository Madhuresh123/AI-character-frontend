import apiClient from './api-client';
import type { ChatSession, Message, AIMessageResponse } from '@/types/chat.types';
import type { PaginatedResponse } from '@/types/api.types';

/**
 * Chat service — handles API calls for chat sessions and messages.
 *
 * Endpoints (relative to baseURL http://localhost:8000/api):
 * - POST /chat/sessions → creates a new chat session
 * - POST /chat/sessions/{sessionId}/messages → sends a message, returns AI response
 * - GET /chat/sessions/{sessionId}/messages → get message history (paginated)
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

  const response = await apiClient.post<ChatSession>('/chat/sessions', body);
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
    '/chat/sessions',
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
 * @param userId - The user ID (required by the API)
 * @param page - Page number (1-based)
 * @param pageSize - Number of messages per page
 * @returns Paginated response with message items and metadata
 */
export async function getMessages(
  chatId: string,
  userId: string,
  page: number = 1,
  pageSize: number = 50
): Promise<PaginatedResponse<Message>> {
  const response = await apiClient.get<PaginatedResponse<Message>>(
    `/chat/sessions/${chatId}/messages`,
    {
      params: {
        user_id: userId,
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
    `/chat/sessions/${chatId}/messages`,
    { content, user_id: userId }
  );
  return response.data;
}

/**
 * Fetch credit information (fallback endpoint).
 * Note: Based on the API schema, there's no dedicated credits endpoint.
 * Credits are enforced server-side via 403 responses.
 */
export async function getCreditsFallback(): Promise<unknown> {
  // The API doesn't have a dedicated credits endpoint
  // Credit enforcement is done via HTTP 403 on message send
  return { remaining: null, daily_limit: null };
}
