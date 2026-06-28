'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAppSelector } from '@/store/hooks';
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
 * 2. If auth is still loading (session rehydration), wait and show loading state.
 * 3. If auth is idle/failed and no user: redirect to /login?redirect={currentPath}.
 *
 * Validates: Requirements 13.1, 13.2, 13.3, 13.5
 */
export function AuthGuard({ children, fallback }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();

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

    // If auth status is loading (session rehydration in progress), wait
    if (authStatus === 'loading') {
      return;
    }

    // Auth is idle/failed and no user — redirect to login
    const redirectUrl = encodeURIComponent(pathname);
    router.replace(`/login?redirect=${redirectUrl}`);
  }, [user, accessToken, authStatus, pathname, router]);

  // Show loading state while verifying authentication
  if (isVerifying && authStatus === 'loading') {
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

  // If no user and not loading, show nothing (redirect is happening)
  if (!user) {
    return null;
  }

  // User is authenticated, render the protected content
  return <>{children}</>;
}

export default AuthGuard;
