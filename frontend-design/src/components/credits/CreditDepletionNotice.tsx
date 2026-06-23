'use client';

import { useCredits } from '@/hooks/useCredits';

export interface CreditDepletionNoticeProps {
  /** Whether the user is a guest (determines which CTA is shown) */
  isGuest: boolean;
}

/**
 * CreditDepletionNotice — Shown in the chat area when credits are exhausted.
 *
 * Displayed when:
 * - remaining_credits = 0 from the server response
 * - HTTP 403 INSUFFICIENT_CREDITS is received
 *
 * Guest users see a registration prompt CTA.
 * Registered users see a "resets at start of next day" message.
 *
 * Requirements: 12.3, 12.4, 8.4, 8.5
 */
export function CreditDepletionNotice({ isGuest }: CreditDepletionNoticeProps) {
  const { dailyLimit, remaining, isError } = useCredits();

  return (
    <div
      className="mx-4 mb-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4"
      role="alert"
      aria-live="assertive"
    >
      <div className="flex items-start gap-3">
        <CreditExhaustedIcon />
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-destructive">
            Daily credit limit reached
          </p>
          <p className="text-sm text-muted-foreground">
            You&apos;ve used all {dailyLimit} messages for today.
          </p>

          {isGuest ? (
            <div className="mt-1 flex flex-col gap-2">
              <p className="text-sm text-muted-foreground">
                Create a free account to get <span className="font-medium text-foreground">20 messages per day</span>.
              </p>
              <a
                href="/register"
                className="inline-flex w-fit items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <UserPlusIcon />
                Create Account
              </a>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Your credits will reset at the <span className="font-medium text-foreground">start of the next day</span>.
              Check back then to continue chatting.
            </p>
          )}

          {/* Stale data indicator when credit query failed */}
          {isError && (
            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground/70">
              <StaleClockIcon />
              {remaining !== null
                ? `Last known: ${remaining} credits — may be outdated`
                : 'Credit information may be outdated'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function CreditExhaustedIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mt-0.5 shrink-0 text-destructive"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

function UserPlusIcon() {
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
      aria-hidden="true"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <line x1="19" y1="8" x2="19" y2="14" />
      <line x1="22" y1="11" x2="16" y2="11" />
    </svg>
  );
}

function StaleClockIcon() {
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
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}
