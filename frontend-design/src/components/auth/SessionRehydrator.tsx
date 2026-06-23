'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setUser, setAuthStatus } from '@/store/slices/authSlice';
import apiClient from '@/services/api-client';
import type { UserProfile } from '@/types/auth.types';

/** Timeout for the session rehydration request (5 seconds) */
const REHYDRATION_TIMEOUT_MS = 5000;

interface SessionRehydratorProps {
  children: ReactNode;
}

/**
 * SessionRehydrator attempts to restore the user's authenticated session
 * on initial app load by calling GET /api/v1/auth/me with a 5-second timeout.
 *
 * Behavior:
 * - On mount: sets auth status to 'loading', calls GET /api/v1/auth/me
 * - On success (200): populates authSlice with user data, sets status 'succeeded'
 * - On 401: sets auth status to 'idle', user remains null (allow unauthenticated browsing)
 * - On other failure (network, timeout, 5xx): treats as unauthenticated, sets status 'idle'
 * - Never redirects — this just determines initial auth state
 *
 * This component renders its children immediately (no blocking) while rehydration
 * happens in the background. The GuestSessionProvider downstream waits for
 * status to leave 'loading' before attempting guest session creation.
 *
 * Requirements: 2.5, 2.6, 6.1, 6.2
 */
export default function SessionRehydrator({ children }: SessionRehydratorProps) {
  const dispatch = useAppDispatch();
  const { status, accessToken } = useAppSelector((state) => state.auth);
  const attemptedRef = useRef(false);
  // Capture the latest accessToken in a ref so the async callback always has current value
  const accessTokenRef = useRef(accessToken);
  accessTokenRef.current = accessToken;
  // Capture status in a ref so the effect can read it without re-running on change
  const statusRef = useRef(status);
  statusRef.current = status;

  useEffect(() => {
    // Only attempt rehydration once
    if (attemptedRef.current) {
      return;
    }

    // Skip if auth is already resolved (e.g., user already logged in)
    if (statusRef.current === 'succeeded') {
      attemptedRef.current = true;
      return;
    }

    attemptedRef.current = true;

    async function rehydrate() {
      dispatch(setAuthStatus('loading'));

      try {
        const response = await apiClient.get<UserProfile>('/v1/auth/me', {
          timeout: REHYDRATION_TIMEOUT_MS,
        });

        // Success: populate auth state with user data.
        // The access token may have been refreshed by the interceptor during this call,
        // so we read the latest value from the ref.
        dispatch(
          setUser({
            user: response.data,
            accessToken: accessTokenRef.current || '',
          })
        );
      } catch {
        // On 401 or any other failure: set idle state, allow unauthenticated browsing.
        // Never redirect — this just determines initial auth state.
        dispatch(setAuthStatus('idle'));
      }
    }

    rehydrate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  return <>{children}</>;
}
