/**
 * Property 2: Token refresh request deduplication
 *
 * For any number N of concurrent API requests that receive HTTP 401 responses
 * while a token refresh is in progress, the API_Client SHALL issue exactly one
 * POST /api/auth/refresh request and SHALL retry all N original requests with
 * the new access_token after the refresh completes.
 *
 * Feature: frontend-backend-integration, Property 2: Token refresh request deduplication
 * Validates: Requirements 3.5, 6.6
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { configureStore } from '@reduxjs/toolkit';
import authReducer, { setUser } from '@/store/slices/authSlice';
import uiReducer from '@/store/slices/uiSlice';

/**
 * We test the token refresh deduplication logic by creating a fresh API client
 * instance with interceptors for each test run. This mirrors the logic in
 * src/services/api-client.ts but avoids shared module-level state between iterations.
 */

function createTestStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      ui: uiReducer,
    },
  });
}

type TestStore = ReturnType<typeof createTestStore>;

// Helper to create a fresh API client with interceptors (mirrors src/services/api-client.ts)
function createTestApiClient(store: TestStore) {
  const client = axios.create({
    baseURL: 'http://localhost:8000/api',
    timeout: 30000,
    withCredentials: true,
    headers: { 'Content-Type': 'application/json' },
  });

  // Token refresh state (per-client instance — isolated per test iteration)
  let isRefreshing = false;
  let requestQueue: Array<{
    resolve: (token: string) => void;
    reject: (error: unknown) => void;
  }> = [];
  const MAX_QUEUED_REQUESTS = 10;

  function processQueue(newToken: string): void {
    requestQueue.forEach(({ resolve }) => resolve(newToken));
    requestQueue = [];
  }

  function rejectQueue(error: unknown): void {
    requestQueue.forEach(({ reject }) => reject(error));
    requestQueue = [];
  }

  // Request interceptor: attach Bearer token from store
  client.interceptors.request.use((config) => {
    const { accessToken } = store.getState().auth;
    if (accessToken && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  });

  // Response interceptor: token refresh with request queue
  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config as typeof error.config & {
        _retry?: boolean;
      };

      // Only handle 401 responses that are NOT from the refresh endpoint
      // and have NOT already been retried
      if (
        error.response?.status !== 401 ||
        !originalRequest ||
        originalRequest._retry ||
        originalRequest.url === '/v1/auth/refresh'
      ) {
        return Promise.reject(error);
      }

      // If a refresh is already in progress, queue this request
      if (isRefreshing) {
        if (requestQueue.length >= MAX_QUEUED_REQUESTS) {
          return Promise.reject(error);
        }

        return new Promise<string>((resolve, reject) => {
          requestQueue.push({ resolve, reject });
        }).then((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          originalRequest._retry = true;
          return client(originalRequest);
        });
      }

      // Start the refresh flow — exactly one refresh request
      isRefreshing = true;
      originalRequest._retry = true;

      try {
        const refreshResponse = await client.post('/v1/auth/refresh', {}, {
          withCredentials: true,
          timeout: 30000,
        });

        const { access_token } = refreshResponse.data as {
          access_token: string;
          token_type: string;
        };

        // Update the Redux store with the new access token
        const currentUser = store.getState().auth.user;
        if (currentUser) {
          store.dispatch(setUser({ user: currentUser, accessToken: access_token }));
        }

        // Retry the original request with the new token
        originalRequest.headers.Authorization = `Bearer ${access_token}`;

        // Resolve all queued requests with the new token
        processQueue(access_token);

        return client(originalRequest);
      } catch (refreshError) {
        // Refresh failed — reject all queued requests
        rejectQueue(refreshError);
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }
  );

  return client;
}

describe('Feature: frontend-backend-integration, Property 2: Token refresh request deduplication', () => {
  /**
   * Validates: Requirements 3.5, 6.6
   *
   * Property: N concurrent 401 responses result in exactly 1 refresh call
   * and all N original requests are retried successfully.
   */
  it('N concurrent 401 responses result in exactly 1 refresh call and N retried requests', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 10 }),
        async (n) => {
          // Fresh store and client per iteration
          const store = createTestStore();
          store.dispatch(setUser({
            user: { id: 'user-1', name: 'Test', email: 'test@example.com', tier: 'free' },
            accessToken: 'expired-token',
          }));

          const client = createTestApiClient(store);
          const mock = new MockAdapter(client);

          let refreshCallCount = 0;
          const newToken = 'new-valid-token-abc123';

          // Track per-endpoint call counts to distinguish first call (401) from retry (200)
          const callCounts = new Map<string, number>();

          // Mock: all /v1/data/{i} endpoints return 401 on first call, 200 on retry
          for (let i = 0; i < n; i++) {
            const path = `/v1/data/${i}`;
            callCounts.set(path, 0);
            mock.onGet(path).reply(() => {
              const count = (callCounts.get(path) || 0) + 1;
              callCounts.set(path, count);
              if (count === 1) {
                return [401, { error: { code: 'TOKEN_EXPIRED', message: 'Token expired' } }];
              }
              return [200, { data: `response-${i}` }];
            });
          }

          // Mock: refresh endpoint returns new token
          mock.onPost('/v1/auth/refresh').reply(() => {
            refreshCallCount++;
            return [200, { access_token: newToken, token_type: 'bearer' }];
          });

          // Fire N concurrent requests
          const promises = Array.from({ length: n }, (_, i) =>
            client.get(`/v1/data/${i}`)
          );

          const results = await Promise.all(promises);

          // Assertion 1: Exactly 1 refresh call regardless of N concurrent 401s
          expect(refreshCallCount).toBe(1);

          // Assertion 2: All N requests were retried and succeeded
          expect(results).toHaveLength(n);
          for (const result of results) {
            expect(result.status).toBe(200);
          }

          // Assertion 3: Each endpoint was called exactly twice (401 + retry)
          for (let i = 0; i < n; i++) {
            expect(callCounts.get(`/v1/data/${i}`)).toBe(2);
          }

          mock.restore();
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Validates: Requirements 3.5, 6.6
   *
   * Property: When refresh fails, all N queued requests are rejected
   * and still only 1 refresh call is made.
   */
  it('refresh failure rejects all N queued requests with exactly 1 refresh attempt', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 2, max: 10 }),
        async (n) => {
          const store = createTestStore();
          store.dispatch(setUser({
            user: { id: 'user-1', name: 'Test', email: 'test@example.com', tier: 'free' },
            accessToken: 'expired-token',
          }));

          const client = createTestApiClient(store);
          const mock = new MockAdapter(client);

          let refreshCallCount = 0;

          // Mock: all endpoints always return 401
          for (let i = 0; i < n; i++) {
            mock.onGet(`/v1/data/${i}`).reply(401, {
              error: { code: 'TOKEN_EXPIRED', message: 'Token expired' },
            });
          }

          // Mock: refresh endpoint fails with 401
          mock.onPost('/v1/auth/refresh').reply(() => {
            refreshCallCount++;
            return [401, { error: { code: 'REFRESH_FAILED', message: 'Refresh token invalid' } }];
          });

          // Fire N concurrent requests, catch all rejections
          const results = await Promise.allSettled(
            Array.from({ length: n }, (_, i) =>
              client.get(`/v1/data/${i}`)
            )
          );

          // Assertion 1: Exactly 1 refresh call even when it fails
          expect(refreshCallCount).toBe(1);

          // Assertion 2: All N requests are rejected (none succeed)
          for (const result of results) {
            expect(result.status).toBe('rejected');
          }

          mock.restore();
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Validates: Requirements 3.5, 6.6
   *
   * Property: After refresh completes, all retried requests carry the new access token
   * in their Authorization header.
   */
  it('all retried requests carry the new access token after refresh', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 10 }),
        async (n) => {
          const store = createTestStore();
          store.dispatch(setUser({
            user: { id: 'user-1', name: 'Test', email: 'test@example.com', tier: 'free' },
            accessToken: 'expired-token',
          }));

          const client = createTestApiClient(store);
          const mock = new MockAdapter(client);

          const newToken = 'refreshed-token-xyz789';
          const capturedAuthHeaders: string[] = [];
          const callCounts = new Map<string, number>();

          // Mock endpoints: 401 first, then capture Authorization header on retry
          for (let i = 0; i < n; i++) {
            const path = `/v1/data/${i}`;
            callCounts.set(path, 0);
            mock.onGet(path).reply((config) => {
              const count = (callCounts.get(path) || 0) + 1;
              callCounts.set(path, count);
              if (count === 1) {
                return [401, { error: { code: 'TOKEN_EXPIRED', message: 'Token expired' } }];
              }
              // Capture the Authorization header on the retried request
              capturedAuthHeaders.push(config.headers?.Authorization as string);
              return [200, { data: `ok-${i}` }];
            });
          }

          // Mock: refresh returns the known token
          mock.onPost('/v1/auth/refresh').reply(200, {
            access_token: newToken,
            token_type: 'bearer',
          });

          // Fire N concurrent requests
          const promises = Array.from({ length: n }, (_, i) =>
            client.get(`/v1/data/${i}`)
          );

          await Promise.all(promises);

          // Assertion: All retried requests have the correct Bearer token
          expect(capturedAuthHeaders).toHaveLength(n);
          for (const header of capturedAuthHeaders) {
            expect(header).toBe(`Bearer ${newToken}`);
          }

          mock.restore();
        }
      ),
      { numRuns: 100 }
    );
  });
});
