'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { setUser, setAuthStatus } from '@/store/slices/authSlice';
import { getMe } from '@/services/auth.service';
import { Loader2 } from 'lucide-react';

interface AuthGuardProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * AuthGuard wraps protected routes and ensures the user is authenticated.
 *
 * Behavior:
 * 1. If user is already in Redux store (authenticated), render children immediately.
 * 2. If not, attempt GET /api/v1/auth/me to verify session.
 * 3. On success: populate authSlice with user data and render children.
 * 4. On failure (401 or other): redirect to /login?redirect={currentPath}.
 *
 * Validates: Requirements 13.1, 13.2, 13.3, 13.5
 */
export function AuthGuard({ children, fallback }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();

  const user = useAppSelector((state) => state.auth.user);
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const authStatus = useAppSelector((state) => state.auth.status);

  const [isVerifying, setIsVerifying] = useState(!user);

  useEffect(() => {
    // If user is already authenticated in the store, skip verification
    if (user && accessToken) {
      setIsVerifying(false);
      return;
    }

    // If auth status is loading (e.g. session rehydration in progress), wait
    if (authStatus === 'loading') {
      return;
    }

    // Attempt to verify auth via GET /api/v1/auth/me
    let cancelled = false;

    async function verifyAuth() {
      setIsVerifying(true);
      dispatch(setAuthStatus('loading'));

      try {
        const userProfile = await getMe();

        if (cancelled) return;

        // Populate auth state with user data
        // Note: getMe returns user profile but not a new access token,
        // so we keep the existing token if present
        dispatch(
          setUser({
            user: userProfile,
            accessToken: accessToken || '',
          })
        );
        setIsVerifying(false);
      } catch {
        if (cancelled) return;

        // Auth verification failed — redirect to login with redirect param
        const redirectUrl = encodeURIComponent(pathname);
        router.replace(`/login?redirect=${redirectUrl}`);
      }
    }

    verifyAuth();

    return () => {
      cancelled = true;
    };
  }, [user, accessToken, authStatus, dispatch, pathname, router]);

  // Show loading state while verifying authentication
  if (isVerifying) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <div
        className="flex min-h-[50vh] items-center justify-center"
        role="status"
        aria-label="Verifying authentication"
      >
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">
            Verifying authentication...
          </p>
        </div>
      </div>
    );
  }

  // User is authenticated, render the protected content
  return <>{children}</>;
}

export default AuthGuard;
