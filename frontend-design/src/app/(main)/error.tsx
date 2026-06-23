'use client';

import { ErrorBoundaryFallback } from '@/components/feedback/ErrorBoundaryFallback';

/**
 * Error boundary for the (main) route group.
 *
 * Catches unhandled errors in any main app route (characters, chat, history)
 * and displays the shared ErrorBoundaryFallback with retry and home navigation.
 *
 * Requirements: 17.5
 */
export default function MainError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorBoundaryFallback error={error} reset={reset} />;
}
