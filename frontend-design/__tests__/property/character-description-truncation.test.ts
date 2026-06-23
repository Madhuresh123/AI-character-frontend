/**
 * Property 9: Character description truncation
 *
 * For any character description string, the Character_Catalog rendering SHALL
 * display the full string if its length is 120 characters or fewer, or truncate
 * it to exactly 120 characters followed by an ellipsis ("…") if longer.
 *
 * Feature: frontend-backend-integration, Property 9: Character description truncation
 * Validates: Requirements 9.2
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { truncateDescription } from '@/utils/format';

describe('Feature: frontend-backend-integration, Property 9: Character description truncation', () => {
  /**
   * Validates: Requirements 9.2
   */

  it('returns the full string when length is ≤ 120 characters', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 120 }),
        (description) => {
          const result = truncateDescription(description);
          expect(result).toBe(description);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('truncates to exactly 120 characters + "…" when length is > 120 characters', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 121, maxLength: 500 }),
        (description) => {
          const result = truncateDescription(description);

          // Result should be exactly 121 characters (120 + ellipsis)
          expect(result.length).toBe(121);

          // Last character should be the ellipsis
          expect(result[120]).toBe('…');

          // First 120 characters should match the original
          expect(result.slice(0, 120)).toBe(description.slice(0, 120));
        },
      ),
      { numRuns: 200 },
    );
  });

  it('for any string, the result is either the original or a truncation with ellipsis', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 500 }),
        (description) => {
          const result = truncateDescription(description);

          if (description.length <= 120) {
            // Should be identical to original
            expect(result).toBe(description);
            expect(result.length).toBe(description.length);
          } else {
            // Should be truncated: exactly 120 chars of original + ellipsis
            expect(result).toBe(description.slice(0, 120) + '…');
            expect(result.length).toBe(121);
          }
        },
      ),
      { numRuns: 200 },
    );
  });

  it('truncation preserves the first 120 characters exactly', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 121, maxLength: 500 }),
        (description) => {
          const result = truncateDescription(description);

          // The truncated result (minus ellipsis) equals the first 120 of input
          const withoutEllipsis = result.slice(0, -1);
          expect(withoutEllipsis).toBe(description.slice(0, 120));
        },
      ),
      { numRuns: 100 },
    );
  });

  it('handles exactly 120 characters (boundary) without truncation', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 120, maxLength: 120 }),
        (description) => {
          const result = truncateDescription(description);
          expect(result).toBe(description);
          expect(result.length).toBe(120);
          // Should NOT end with ellipsis
          expect(result.endsWith('…')).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('handles exactly 121 characters (boundary) with truncation', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 121, maxLength: 121 }),
        (description) => {
          const result = truncateDescription(description);
          expect(result.length).toBe(121);
          expect(result.endsWith('…')).toBe(true);
          expect(result.slice(0, 120)).toBe(description.slice(0, 120));
        },
      ),
      { numRuns: 100 },
    );
  });

  it('supports custom maxLength parameter', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 500 }),
        fc.integer({ min: 1, max: 300 }),
        (description, maxLength) => {
          const result = truncateDescription(description, maxLength);

          if (description.length <= maxLength) {
            expect(result).toBe(description);
          } else {
            expect(result).toBe(description.slice(0, maxLength) + '…');
            expect(result.length).toBe(maxLength + 1);
          }
        },
      ),
      { numRuns: 200 },
    );
  });
});
