'use client';

import { useCredits } from '@/hooks/useCredits';

/**
 * CreditWarning displays a visual warning when credits are low (0 < remaining ≤ 2)
 * or exhausted.
 *
 * - Low credits (1-2 remaining): amber/yellow warning
 * - Exhausted (0 remaining or creditExhausted flag): red warning with action CTA
 * - Hidden when credits are above threshold
 *
 * For guest users with exhausted credits, shows a registration prompt.
 * For free-tier users with exhausted credits, shows a reset-time message.
 *
 * Requirements: 12.5, 12.8
 */
export function CreditWarning() {
  const { tier, dailyLimit, remaining, creditExhausted, isLowCredits } =
    useCredits();

  // Don't render anything if credits are fine
  const showExhausted = creditExhausted || remaining === 0;
  const showWarning = isLowCredits || showExhausted;

  if (!showWarning) {
    return null;
  }

  if (showExhausted) {
    return (
      <div
        className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3"
        role="alert"
        aria-live="assertive"
      >
        <WarningIcon className="mt-0.5 shrink-0 text-destructive" />
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-destructive">
            Daily credit limit reached
          </p>
          {tier === 'guest' ? (
            <p className="text-xs text-muted-foreground">
              You&apos;ve used all {dailyLimit} messages for today.{' '}
              <a
                href="/register"
                className="font-medium text-primary underline underline-offset-2 hover:text-primary/80 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Create an account
              </a>{' '}
              to get {20} messages per day.
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              You&apos;ve used all {dailyLimit} messages for today. Credits
              will reset at the start of the next calendar day.
            </p>
          )}
        </div>
      </div>
    );
  }

  // Low credits warning (0 < remaining ≤ 2)
  return (
    <div
      className="flex items-center gap-2 rounded-lg border border-yellow-500/30 bg-yellow-500/5 px-3 py-2"
      role="status"
      aria-live="polite"
    >
      <WarningIcon className="shrink-0 text-yellow-400" />
      <p className="text-xs text-yellow-200">
        <span className="font-medium">Low credits:</span>{' '}
        {remaining} of {dailyLimit} remaining today
      </p>
    </div>
  );
}

/**
 * Triangle warning icon.
 */
function WarningIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}
