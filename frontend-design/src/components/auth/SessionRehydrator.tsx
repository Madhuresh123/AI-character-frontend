'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setUser, setAuthStatus } from '@/store/slices/authSlice';
import apiClient from '@/services/api-client';

/** Timeout for the session rehydration request (5 seconds) */
const REHYDRATION_TIMEOUT_MS = 5000;

interface SessionRehydratorProps {
  children: ReactNode;
}

/**
 * SessionRehydrator attempts to restore the user's authenticated session
 * on initial app load by calling POST /api/auth/refresh with a 5-second timeout.
 *
 * Since the backend doesn't have a /auth/me endpoint, we use the refresh endpoint
 * to check if a valid refresh_token cookie exists. If it does, we get a new
 * access_token and decode the user_id from it.
 *
 * Behavior:
 * - On mount: sets auth status to 'loading', calls POST /api/auth/refresh
 * - On success (200): decodes user_id from JWT, sets status 'succeeded'
 * - On 401/failure: sets auth status to 'idle', allow unauthenticated browsing
 * - Never redirects — this just determines initial auth state
 *
 * Requirements: 2.5, 2.6, 6.1, 6.2
 */
export default function SessionRehydrator({ children }: SessionRehydratorProps) {
  const dispatch = useAppDispatch();
  const { status } = useAppSelector((state) => state.auth);
  const attemptedRef = useRef(false);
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
        // Try to refresh the session using the refresh_token cookie
        const response = await apiClient.post<{ access_token: string; token_type: string }>(
          '/auth/refresh',
          {},
          { timeout: REHYDRATION_TIMEOUT_MS }
        );

        const { access_token } = response.data;

        // Decode user_id from JWT payload
        let userId = '';
        try {
          const payload = JSON.parse(atob(access_token.split('.')[1]));
          userId = payload.sub || '';
        } catch {
          // If decode fails, continue with empty user_id
        }

        // Success: populate auth state
        dispatch(
          setUser({
            user: { id: userId, name: '', email: '', tier: 'free' },
            accessToken: access_token,
          })
        );
      } catch {
        // On 401 or any failure: set idle state, allow unauthenticated browsing.
        dispatch(setAuthStatus('idle'));
      }
    }

    rehydrate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  return <>{children}</>;
}
