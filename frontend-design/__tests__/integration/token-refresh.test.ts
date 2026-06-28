/**
 * Integration Test: Token Refresh Flow
 *
 * Tests the token refresh interceptor:
 * - API call gets 401 → interceptor calls refresh → gets new token → retries original request
 * - Refresh fails → clear auth state
 * - Concurrent 401s queue and resolve after single refresh
 *
 * Validates: Requirements 6.3, 3.4, 3.5
 */
import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import axios from 'axios';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import authReducer, { setUser, clearAuth } from '@/store/slices/authSlice';
import uiReducer from '@/store/slices/uiSlice';

// ─── MSW Server ────────────────────────────────────────────────────────────────

const API_BASE = 'http://localhost:8000/api';

let refreshCallCount = 0;

const server = setupServer(
  // Protected endpoint that requires auth
  http.get(`${API_BASE}/v1/protected/data`, ({ request }) => {
    const authHeader = request.headers.get('Authorization');

    if (authHeader === 'Bearer valid-token' || authHeader === 'Bearer refreshed-token') {
      return HttpResponse.json({ data: 'secret-data' });
    }

    return HttpResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'Token expired', details: {} } },
      { status: 401 }
    );
  }),

  // Refresh endpoint
  http.post(`${API_BASE}/v1/auth/refresh`, () => {
    refreshCallCount++;
    return HttpResponse.json(
      { access_token: 'refreshed-token', token_type: 'bearer' },
      { status: 200 }
    );
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'bypass' }));
afterEach(() => {
  server.resetHandlers();
  refreshCallCount = 0;
});
afterAll(() => server.close());

// ─── Test Helpers ──────────────────────────────────────────────────────────────

function createTestStore(initialToken: string | null = 'expired-token') {
  const store = configureStore({
    reducer: {
      auth: authReducer,
      ui: uiReducer,
    },
  });

  if (initialToken) {
    store.dispatch(setUser({
      user: { id: 'user-1', name: 'Test', email: 'test@test.com', tier: 'free' },
      accessToken: initialToken,
    }));
  }

  return store;
}

/**
 * Creates a fresh Axios client with the same interceptor pattern as the app's api-client.
 * We do this to isolate tests from the global singleton.
 */
function createTestApiClient(store: ReturnType<typeof createTestStore>) {
  const client = axios.create({
    baseURL: API_BASE,
    timeout: 30000,
    withCredentials: true,
  });

  // Request interceptor: attach token
  client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const { accessToken } = store.getState().auth;
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  });

  // Response interceptor: token refresh with queue
  let isRefreshing = false;
  let requestQueue: Array<{
    resolve: (token: string) => void;
    reject: (error: unknown) => void;
  }> = [];

  function processQueue(newToken: string) {
    requestQueue.forEach(({ resolve }) => resolve(newToken));
    requestQueue = [];
  }

  function rejectQueue(error: unknown) {
    requestQueue.forEach(({ reject }) => reject(error));
    requestQueue = [];
  }

  client.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

      if (
        error.response?.status !== 401 ||
        !originalRequest ||
        originalRequest._retry ||
        originalRequest.url?.includes('/v1/auth/refresh')
      ) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        if (requestQueue.length >= 10) {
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

      isRefreshing = true;
      originalRequest._retry = true;

      try {
        const refreshResponse = await axios.post(
          `${API_BASE}/v1/auth/refresh`,
          {},
          { withCredentials: true, timeout: 30000 }
        );

        const { access_token } = refreshResponse.data as {
          access_token: string;
          token_type: string;
        };

        const currentUser = store.getState().auth.user;
        if (currentUser) {
          store.dispatch(setUser({ user: currentUser, accessToken: access_token }));
        }

        originalRequest.headers.Authorization = `Bearer ${access_token}`;
        processQueue(access_token);

        return client(originalRequest);
      } catch (refreshError) {
        store.dispatch(clearAuth());
        rejectQueue(refreshError);
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }
  );

  return client;
}

// ─── Tests ─────────────────────────────────────────────────────────────────────

describe('Token Refresh Integration', () => {
  describe('Successful refresh flow', () => {
    it('should refresh token on 401 and retry the original request', async () => {
      const store = createTestStore('expired-token');
      const client = createTestApiClient(store);

      const response = await client.get('/v1/protected/data');

      // The original request got 401, then refresh happened, then retry succeeded
      expect(response.data).toEqual({ data: 'secret-data' });
      expect(refreshCallCount).toBe(1);

      // Store should have the new token
      expect(store.getState().auth.accessToken).toBe('refreshed-token');
    });

    it('should update auth store with refreshed token', async () => {
      const store = createTestStore('expired-token');
      const client = createTestApiClient(store);

      await client.get('/v1/protected/data');

      const authState = store.getState().auth;
      expect(authState.accessToken).toBe('refreshed-token');
      expect(authState.user).toEqual({
        id: 'user-1',
        name: 'Test',
        email: 'test@test.com',
        tier: 'free',
      });
      expect(authState.status).toBe('succeeded');
    });

    it('should deduplicate concurrent refresh requests', async () => {
      const store = createTestStore('expired-token');
      const client = createTestApiClient(store);

      // Add a small delay to the refresh to allow queuing
      server.use(
        http.post(`${API_BASE}/v1/auth/refresh`, async () => {
          refreshCallCount++;
          await new Promise((r) => setTimeout(r, 50));
          return HttpResponse.json(
            { access_token: 'refreshed-token', token_type: 'bearer' },
            { status: 200 }
          );
        })
      );
      refreshCallCount = 0;

      // Fire 5 concurrent requests that will all get 401
      const promises = Array.from({ length: 5 }, () =>
        client.get('/v1/protected/data')
      );

      const results = await Promise.all(promises);

      // All should succeed with the refreshed token
      results.forEach((res) => {
        expect(res.data).toEqual({ data: 'secret-data' });
      });

      // Only ONE refresh request should have been made
      expect(refreshCallCount).toBe(1);
    });

    it('should queue requests during refresh and resolve all after refresh completes', async () => {
      const store = createTestStore('expired-token');
      const client = createTestApiClient(store);

      // Slow refresh to ensure queuing
      server.use(
        http.post(`${API_BASE}/v1/auth/refresh`, async () => {
          refreshCallCount++;
          await new Promise((r) => setTimeout(r, 80));
          return HttpResponse.json(
            { access_token: 'refreshed-token', token_type: 'bearer' },
            { status: 200 }
          );
        })
      );
      refreshCallCount = 0;

      const results = await Promise.all([
        client.get('/v1/protected/data'),
        client.get('/v1/protected/data'),
        client.get('/v1/protected/data'),
      ]);

      // All 3 requests should resolve successfully
      expect(results).toHaveLength(3);
      results.forEach((res) => {
        expect(res.status).toBe(200);
      });

      // Exactly 1 refresh call
      expect(refreshCallCount).toBe(1);
    });
  });

  describe('Failed refresh flow', () => {
    it('should clear auth state when refresh fails with 401', async () => {
      const store = createTestStore('expired-token');
      const client = createTestApiClient(store);

      // Override refresh to fail
      server.use(
        http.post(`${API_BASE}/v1/auth/refresh`, () => {
          refreshCallCount++;
          return HttpResponse.json(
            { error: { code: 'REFRESH_EXPIRED', message: 'Refresh token expired', details: {} } },
            { status: 401 }
          );
        })
      );

      await expect(client.get('/v1/protected/data')).rejects.toThrow();

      // Auth state should be cleared
      const authState = store.getState().auth;
      expect(authState.accessToken).toBeNull();
      expect(authState.user).toBeNull();
      expect(authState.status).toBe('idle');
    });

    it('should reject all queued requests when refresh fails', async () => {
      const store = createTestStore('expired-token');
      const client = createTestApiClient(store);

      // Slow failing refresh to allow queuing
      server.use(
        http.post(`${API_BASE}/v1/auth/refresh`, async () => {
          refreshCallCount++;
          await new Promise((r) => setTimeout(r, 50));
          return HttpResponse.json(
            { error: { code: 'REFRESH_EXPIRED', message: 'Expired', details: {} } },
            { status: 401 }
          );
        })
      );
      refreshCallCount = 0;

      const promises = Array.from({ length: 3 }, () =>
        client.get('/v1/protected/data').catch((err) => ({ error: true, err }))
      );

      const results = await Promise.all(promises);

      // All requests should have been rejected
      results.forEach((res) => {
        expect(res).toHaveProperty('error', true);
      });

      // Only 1 refresh attempt
      expect(refreshCallCount).toBe(1);

      // Auth state cleared
      expect(store.getState().auth.accessToken).toBeNull();
    });

    it('should clear auth state even on network error during refresh', async () => {
      const store = createTestStore('expired-token');
      const client = createTestApiClient(store);

      server.use(
        http.post(`${API_BASE}/v1/auth/refresh`, () => {
          return HttpResponse.error();
        })
      );

      await expect(client.get('/v1/protected/data')).rejects.toThrow();

      // Auth state should be cleared
      expect(store.getState().auth.accessToken).toBeNull();
      expect(store.getState().auth.user).toBeNull();
    });
  });

  describe('Edge cases', () => {
    it('should not attempt refresh for requests to the refresh endpoint itself', async () => {
      const store = createTestStore('expired-token');
      const client = createTestApiClient(store);

      // Make the refresh endpoint return 401
      server.use(
        http.post(`${API_BASE}/v1/auth/refresh`, () => {
          refreshCallCount++;
          return HttpResponse.json(
            { error: { code: 'UNAUTHORIZED', message: 'Invalid', details: {} } },
            { status: 401 }
          );
        })
      );
      refreshCallCount = 0;

      // Direct call to refresh should just fail, not trigger the interceptor's refresh logic
      await expect(
        client.post('/v1/auth/refresh', {})
      ).rejects.toThrow();

      // The server should only see 1 call (the direct one), not any recursive ones
      expect(refreshCallCount).toBe(1);
    });

    it('should not retry a request that was already retried after refresh', async () => {
      const store = createTestStore('expired-token');
      const client = createTestApiClient(store);

      // Protected always returns 401 (simulates invalid refreshed token)
      let protectedCallCount = 0;
      server.use(
        http.get(`${API_BASE}/v1/protected/data`, () => {
          protectedCallCount++;
          return HttpResponse.json(
            { error: { code: 'UNAUTHORIZED', message: 'Always unauthorized', details: {} } },
            { status: 401 }
          );
        })
      );

      await expect(client.get('/v1/protected/data')).rejects.toThrow();

      // Original call + one retry after refresh = 2 calls to protected endpoint
      expect(protectedCallCount).toBe(2);
      // Only one refresh attempt
      expect(refreshCallCount).toBe(1);
    });

    it('should handle requests that succeed without token (public endpoints)', async () => {
      const store = createTestStore(null); // No token
      const client = createTestApiClient(store);

      // Public endpoint that doesn't need auth
      server.use(
        http.get(`${API_BASE}/v1/characters`, () => {
          return HttpResponse.json({ items: [], total: 0 });
        })
      );

      const response = await client.get('/v1/characters');
      expect(response.data).toEqual({ items: [], total: 0 });
      expect(refreshCallCount).toBe(0);
    });
  });
});
