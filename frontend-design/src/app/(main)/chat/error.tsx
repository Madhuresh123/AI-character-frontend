'use client';

import { ErrorBoundaryFallback } from '@/components/feedback/ErrorBoundaryFallback';

/**
 * Error boundary for chat routes.
 *
 * Catches unhandled errors in chat/[chatId] and chat/new/[characterId] routes.
 * Displays the shared ErrorBoundaryFallback with retry and home navigation.
 *
 * Requirements: 10.3, 17.5
 */
export default function ChatError({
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
      title="Chat error"
      description={
        error.message ||
        'An unexpected error occurred while loading the chat.'
      }
    />
  );
}
