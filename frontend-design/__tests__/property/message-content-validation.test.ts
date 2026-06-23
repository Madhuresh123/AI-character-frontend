/**
 * Property 11: Message content validation
 *
 * For any input string submitted via the chat message input, the Chat_Engine
 * SHALL accept the message if and only if the trimmed content length is between
 * 1 and 2000 characters (inclusive). Empty strings, whitespace-only strings,
 * and strings exceeding 2000 characters after trimming SHALL be rejected
 * without issuing an API request.
 *
 * Feature: frontend-backend-integration, Property 11: Message content validation
 * Validates: Requirements 11.1, 11.2
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { validateMessageContent } from '@/utils/validation';

// --- Helper: reference implementation of the validation rule ---
function isValidMessageContent(content: string): boolean {
  const trimmedLength = content.trim().length;
  return trimmedLength >= 1 && trimmedLength <= 2000;
}

// --- Generators ---

/**
 * Generates a valid message: trimmed length between 1 and 2000 characters.
 * Wraps a non-whitespace core with optional leading/trailing whitespace.
 */
const validMessageArb = fc
  .tuple(
    fc.string({ minLength: 1, maxLength: 2000, unit: 'grapheme' }),
    fc.string({ minLength: 0, maxLength: 10 }),
    fc.string({ minLength: 0, maxLength: 10 }),
  )
  .map(([core, leadingWs, trailingWs]) => {
    // Ensure core has at least one non-whitespace character
    const nonWsCore = core.replace(/^\s+|\s+$/g, '') || 'a';
    // Truncate to 2000 if needed
    const truncated = nonWsCore.length > 2000 ? nonWsCore.slice(0, 2000) : nonWsCore;
    const leading = leadingWs.replace(/\S/g, ' ');
    const trailing = trailingWs.replace(/\S/g, ' ');
    return `${leading}${truncated}${trailing}`;
  })
  .filter((msg) => isValidMessageContent(msg));

/**
 * Generates an empty string.
 */
const emptyStringArb = fc.constant('');

/**
 * Generates whitespace-only strings (spaces, tabs, newlines).
 */
const whitespaceOnlyArb = fc
  .array(fc.constantFrom(' ', '\t', '\n', '\r', '  ', '\t\t'), {
    minLength: 1,
    maxLength: 50,
  })
  .map((parts) => parts.join(''));

/**
 * Generates a message that exceeds 2000 characters after trimming.
 */
const tooLongMessageArb = fc
  .string({ minLength: 2001, maxLength: 3000 })
  .filter((s) => s.trim().length > 2000);

describe('Feature: frontend-backend-integration, Property 11: Message content validation', () => {
  /**
   * Validates: Requirements 11.1, 11.2
   *
   * The bi-conditional property: accepts iff trimmed length is 1-2000.
   */
  it('accepts a message if and only if its trimmed length is between 1 and 2000 characters', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 3000 }),
        (content) => {
          const result = validateMessageContent(content);
          const expected = isValidMessageContent(content);

          expect(result.valid).toBe(expected);
        },
      ),
      { numRuns: 500 },
    );
  });

  it('always accepts messages with trimmed length between 1 and 2000', () => {
    fc.assert(
      fc.property(validMessageArb, (content) => {
        const result = validateMessageContent(content);
        expect(result.valid).toBe(true);
        expect(Object.keys(result.errors)).toHaveLength(0);
      }),
      { numRuns: 200 },
    );
  });

  it('rejects empty strings', () => {
    fc.assert(
      fc.property(emptyStringArb, (content) => {
        const result = validateMessageContent(content);
        expect(result.valid).toBe(false);
        expect(result.errors.content).toBeDefined();
      }),
      { numRuns: 100 },
    );
  });

  it('rejects whitespace-only strings', () => {
    fc.assert(
      fc.property(whitespaceOnlyArb, (content) => {
        const result = validateMessageContent(content);
        expect(result.valid).toBe(false);
        expect(result.errors.content).toBeDefined();
      }),
      { numRuns: 100 },
    );
  });

  it('rejects messages exceeding 2000 characters after trimming', () => {
    fc.assert(
      fc.property(tooLongMessageArb, (content) => {
        const result = validateMessageContent(content);
        expect(result.valid).toBe(false);
        expect(result.errors.content).toBeDefined();
      }),
      { numRuns: 100 },
    );
  });

  it('returns a content error key only when the message is invalid', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 3000 }),
        (content) => {
          const result = validateMessageContent(content);

          if (result.valid) {
            expect(result.errors.content).toBeUndefined();
          } else {
            expect(result.errors.content).toBeDefined();
            expect(typeof result.errors.content).toBe('string');
            expect(result.errors.content.length).toBeGreaterThan(0);
          }
        },
      ),
      { numRuns: 200 },
    );
  });

  it('validates based on trimmed content, ignoring leading/trailing whitespace', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 100 }),
        fc.nat({ max: 20 }),
        fc.nat({ max: 20 }),
        (core, leadSpaces, trailSpaces) => {
          // Only use non-whitespace core characters
          const nonWsCore = core.replace(/\s/g, 'x') || 'x';
          const leading = ' '.repeat(leadSpaces);
          const trailing = ' '.repeat(trailSpaces);
          const withWhitespace = `${leading}${nonWsCore}${trailing}`;
          const withoutWhitespace = nonWsCore;

          const resultWith = validateMessageContent(withWhitespace);
          const resultWithout = validateMessageContent(withoutWhitespace);

          // Both should produce the same validation result
          expect(resultWith.valid).toBe(resultWithout.valid);
        },
      ),
      { numRuns: 200 },
    );
  });
});
