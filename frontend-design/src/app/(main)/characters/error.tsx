'use client';

import { ErrorBoundaryFallback } from '@/components/feedback/ErrorBoundaryFallback';

/**
 * Error boundary for the characters route.
 *
 * Catches unhandled errors when loading the character catalog
 * and displays the shared ErrorBoundaryFallback with retry and home navigation.
 *
 * Requirements: 9.4, 17.5
 */
export default function CharactersError({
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
      title="Failed to load characters"
      description={
        error.message ||
        'An unexpected error occurred while loading characters.'
      }
    />
  );
}
