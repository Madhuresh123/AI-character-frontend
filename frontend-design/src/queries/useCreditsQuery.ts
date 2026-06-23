import { useQuery } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';
import { getCreditsFallback } from '@/services/chat.service';

/**
 * Response shape from the GET /v1/credits fallback endpoint.
 */
export interface CreditsResponse {
  remaining_credits: number;
  daily_limit: number;
  tier: 'guest' | 'free';
}

/**
 * React Query hook for the fallback GET /v1/credits endpoint.
 *
 * This is an optional query used to get current credit status
 * when the frontend needs credit data outside of a message send flow.
 * The credit system is server-authoritative — the backend returns HTTP 403
 * when quota is exceeded.
 *
 * - Enabled only when explicitly requested (enabled param)
 * - staleTime: 30 seconds (credits can change with each message sent)
 * - Retries disabled (this is a best-effort fallback)
 *
 * @param enabled - Whether to enable the query (default: true)
 */
export function useCreditsQuery(enabled: boolean = true) {
  return useQuery<CreditsResponse>({
    queryKey: queryKeys.credits.all,
    queryFn: () => getCreditsFallback() as Promise<CreditsResponse>,
    staleTime: 30 * 1000,
    retry: false,
    enabled,
    refetchOnWindowFocus: false,
  });
}
