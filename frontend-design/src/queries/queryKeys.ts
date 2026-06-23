/**
 * Centralized query key factory for React Query.
 *
 * All query keys used throughout the application are defined here
 * to ensure consistency and simplify cache invalidation.
 */
export const queryKeys = {
  characters: {
    all: ['characters'] as const,
    list: (page: number, pageSize: number) =>
      ['characters', 'list', { page, pageSize }] as const,
    detail: (id: string) => ['characters', 'detail', id] as const,
  },
  chats: {
    all: ['chats'] as const,
    list: (page: number, pageSize: number) =>
      ['chats', 'list', { page, pageSize }] as const,
    messages: (sessionId: string, page: number) =>
      ['chats', 'messages', sessionId, { page }] as const,
  },
  credits: {
    all: ['credits'] as const,
  },
};
