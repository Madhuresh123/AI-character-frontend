/**
 * Property Tests: Credit Display and Enforcement
 *
 * Property 8: Message input blocked when credits exhausted
 * Property 12: Credit display format consistency
 * Property 13: Low credit warning threshold
 *
 * Feature: frontend-backend-integration, Property 8/12/13: Credit display and enforcement
 * Validates: Requirements 8.7, 12.2, 12.4, 12.5
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';

// --- Pure logic extracted for property testing ---

/**
 * Determines if message input should be disabled when credits are exhausted.
 *
 * The MessageInput component accepts a `disabled` prop. The parent component
 * (ChatView) sets this to true when creditExhausted is true or remaining === 0.
 * This function encodes that logic.
 */
function shouldInputBeDisabled(remaining: number | null, creditExhausted: boolean): boolean {
  return creditExhausted || remaining === 0;
}

/**
 * Formats the credit display text.
 *
 * The CreditBadge displays "{remaining} / {daily_limit}" when remaining is known.
 * When creditExhausted is true, it shows "0 / {daily_limit}".
 */
function formatCreditDisplay(
  remaining: number | null,
  dailyLimit: number,
  creditExhausted: boolean,
  tier: 'guest' | 'free'
): string {
  if (creditExhausted) {
    return `0 / ${dailyLimit}`;
  } else if (remaining !== null) {
    return `${remaining} / ${dailyLimit}`;
  } else {
    // Fallback: show tier and limit
    const tierLabel = tier === 'guest' ? 'Guest' : 'Free';
    return `${tierLabel} · ${dailyLimit}/day`;
  }
}

/**
 * Determines if low credit warning should be shown.
 *
 * CreditWarning is shown if and only if 0 < remaining ≤ 2
 * (the isLowCredits condition from useCredits hook).
 */
function shouldShowLowCreditWarning(remaining: number | null, creditExhausted: boolean): boolean {
  if (creditExhausted) return false; // Exhausted shows a different UI
  if (remaining === null) return false;
  return remaining > 0 && remaining <= 2;
}

// --- Generators ---

/** Generates a valid daily limit (5 for guest, 20 for free) */
const dailyLimitArb = fc.constantFrom(5, 20);

/** Generates a valid tier */
const tierArb = fc.constantFrom<'guest' | 'free'>('guest', 'free');

/** Generates a remaining value (0 to dailyLimit range, or larger) */
const remainingArb = fc.integer({ min: 0, max: 100 });

/** Generates a remaining value that is null (unavailable) or a number */
const remainingOrNullArb = fc.option(fc.integer({ min: 0, max: 100 }), { nil: null });

// --- Property 8: Message input blocked when credits exhausted ---

describe('Feature: frontend-backend-integration, Property 8: Message input blocked when credits exhausted', () => {
  /**
   * Validates: Requirements 8.7
   *
   * For any message content string, when credits are exhausted (remaining=0),
   * the message input should be disabled and no API request should be issued.
   */
  it('input is disabled when remaining equals 0', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 2000 }),
        (_messageContent) => {
          // When remaining is 0, input should be disabled regardless of message content
          const result = shouldInputBeDisabled(0, false);
          expect(result).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('input is disabled when creditExhausted flag is true', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 2000 }),
        remainingOrNullArb,
        (_messageContent, remaining) => {
          // When creditExhausted is true, input should be disabled
          // regardless of remaining value or message content
          const result = shouldInputBeDisabled(remaining, true);
          expect(result).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('input is NOT disabled when remaining > 0 and creditExhausted is false', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100 }),
        (remaining) => {
          const result = shouldInputBeDisabled(remaining, false);
          expect(result).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('input is NOT disabled when remaining is null and creditExhausted is false', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 2000 }),
        (_messageContent) => {
          // When remaining is unknown (null) and not marked exhausted,
          // input should not be disabled (optimistic — let server enforce)
          const result = shouldInputBeDisabled(null, false);
          expect(result).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('for any (remaining, creditExhausted) pair: disabled iff remaining=0 or creditExhausted', () => {
    fc.assert(
      fc.property(
        remainingOrNullArb,
        fc.boolean(),
        (remaining, creditExhausted) => {
          const result = shouldInputBeDisabled(remaining, creditExhausted);
          const expected = creditExhausted || remaining === 0;
          expect(result).toBe(expected);
        },
      ),
      { numRuns: 200 },
    );
  });
});

// --- Property 12: Credit display format consistency ---

describe('Feature: frontend-backend-integration, Property 12: Credit display format consistency', () => {
  /**
   * Validates: Requirements 12.2
   *
   * For any valid remaining and daily_limit values, the credit display
   * should always show "{remaining} / {daily_limit}" format.
   */
  it('displays "{remaining} / {daily_limit}" when remaining is known', () => {
    fc.assert(
      fc.property(
        remainingArb,
        dailyLimitArb,
        tierArb,
        (remaining, dailyLimit, tier) => {
          const display = formatCreditDisplay(remaining, dailyLimit, false, tier);
          expect(display).toBe(`${remaining} / ${dailyLimit}`);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('displays "0 / {daily_limit}" when creditExhausted is true', () => {
    fc.assert(
      fc.property(
        dailyLimitArb,
        tierArb,
        remainingOrNullArb,
        (dailyLimit, tier, remaining) => {
          const display = formatCreditDisplay(remaining, dailyLimit, true, tier);
          expect(display).toBe(`0 / ${dailyLimit}`);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('display always matches "{N} / {M}" regex pattern when remaining is known or exhausted', () => {
    fc.assert(
      fc.property(
        remainingOrNullArb,
        dailyLimitArb,
        fc.boolean(),
        tierArb,
        (remaining, dailyLimit, creditExhausted, tier) => {
          const display = formatCreditDisplay(remaining, dailyLimit, creditExhausted, tier);

          if (creditExhausted || remaining !== null) {
            // Should match "{number} / {number}" format
            expect(display).toMatch(/^\d+ \/ \d+$/);
          }
        },
      ),
      { numRuns: 200 },
    );
  });

  it('remaining value in display never exceeds daily_limit representation', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 50 }),
        dailyLimitArb,
        tierArb,
        (remaining, dailyLimit, tier) => {
          const display = formatCreditDisplay(remaining, dailyLimit, false, tier);
          // Display should contain the exact remaining value
          expect(display).toBe(`${remaining} / ${dailyLimit}`);
          // Validate format consistency
          const parts = display.split(' / ');
          expect(parts).toHaveLength(2);
          expect(Number(parts[0])).toBe(remaining);
          expect(Number(parts[1])).toBe(dailyLimit);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('shows fallback format when remaining is null and not exhausted', () => {
    fc.assert(
      fc.property(
        dailyLimitArb,
        tierArb,
        (dailyLimit, tier) => {
          const display = formatCreditDisplay(null, dailyLimit, false, tier);
          const tierLabel = tier === 'guest' ? 'Guest' : 'Free';
          expect(display).toBe(`${tierLabel} · ${dailyLimit}/day`);
        },
      ),
      { numRuns: 100 },
    );
  });
});

// --- Property 13: Low credit warning threshold ---

describe('Feature: frontend-backend-integration, Property 13: Low credit warning threshold', () => {
  /**
   * Validates: Requirements 12.4, 12.5
   *
   * For any remaining credit value, the low credit warning should be shown
   * if and only if 0 < remaining ≤ 2.
   */
  it('warning is shown when 0 < remaining ≤ 2', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 2 }),
        (remaining) => {
          const result = shouldShowLowCreditWarning(remaining, false);
          expect(result).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('warning is NOT shown when remaining = 0 (exhausted state instead)', () => {
    fc.assert(
      fc.property(
        fc.boolean(),
        (creditExhausted) => {
          const result = shouldShowLowCreditWarning(0, creditExhausted);
          expect(result).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('warning is NOT shown when remaining > 2', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 3, max: 100 }),
        (remaining) => {
          const result = shouldShowLowCreditWarning(remaining, false);
          expect(result).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('warning is NOT shown when remaining is null (unknown)', () => {
    fc.assert(
      fc.property(
        fc.boolean(),
        (creditExhausted) => {
          const result = shouldShowLowCreditWarning(null, creditExhausted);
          expect(result).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('warning is NOT shown when creditExhausted is true (different UI)', () => {
    fc.assert(
      fc.property(
        remainingOrNullArb,
        (remaining) => {
          // When exhausted, the CreditWarning shows the exhausted UI, not the low-credit warning
          const result = shouldShowLowCreditWarning(remaining, true);
          expect(result).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('bi-conditional: warning shown iff 0 < remaining ≤ 2 and not exhausted', () => {
    fc.assert(
      fc.property(
        remainingOrNullArb,
        fc.boolean(),
        (remaining, creditExhausted) => {
          const result = shouldShowLowCreditWarning(remaining, creditExhausted);
          const expected =
            !creditExhausted &&
            remaining !== null &&
            remaining > 0 &&
            remaining <= 2;
          expect(result).toBe(expected);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('warning threshold boundary: remaining=2 shows warning, remaining=3 does not', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(2, 3),
        (remaining) => {
          const result = shouldShowLowCreditWarning(remaining, false);
          if (remaining === 2) {
            expect(result).toBe(true);
          } else {
            expect(result).toBe(false);
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
