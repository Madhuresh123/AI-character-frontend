import apiClient from './api-client';
import type { Character } from '@/types/character.types';
import type { PaginatedResponse } from '@/types/api.types';

/**
 * Character service — handles API calls for character data.
 *
 * Endpoints (relative to baseURL http://localhost:8000/api):
 * - GET /characters?page={page}&page_size={pageSize} → PaginatedResponse<Character>
 * - GET /characters/{id} → Character
 */

/**
 * Fetch a paginated list of characters.
 *
 * @param page - Page number (1-based)
 * @param pageSize - Number of characters per page
 * @returns Paginated response with character items and metadata
 */
export async function getCharacters(
  page: number = 1,
  pageSize: number = 20
): Promise<PaginatedResponse<Character>> {
  const response = await apiClient.get<PaginatedResponse<Character>>(
    '/characters',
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
 * Fetch a single character by ID.
 *
 * @param id - The character's unique identifier
 * @returns The character object
 */
export async function getCharacter(id: string): Promise<Character> {
  const response = await apiClient.get<Character>(`/characters/${id}`);
  return response.data;
}
