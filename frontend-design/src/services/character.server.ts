import type { Character } from '@/types/character.types';
import type { PaginatedResponse } from '@/types/api.types';

/**
 * Server-side character data fetching for ISR (Incremental Static Regeneration).
 *
 * Uses native fetch with Next.js `revalidate` option to enable ISR caching.
 * This bypasses the Axios client (which depends on client-side Redux store)
 * and is suitable for server components and static generation.
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.startsWith('http')
  ? process.env.NEXT_PUBLIC_API_URL
  : `${process.env.BACKEND_URL || 'https://ai-character-chat-36kh.onrender.com'}/api`;

/**
 * Fetch a paginated list of characters from the server.
 * Used in server components with ISR revalidation.
 *
 * @param page - Page number (1-based, default 1)
 * @param pageSize - Number of characters per page (default 20)
 * @returns Paginated character data or null on error
 */
export async function getCharactersServer(
  page: number = 1,
  pageSize: number = 20
): Promise<PaginatedResponse<Character> | null> {
  try {
    const url = `${API_BASE_URL}/characters?page=${page}&page_size=${pageSize}`;

    const response = await fetch(url, {
      next: { revalidate: 300 }, // Revalidate every 5 minutes (ISR)
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      console.error(
        `[character.server] Failed to fetch characters: ${response.status} ${response.statusText}`
      );
      return null;
    }

    const data: PaginatedResponse<Character> = await response.json();
    return data;
  } catch (error) {
    console.error('[character.server] Error fetching characters:', error);
    return null;
  }
}
