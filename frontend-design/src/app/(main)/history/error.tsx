'use client';

import { ErrorBoundaryFallback } from '@/components/feedback/ErrorBoundaryFallback';

/**
 * Error boundary for the chat history route.
 *
 * Catches unhandled errors when loading the history page
 * and displays the shared ErrorBoundaryFallback with retry and home navigation.
 *
 * Requirements: 17.5
 */
export default function HistoryError({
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
      title="Failed to load chat history"
      description={
        error.message ||
        'An unexpected error occurred while loading your chat history.'
      }
    />
  );
}
