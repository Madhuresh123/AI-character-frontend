'use client';

import Link from 'next/link';
import { AlertCircle } from 'lucide-react';

interface ErrorBoundaryFallbackProps {
  /** The error that was caught */
  error: Error & { digest?: string };
  /** Reset function to re-render the error boundary (from Next.js) */
  reset?: () => void;
  /** Custom heading text. Defaults to "Something went wrong" */
  title?: string;
  /** Custom description. Falls back to error.message or a generic message */
  description?: string;
}

/**
 * Reusable error boundary fallback component.
 *
 * Displays an error icon, message, description, and action buttons:
 * - "Try again" button (calls the reset function if provided)
 * - "Return to Home" link (navigates to / characters page)
 *
 * Styled for dark theme and accessible with role="alert".
 *
 * Requirements: 17.3, 17.5, 17.6
 */
export function ErrorBoundaryFallback({
  error,
  reset,
  title = 'Something went wrong',
  description,
}: ErrorBoundaryFallbackProps) {
  const errorDescription =
    description ||
    error.message ||
    'An unexpected error occurred. Please try again or return to the home page.';

  return (
    <div
      role="alert"
      className="flex min-h-[50vh] flex-col items-center justify-center gap-6 px-4 py-8"
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10">
        <AlertCircle
          className="h-7 w-7 text-destructive"
          aria-hidden="true"
        />
      </div>

      <div className="flex flex-col items-center gap-2 text-center">
        <h2 className="text-xl font-semibold text-foreground">{title}</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          {errorDescription}
        </p>
      </div>

      <div className="flex items-center gap-3">
        {reset && (
          <button
            onClick={reset}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Try again
          </button>
        )}
        <Link
          href="/"
          className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Return to Home
        </Link>
      </div>
    </div>
  );
}
