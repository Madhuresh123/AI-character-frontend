'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setGuest, setAuthError } from '@/store/slices/authSlice';
import { createGuestSession } from '@/services/auth.service';

const MAX_RETRIES = 3;
const DEFAULT_RETRY_DELAY_MS = 1000;

interface GuestSessionProviderProps {
  children: ReactNode;
  /** Retry delay in milliseconds. Defaults to 1000ms. Useful for testing. */
  retryDelayMs?: number;
}

/**
 * GuestSessionProvider wraps the app and ensures unauthenticated users
 * receive a guest session. On mount, it checks whether the user is already
 * authenticated (has a user in the store) or already has a guest session.
 * If neither, it calls POST /api/v1/guest/session with up to 3 retries
 * (1s delay between attempts) and updates the auth slice on success.
 *
 * Requirements: 8.1, 8.2, 8.3
 */
export default function GuestSessionProvider({
  children,
  retryDelayMs = DEFAULT_RETRY_DELAY_MS,
}: GuestSessionProviderProps) {
  const dispatch = useAppDispatch();
  const { user, isGuest, guestId, status } = useAppSelector(
    (state) => state.auth
  );

  const [error, setError] = useState<string | null>(null);
  const attemptedRef = useRef(false);

  useEffect(() => {
    // Skip if already authenticated, already a guest, or already attempted
    if (user || isGuest || guestId || attemptedRef.current) {
      return;
    }

    // Skip if auth is still loading (e.g., session rehydration in progress)
    if (status === 'loading') {
      return;
    }

    attemptedRef.current = true;

    let cancelled = false;

    async function initGuestSession() {
      for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        if (cancelled) return;

        try {
          const response = await createGuestSession();

          if (cancelled) return;

          dispatch(setGuest({ guestId: response.guest_id }));
          setError(null);
          return;
        } catch (err) {
          if (cancelled) return;

          // If not the last attempt, wait before retrying
          if (attempt < MAX_RETRIES) {
            await new Promise((resolve) =>
              setTimeout(resolve, retryDelayMs)
            );
          }
        }
      }

      // All retries exhausted
      if (!cancelled) {
        const errorMessage =
          'Unable to create a session. Please refresh the page to try again.';
        setError(errorMessage);
        dispatch(setAuthError(errorMessage));
      }
    }

    initGuestSession();

    return () => {
      cancelled = true;
    };
  }, [user, isGuest, guestId, status, dispatch, retryDelayMs]);

  if (error) {
    return (
      <div
        role="alert"
        className="flex min-h-screen items-center justify-center bg-background p-4"
      >
        <div className="max-w-md rounded-lg border border-border bg-card p-6 text-center shadow-lg">
          <h2 className="mb-2 text-lg font-semibold text-foreground">
            Session Error
          </h2>
          <p className="mb-4 text-sm text-muted-foreground">{error}</p>
          <button
            onClick={() => {
              setError(null);
              attemptedRef.current = false;
            }}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
