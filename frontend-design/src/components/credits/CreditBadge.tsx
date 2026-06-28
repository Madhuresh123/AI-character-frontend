'use client';

import { useCredits } from '@/hooks/useCredits';

/**
 * CreditBadge displays the user's current credit status.
 *
 * Shows one of:
 * - "{remaining} / {daily_limit}" when remaining credits are known
 * - "{tier} · {daily_limit}/day" when remaining is unavailable
 * - "Exhausted" when credits are depleted
 *
 * When the GET /api/v1/credits query fails, shows a "may be outdated" indicator
 * alongside the last known value (if available).
 *
 * Distinguishes guest (limit: 5) vs free-tier (limit: 20) based on user tier.
 *
 * Requirements: 12.2, 12.6, 12.7
 */
export function CreditBadge() {
  const { tier, dailyLimit, remaining, creditExhausted, isLoading, isError } =
    useCredits();

  if (isLoading) {
    return (
      <div
        className="inline-flex min-w-[80px] items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground"
        aria-label="Loading credit information"
      >
        <span className="h-2 w-2 animate-pulse rounded-full bg-muted-foreground" />
        <span>Credits...</span>
      </div>
    );
  }

  // Determine display text
  let displayText: string;
  let ariaLabel: string;

  if (creditExhausted) {
    displayText = '0 / ' + dailyLimit;
    ariaLabel = `Credits exhausted. 0 of ${dailyLimit} daily credits remaining. Tier: ${tier}`;
  } else if (remaining !== null) {
    displayText = `${remaining} / ${dailyLimit}`;
    ariaLabel = `${remaining} of ${dailyLimit} daily credits remaining. Tier: ${tier}`;
  } else {
    // Fallback: show tier and limit when remaining is unknown
    const tierLabel = tier === 'guest' ? 'Guest' : 'Free';
    displayText = `${tierLabel} · ${dailyLimit}/day`;
    ariaLabel = `${tierLabel} tier with ${dailyLimit} credits per day`;
  }

  // Append "may be outdated" to aria-label when query failed
  if (isError) {
    ariaLabel += '. Credit information may be outdated.';
  }

  // Determine badge styling
  const badgeColor = creditExhausted
    ? 'bg-destructive/10 text-destructive border-destructive/20'
    : remaining !== null && remaining <= 2
      ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
      : 'bg-primary/10 text-primary border-primary/20';

  return (
    <div
      className={`inline-flex min-w-[80px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${badgeColor}`}
      aria-label={ariaLabel}
      role="status"
    >
      <CreditIcon exhausted={creditExhausted} />
      <span>{displayText}</span>
      {isError && <StaleIndicator />}
    </div>
  );
}

/**
 * Small icon indicator for credit status.
 */
function CreditIcon({ exhausted }: { exhausted: boolean }) {
  if (exhausted) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="15" y1="9" x2="9" y2="15" />
        <line x1="9" y1="9" x2="15" y2="15" />
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z" />
      <line x1="16" y1="8" x2="2" y2="22" />
      <line x1="17.5" y1="15" x2="9" y2="15" />
    </svg>
  );
}

/**
 * StaleIndicator — small "may be outdated" visual cue shown when the
 * GET /api/v1/credits query failed but we still have last-known data.
 *
 * Requirements: 12.7
 */
function StaleIndicator() {
  return (
    <span
      className="ml-1 inline-flex items-center"
      title="Credit information may be outdated"
      aria-label="Credit information may be outdated"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="10"
        height="10"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-yellow-500"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    </span>
  );
}
