/**
 * Property 3: Structured error object completeness
 * Property 4: API response parsing correctness
 *
 * Property 3: For any Backend_API error response conforming to
 * { "error": { "code": "string", "message": "string", "details": {} } },
 * the API_Client SHALL correctly extract the error code, error message, and details.
 * When a request fails after all retry attempts, the rejected error object SHALL contain
 * the HTTP status code, the extracted error code, the error message, and the original request URL.
 *
 * Property 4: For any success response (direct object, no wrapper) or error response,
 * the API_Client SHALL correctly parse them without data loss.
 *
 * Feature: frontend-backend-integration, Property 3: Structured error object completeness
 * Feature: frontend-backend-integration, Property 4: API response parsing correctness
 * Validates: Requirements 3.7, 3.9
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import apiClient, { ApiClientError, _resetRefreshState } from '@/services/api-client';

// --- Test Setup ---

let mock: MockAdapter;

beforeEach(() => {
  // Use delayResponse: 0 and onNoMatch: throwException for predictable test behavior
  mock = new MockAdapter(apiClient, { onNoMatch: 'throwException' });
  _resetRefreshState();
});

afterEach(() => {
  mock.restore();
});

// --- Generators ---

/**
 * Generate valid HTTP error status codes (4xx and 5xx) excluding:
 * - 401 (handled by token refresh interceptor)
 * - 502/503 (handled by axios-retry, would need 4 mocked responses to exhaust retries)
 */
const httpErrorStatusArb = fc.oneof(
  fc.constantFrom(400, 403, 404, 405, 406, 408, 409, 410, 422, 429),
  fc.constantFrom(500, 504, 505),
);

/**
 * Generate random but plausible error codes (UPPER_SNAKE_CASE style).
 */
const errorCodeArb = fc.stringMatching(/^[A-Z][A-Z0-9_]{2,30}$/);

/**
 * Generate random error messages (non-empty strings without special characters that could break JSON).
 */
const errorMessageArb = fc.string({ minLength: 1, maxLength: 200 }).filter((s) => s.trim().length > 0);

/**
 * Generate random details objects (shallow key-value pairs).
 */
const errorDetailsArb = fc.dictionary(
  fc.string({ minLength: 1, maxLength: 20 }).filter((s) => /^[a-zA-Z_]\w*$/.test(s)),
  fc.oneof(fc.string({ maxLength: 50 }), fc.integer(), fc.boolean(), fc.constant(null)),
  { minKeys: 0, maxKeys: 5 },
);

/**
 * Generate random valid URL paths (simple, no special regex chars).
 */
const urlPathArb = fc
  .array(fc.stringMatching(/^[a-z0-9]{1,10}$/), { minLength: 1, maxLength: 4 })
  .map((segments) => '/test-' + segments.join('/'));

/**
 * Generate random success response data (direct objects, no wrapper).
 * Simulates various types of data the backend might return.
 */
const successDataArb = fc.oneof(
  // Simple object with string values
  fc.record({
    id: fc.string({ minLength: 1, maxLength: 36 }),
    name: fc.string({ minLength: 1, maxLength: 50 }),
    status: fc.constantFrom('active', 'inactive', 'pending'),
  }),
  // Object with nested arrays
  fc.record({
    id: fc.string({ minLength: 1, maxLength: 36 }),
    name: fc.string({ minLength: 1, maxLength: 50 }),
    items: fc.array(fc.string({ minLength: 1, maxLength: 20 }), { minLength: 0, maxLength: 5 }),
  }),
  // Object with numeric values
  fc.record({
    total: fc.nat({ max: 10000 }),
    page: fc.nat({ max: 100 }),
    page_size: fc.nat({ max: 100 }),
  }),
);

// --- Property Tests ---

describe('Feature: frontend-backend-integration, Property 3: Structured error object completeness', () => {
  /**
   * Validates: Requirements 3.7, 3.9
   *
   * For any error response with a structured error body, the API client must
   * produce an ApiClientError with all four fields populated correctly.
   */
  it('all failed requests produce error objects with status, code, message, and requestURL', async () => {
    await fc.assert(
      fc.asyncProperty(
        httpErrorStatusArb,
        errorCodeArb,
        errorMessageArb,
        errorDetailsArb,
        urlPathArb,
        async (status, code, message, details, urlPath) => {
          // Set up mock to respond with the structured error format
          mock.onGet(urlPath).replyOnce(status, {
            error: {
              code,
              message,
              details,
            },
          });

          try {
            await apiClient.get(urlPath);
            // Should not reach here — the request should fail
            return false;
          } catch (err: unknown) {
            const apiError = err as ApiClientError;

            // Verify all four required fields are present and correct
            return (
              apiError.status === status &&
              apiError.code === code &&
              apiError.message === message &&
              apiError.requestURL === urlPath
            );
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it('error objects have correct types for all fields', async () => {
    await fc.assert(
      fc.asyncProperty(
        httpErrorStatusArb,
        errorCodeArb,
        errorMessageArb,
        errorDetailsArb,
        urlPathArb,
        async (status, code, message, details, urlPath) => {
          mock.onGet(urlPath).replyOnce(status, {
            error: { code, message, details },
          });

          try {
            await apiClient.get(urlPath);
            return false;
          } catch (err: unknown) {
            const apiError = err as ApiClientError;

            // status is a number
            if (typeof apiError.status !== 'number') return false;
            // code is a non-empty string
            if (typeof apiError.code !== 'string' || apiError.code.length === 0) return false;
            // message is a non-empty string
            if (typeof apiError.message !== 'string' || apiError.message.length === 0) return false;
            // requestURL is a non-empty string
            if (typeof apiError.requestURL !== 'string' || apiError.requestURL.length === 0) return false;

            return true;
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it('network errors produce error objects with status null and NETWORK_ERROR code', async () => {
    await fc.assert(
      fc.asyncProperty(urlPathArb, async (urlPath) => {
        // Network errors trigger 3 retries, so we need to mock 4 responses (1 original + 3 retries)
        mock.onGet(urlPath).reply(() => {
          return Promise.reject(new Error('Network Error'));
        });

        try {
          await apiClient.get(urlPath);
          return false;
        } catch (err: unknown) {
          const apiError = err as ApiClientError;

          // Network errors have null status
          if (apiError.status !== null) return false;
          // Network errors get NETWORK_ERROR code
          if (apiError.code !== 'NETWORK_ERROR') return false;
          // Message should be a non-empty string
          if (typeof apiError.message !== 'string' || apiError.message.length === 0) return false;
          // requestURL should be present
          if (typeof apiError.requestURL !== 'string') return false;

          return true;
        }
      }),
      { numRuns: 100 },
    );
  });

  it('timeout errors produce error objects with status null and TIMEOUT code', async () => {
    await fc.assert(
      fc.asyncProperty(urlPathArb, async (urlPath) => {
        // Timeout errors trigger retries too, so mock persistent timeouts
        mock.onGet(urlPath).timeout();

        try {
          await apiClient.get(urlPath);
          return false;
        } catch (err: unknown) {
          const apiError = err as ApiClientError;

          // Timeout errors have null status
          if (apiError.status !== null) return false;
          // Timeout errors get TIMEOUT code
          if (apiError.code !== 'TIMEOUT') return false;
          // Message should be a non-empty string
          if (typeof apiError.message !== 'string' || apiError.message.length === 0) return false;
          // requestURL should be present
          if (typeof apiError.requestURL !== 'string') return false;

          return true;
        }
      }),
      { numRuns: 100 },
    );
  });
});

describe('Feature: frontend-backend-integration, Property 4: API response parsing correctness', () => {
  /**
   * Validates: Requirements 3.7, 3.9
   *
   * For any success response (direct object, no wrapper), the API client
   * passes it through without data loss.
   */
  it('success responses are passed through without data loss', async () => {
    await fc.assert(
      fc.asyncProperty(successDataArb, urlPathArb, async (data, urlPath) => {
        // Mock a successful response with direct data (no wrapper)
        mock.onGet(urlPath).replyOnce(200, data);

        const response = await apiClient.get(urlPath);

        // The response data should exactly match what was sent (deep equality)
        return JSON.stringify(response.data) === JSON.stringify(data);
      }),
      { numRuns: 100 },
    );
  });

  it('error responses are correctly parsed extracting code and message without data loss', async () => {
    await fc.assert(
      fc.asyncProperty(
        httpErrorStatusArb,
        errorCodeArb,
        errorMessageArb,
        errorDetailsArb,
        urlPathArb,
        async (status, code, message, details, urlPath) => {
          const errorBody = {
            error: { code, message, details },
          };

          mock.onGet(urlPath).replyOnce(status, errorBody);

          try {
            await apiClient.get(urlPath);
            return false;
          } catch (err: unknown) {
            const apiError = err as ApiClientError;

            // The extracted code and message must match the input exactly (no data loss)
            return apiError.code === code && apiError.message === message;
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it('error responses with missing or malformed error fields default gracefully without throwing', async () => {
    await fc.assert(
      fc.asyncProperty(
        httpErrorStatusArb,
        urlPathArb,
        fc.oneof(
          // Empty error object
          fc.constant({ error: {} }),
          // Missing code field
          fc.record({
            error: fc.record({
              message: errorMessageArb,
              details: fc.constant({}),
            }),
          }),
          // Missing message field
          fc.record({
            error: fc.record({
              code: errorCodeArb,
              details: fc.constant({}),
            }),
          }),
          // No error key at all
          fc.constant({ other_field: 'value' }),
          // Empty body
          fc.constant({}),
        ),
        async (status, urlPath, malformedBody) => {
          mock.onGet(urlPath).replyOnce(status, malformedBody);

          try {
            await apiClient.get(urlPath);
            return false;
          } catch (err: unknown) {
            const apiError = err as ApiClientError;

            // Even with malformed bodies, we should always get a valid structured error
            if (apiError.status !== status) return false;
            if (typeof apiError.code !== 'string' || apiError.code.length === 0) return false;
            if (typeof apiError.message !== 'string' || apiError.message.length === 0) return false;
            if (typeof apiError.requestURL !== 'string') return false;

            return true;
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it('success responses with various HTTP 2xx status codes pass through correctly', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(200, 201, 202),
        successDataArb,
        urlPathArb,
        async (status, data, urlPath) => {
          mock.onPost(urlPath).replyOnce(status, data);

          const response = await apiClient.post(urlPath, { some: 'payload' });

          // Status preserved and data passed through without modification
          return (
            response.status === status &&
            JSON.stringify(response.data) === JSON.stringify(data)
          );
        },
      ),
      { numRuns: 100 },
    );
  });
});
