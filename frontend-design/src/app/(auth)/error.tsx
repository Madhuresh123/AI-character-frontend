'use client';

import { ErrorBoundaryFallback } from '@/components/feedback/ErrorBoundaryFallback';

/**
 * Error boundary for authentication routes (login, register).
 *
 * Catches unhandled errors in the auth route group and displays
 * the shared ErrorBoundaryFallback with retry and home navigation.
 *
 * Requirements: 17.5
 */
export default function AuthError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorBoundaryFallback
      error={error}
      reset={reset}
      title="Authentication error"
      description={
        error.message ||
        'An unexpected error occurred. Please try again.'
      }
    />
  );
}
