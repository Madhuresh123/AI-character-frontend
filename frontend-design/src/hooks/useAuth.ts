'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAppSelector } from '@/store/hooks';
import * as authService from '@/services/auth.service';

/**
 * Custom hook providing authentication state and actions.
 *
 * Exposes:
 * - user: current user from authSlice
 * - isGuest: guest status from authSlice
 * - isAuthenticated: derived from user presence
 * - isLoggingOut: loading state for logout
 * - logout(): async function that handles full logout flow
 */
export function useAuth() {
  const router = useRouter();
  const user = useAppSelector((state) => state.auth.user);
  const isGuest = useAppSelector((state) => state.auth.isGuest);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isAuthenticated = user !== null;

  const logout = useCallback(async () => {
    setIsLoggingOut(true);
    try {
      // auth.service.logout() handles:
      // - POST /api/v1/auth/logout with 5s timeout
      // - Catching any errors (try/catch/finally)
      // - Dispatching clearAuth() to Redux
      // - Clearing localStorage/sessionStorage
      await authService.logout();
    } catch {
      // Intentionally ignored — redirect and state clear happen regardless
    } finally {
      // Redirect to login page after state is cleared
      router.push('/login');
      setIsLoggingOut(false);
    }
  }, [router]);

  return {
    user,
    isGuest,
    isAuthenticated,
    isLoggingOut,
    logout,
  };
}
