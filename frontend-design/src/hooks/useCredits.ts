'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/store/hooks';
import { useCreditsQuery } from '@/queries/useCreditsQuery';
import type { CreditInfo } from '@/types/credit.types';

/** Default daily credit limit for guest users */
const GUEST_CREDIT_LIMIT = Number(
  process.env.NEXT_PUBLIC_GUEST_CREDIT_LIMIT ?? 5
);

/** Default daily credit limit for free-tier users */
const FREE_CREDIT_LIMIT = Number(
  process.env.NEXT_PUBLIC_FREE_CREDIT_LIMIT ?? 20
);

/**
 * Derives the daily credit limit based on the user's tier.
 */
function getDailyLimit(tier: 'guest' | 'free'): number {
  return tier === 'guest' ? GUEST_CREDIT_LIMIT : FREE_CREDIT_LIMIT;
}

export interface UseCreditResult {
  /** The user's tier: 'guest' or 'free' */
  tier: 'guest' | 'free';
  /** Daily credit limit for this tier */
  dailyLimit: number;
  /** Remaining credits (from fallback query, or null if unavailable) */
  remaining: number | null;
  /** Whether credits are exhausted (from Redux auth slice — set on HTTP 403) */
  creditExhausted: boolean;
  /** Whether the credit data is currently loading */
  isLoading: boolean;
  /** Whether the fallback query encountered an error */
  isError: boolean;
  /** Computed credit info for convenience */
  creditInfo: CreditInfo;
  /** Whether remaining credits are low (0 < remaining ≤ 2) */
  isLowCredits: boolean;
}

/**
 * Custom hook that combines credit information from multiple sources:
 *
 * 1. User tier from auth state → determines daily_limit (guest=5, free=20)
 * 2. creditExhausted flag from Redux auth slice (set when HTTP 403 is received)
 * 3. Optional: remaining credits from the fallback GET /v1/credits query
 *
 * The credit system is server-authoritative. The backend returns HTTP 403
 * when quota is exceeded. This hook provides the best available credit
 * information for display purposes.
 *
 * @param enableFallbackQuery - Whether to fetch from GET /v1/credits (default: true)
 */
export function useCredits(enableFallbackQuery: boolean = true): UseCreditResult {
  const user = useAppSelector((state) => state.auth.user);
  const isGuest = useAppSelector((state) => state.auth.isGuest);
  const creditExhausted = useAppSelector((state) => state.auth.creditExhausted);

  const { data, isLoading, isError } = useCreditsQuery(enableFallbackQuery);

  return useMemo(() => {
    // Determine tier from user profile or guest status
    const tier: 'guest' | 'free' =
      user?.tier === 'free' ? 'free' : isGuest ? 'guest' : 'guest';

    const dailyLimit = getDailyLimit(tier);

    // Remaining credits from fallback query, or null if not available
    const remaining: number | null = data?.remaining_credits ?? null;

    // Low credits: 0 < remaining ≤ 2
    const isLowCredits =
      remaining !== null && remaining > 0 && remaining <= 2;

    const creditInfo: CreditInfo = {
      tier,
      dailyLimit,
      creditExhausted,
    };

    return {
      tier,
      dailyLimit,
      remaining,
      creditExhausted,
      isLoading,
      isError,
      creditInfo,
      isLowCredits,
    };
  }, [user, isGuest, creditExhausted, data, isLoading, isError]);
}
