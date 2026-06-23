/**
 * Property 10: Message chronological ordering
 *
 * For any set of messages with created_at timestamps (in any input order),
 * the rendered messages SHALL be in ascending chronological order
 * (oldest first, newest last).
 *
 * Feature: frontend-backend-integration, Property 10: Message chronological ordering
 * Validates: Requirements 10.4
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import type { Message } from '@/types/chat.types';

/**
 * Sorting logic extracted from MessageList component.
 * MessageList sorts messages as:
 *   [...messages].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
 */
function sortMessagesChronologically(messages: Message[]): Message[] {
  return [...messages].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
}

/**
 * Arbitrary: generates a valid ISO 8601 date string within a reasonable range.
 * Uses integer timestamps to avoid invalid date issues with fc.date() in fast-check v4.
 */
const MIN_TIMESTAMP = new Date('2020-01-01T00:00:00.000Z').getTime();
const MAX_TIMESTAMP = new Date('2030-12-31T23:59:59.999Z').getTime();

const isoDateArb = fc
  .integer({ min: MIN_TIMESTAMP, max: MAX_TIMESTAMP })
  .map((ts) => new Date(ts).toISOString());

/**
 * Arbitrary: generates a Message object with random fields and a random created_at timestamp.
 */
const messageArb: fc.Arbitrary<Message> = fc.record({
  id: fc.uuid(),
  session_id: fc.uuid(),
  role: fc.constantFrom('user' as const, 'assistant' as const),
  content: fc.string({ minLength: 1, maxLength: 200 }),
  created_at: isoDateArb,
});

/**
 * Arbitrary: generates an array of messages (1 to 50 messages).
 */
const messagesArrayArb = fc.array(messageArb, { minLength: 1, maxLength: 50 });

describe('Feature: frontend-backend-integration, Property 10: Message chronological ordering', () => {
  /**
   * Validates: Requirements 10.4
   */

  it('sorted messages are in ascending chronological order by created_at', () => {
    fc.assert(
      fc.property(messagesArrayArb, (messages) => {
        const sorted = sortMessagesChronologically(messages);

        // Every consecutive pair must satisfy: earlier.created_at <= later.created_at
        for (let i = 1; i < sorted.length; i++) {
          const prevTime = new Date(sorted[i - 1].created_at).getTime();
          const currTime = new Date(sorted[i].created_at).getTime();
          expect(currTime).toBeGreaterThanOrEqual(prevTime);
        }
      }),
      { numRuns: 200 },
    );
  });

  it('sorting preserves all original messages (no messages lost or duplicated)', () => {
    fc.assert(
      fc.property(messagesArrayArb, (messages) => {
        const sorted = sortMessagesChronologically(messages);

        // Same length
        expect(sorted.length).toBe(messages.length);

        // Same set of message IDs
        const originalIds = messages.map((m) => m.id).sort();
        const sortedIds = sorted.map((m) => m.id).sort();
        expect(sortedIds).toEqual(originalIds);
      }),
      { numRuns: 200 },
    );
  });

  it('sorting does not mutate the original messages array', () => {
    fc.assert(
      fc.property(messagesArrayArb, (messages) => {
        const originalCopy = [...messages];
        sortMessagesChronologically(messages);

        // Original array should be unchanged
        expect(messages).toEqual(originalCopy);
      }),
      { numRuns: 200 },
    );
  });

  it('sorting a single message returns that same message', () => {
    fc.assert(
      fc.property(messageArb, (message) => {
        const sorted = sortMessagesChronologically([message]);
        expect(sorted.length).toBe(1);
        expect(sorted[0]).toEqual(message);
      }),
      { numRuns: 100 },
    );
  });

  it('sorting an already-sorted array produces the same order', () => {
    fc.assert(
      fc.property(messagesArrayArb, (messages) => {
        const sorted = sortMessagesChronologically(messages);
        const doubleSorted = sortMessagesChronologically(sorted);

        // Idempotency: sorting an already sorted array keeps the same order
        expect(doubleSorted.map((m) => m.id)).toEqual(sorted.map((m) => m.id));
      }),
      { numRuns: 200 },
    );
  });

  it('the first message has the earliest timestamp and the last has the latest', () => {
    fc.assert(
      fc.property(messagesArrayArb, (messages) => {
        const sorted = sortMessagesChronologically(messages);

        const firstTime = new Date(sorted[0].created_at).getTime();
        const lastTime = new Date(sorted[sorted.length - 1].created_at).getTime();

        // First should be <= last
        expect(firstTime).toBeLessThanOrEqual(lastTime);

        // First should be <= all others
        for (const msg of sorted) {
          expect(new Date(msg.created_at).getTime()).toBeGreaterThanOrEqual(firstTime);
        }

        // Last should be >= all others
        for (const msg of sorted) {
          expect(new Date(msg.created_at).getTime()).toBeLessThanOrEqual(lastTime);
        }
      }),
      { numRuns: 200 },
    );
  });
});
