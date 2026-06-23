'use client';

import { RefreshCw } from 'lucide-react';
import { cn } from '@/components/ui/utils';

interface RetryButtonProps {
  /** Callback invoked when the retry button is clicked */
  onRetry: () => void;
  /** Whether a retry is currently in progress */
  isRetrying?: boolean;
  /** Optional button label. Defaults to "Retry" */
  label?: string;
  /** Optional additional className */
  className?: string;
}

/**
 * Inline retry button for fetch failures.
 *
 * Shows a small secondary-styled button with a RefreshCw icon.
 * While retrying, the icon spins and the button is disabled.
 *
 * On persistent failure, the parent component should update the
 * surrounding error message to indicate the issue persists and
 * keep this button visible for further attempts.
 *
 * Requirements: 17.3, 17.6
 */
export function RetryButton({
  onRetry,
  isRetrying = false,
  label = 'Retry',
  className,
}: RetryButtonProps) {
  return (
    <button
      type="button"
      onClick={onRetry}
      disabled={isRetrying}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground transition-colors',
        'hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        'disabled:pointer-events-none disabled:opacity-50',
        className,
      )}
      aria-label={isRetrying ? 'Retrying…' : label}
    >
      <RefreshCw
        className={cn('h-3.5 w-3.5', isRetrying && 'animate-spin')}
        aria-hidden="true"
      />
      <span>{isRetrying ? 'Retrying…' : label}</span>
    </button>
  );
}
