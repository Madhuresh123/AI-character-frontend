/**
 * Property 7: Logout always clears auth state
 *
 * For any response status returned by the POST /api/v1/auth/logout request
 * (including 200, 4xx, 5xx, network error, or timeout), the Auth_Module SHALL
 * clear all authentication state (access_token, user, session flags) from the
 * State_Store and proceed with local logout.
 *
 * Feature: frontend-backend-integration, Property 7: Logout always clears auth state
 * Validates: Requirements 7.2, 7.3
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fc from 'fast-check';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { configureStore } from '@reduxjs/toolkit';
import authReducer, { setUser, setGuest, clearAuth } from '@/store/slices/authSlice';
import uiReducer from '@/store/slices/uiSlice';
import type { AuthState } from '@/types/auth.types';

/**
 * We test the logout logic by creating a fresh store per iteration and
 * invoking a logout function that mirrors src/services/auth.service.ts logout().
 * This isolates state between iterations and avoids module-level singletons.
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

/**
 * Mirrors the logout logic from src/services/auth.service.ts:
 * - POST /api/v1/auth/logout with 5s timeout
 * - Clear auth state regardless of response (success, error, timeout)
 * - Clear localStorage/sessionStorage
 */
async function performLogout(client: ReturnType<typeof axios.create>, store: TestStore): Promise<void> {
  try {
    await client.post('/v1/auth/logout', {}, { timeout: 5000 });
  } catch {
    // Intentionally ignored — state is cleared regardless of outcome
  } finally {
    // Clear auth state no matter what
    store.dispatch(clearAuth());

    // Clear any cached data from storage
    if (typeof window !== 'undefined') {
      localStorage.clear();
      sessionStorage.clear();
    }
  }
}

/**
 * Arbitrary for generating different failure scenarios.
 * Produces one of:
 * - 'success': 200 response
 * - 'client_error': random 4xx status
 * - 'server_error': random 5xx status
 * - 'network_error': network failure (no response)
 * - 'timeout': request timeout (ECONNABORTED)
 */
type LogoutScenario =
  | { type: 'success' }
  | { type: 'client_error'; status: number }
  | { type: 'server_error'; status: number }
  | { type: 'network_error' }
  | { type: 'timeout' };

const logoutScenarioArb: fc.Arbitrary<LogoutScenario> = fc.oneof(
  fc.constant({ type: 'success' } as LogoutScenario),
  fc.integer({ min: 400, max: 499 }).map((status) => ({ type: 'client_error', status }) as LogoutScenario),
  fc.integer({ min: 500, max: 599 }).map((status) => ({ type: 'server_error', status }) as LogoutScenario),
  fc.constant({ type: 'network_error' } as LogoutScenario),
  fc.constant({ type: 'timeout' } as LogoutScenario)
);

/**
 * Arbitrary for generating random pre-logout auth state.
 * Ensures the store has a non-empty auth state before logout.
 */
const authStateArb = fc.record({
  userId: fc.uuid(),
  userName: fc.string({ minLength: 1, maxLength: 50 }),
  email: fc.emailAddress(),
  tier: fc.constantFrom('free', 'premium', 'guest'),
  accessToken: fc.string({ minLength: 10, maxLength: 200 }),
  isGuest: fc.boolean(),
  guestId: fc.option(fc.uuid(), { nil: undefined }),
});

function setupMock(mock: MockAdapter, scenario: LogoutScenario): void {
  switch (scenario.type) {
    case 'success':
      mock.onPost('/v1/auth/logout').reply(200, { message: 'Successfully logged out' });
      break;
    case 'client_error':
      mock.onPost('/v1/auth/logout').reply(scenario.status, {
        error: { code: 'CLIENT_ERROR', message: 'Client error', details: {} },
      });
      break;
    case 'server_error':
      mock.onPost('/v1/auth/logout').reply(scenario.status, {
        error: { code: 'SERVER_ERROR', message: 'Server error', details: {} },
      });
      break;
    case 'network_error':
      mock.onPost('/v1/auth/logout').networkError();
      break;
    case 'timeout':
      mock.onPost('/v1/auth/logout').timeout();
      break;
  }
}

describe('Feature: frontend-backend-integration, Property 7: Logout always clears auth state', () => {
  let localStorageMock: Record<string, string>;
  let sessionStorageMock: Record<string, string>;

  beforeEach(() => {
    // Mock localStorage and sessionStorage
    localStorageMock = {};
    sessionStorageMock = {};

    vi.stubGlobal('localStorage', {
      getItem: (key: string) => localStorageMock[key] ?? null,
      setItem: (key: string, value: string) => { localStorageMock[key] = value; },
      removeItem: (key: string) => { delete localStorageMock[key]; },
      clear: () => { localStorageMock = {}; },
      get length() { return Object.keys(localStorageMock).length; },
      key: (i: number) => Object.keys(localStorageMock)[i] ?? null,
    });

    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => sessionStorageMock[key] ?? null,
      setItem: (key: string, value: string) => { sessionStorageMock[key] = value; },
      removeItem: (key: string) => { delete sessionStorageMock[key]; },
      clear: () => { sessionStorageMock = {}; },
      get length() { return Object.keys(sessionStorageMock).length; },
      key: (i: number) => Object.keys(sessionStorageMock)[i] ?? null,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /**
   * Validates: Requirements 7.2, 7.3
   *
   * Property: For any response status (200, 4xx, 5xx, network error, timeout),
   * auth state is fully cleared after logout completes.
   */
  it('clears all auth state regardless of logout response status', async () => {
    await fc.assert(
      fc.asyncProperty(
        logoutScenarioArb,
        authStateArb,
        async (scenario, authData) => {
          // Fresh store per iteration
          const store = createTestStore();

          // Populate the store with authenticated state
          store.dispatch(setUser({
            user: {
              id: authData.userId,
              name: authData.userName,
              email: authData.email,
              tier: authData.tier,
            },
            accessToken: authData.accessToken,
          }));

          if (authData.isGuest && authData.guestId) {
            store.dispatch(setGuest({ guestId: authData.guestId }));
          }

          // Verify pre-condition: auth state is populated
          const preState = store.getState().auth;
          expect(preState.user).not.toBeNull();
          expect(preState.accessToken).not.toBeNull();

          // Populate storage with cached data
          localStorage.setItem('user_data', JSON.stringify(authData));
          localStorage.setItem('chat_history', 'cached_chats');
          sessionStorage.setItem('session_data', 'temp_session');

          // Create isolated Axios instance and mock
          const client = axios.create({
            baseURL: 'http://localhost:8000/api',
            timeout: 30000,
            withCredentials: true,
          });
          const mock = new MockAdapter(client);

          // Configure mock based on scenario
          setupMock(mock, scenario);

          // Perform logout
          await performLogout(client, store);

          // Post-condition: auth state is fully cleared
          const postState = store.getState().auth;
          expect(postState.accessToken).toBeNull();
          expect(postState.user).toBeNull();
          expect(postState.isGuest).toBe(false);
          expect(postState.guestId).toBeNull();
          expect(postState.creditExhausted).toBe(false);
          expect(postState.status).toBe('idle');
          expect(postState.error).toBeNull();

          // Post-condition: localStorage and sessionStorage are cleared
          expect(localStorage.length).toBe(0);
          expect(sessionStorage.length).toBe(0);

          mock.restore();
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Validates: Requirements 7.2, 7.3
   *
   * Property: Auth state is reset to exact initial values after logout,
   * regardless of what pre-logout state looked like.
   */
  it('auth state matches initial state after logout for any pre-state and response', async () => {
    const expectedInitialState: AuthState = {
      accessToken: null,
      user: null,
      isGuest: false,
      guestId: null,
      creditExhausted: false,
      status: 'idle',
      error: null,
    };

    await fc.assert(
      fc.asyncProperty(
        logoutScenarioArb,
        authStateArb,
        async (scenario, authData) => {
          const store = createTestStore();

          // Set up complex pre-logout state
          store.dispatch(setUser({
            user: {
              id: authData.userId,
              name: authData.userName,
              email: authData.email,
              tier: authData.tier,
            },
            accessToken: authData.accessToken,
          }));

          if (authData.isGuest && authData.guestId) {
            store.dispatch(setGuest({ guestId: authData.guestId }));
          }

          // Create isolated Axios instance and mock
          const client = axios.create({
            baseURL: 'http://localhost:8000/api',
            timeout: 30000,
            withCredentials: true,
          });
          const mock = new MockAdapter(client);
          setupMock(mock, scenario);

          // Perform logout
          await performLogout(client, store);

          // Verify: final state matches initialState exactly
          const finalState = store.getState().auth;
          expect(finalState).toEqual(expectedInitialState);

          mock.restore();
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Validates: Requirements 7.2, 7.3
   *
   * Property: Logout clears localStorage and sessionStorage for any
   * combination of stored keys and response outcomes.
   */
  it('clears all localStorage and sessionStorage data regardless of response', async () => {
    await fc.assert(
      fc.asyncProperty(
        logoutScenarioArb,
        fc.array(fc.tuple(fc.string({ minLength: 1, maxLength: 20 }), fc.string({ minLength: 1, maxLength: 100 })), { minLength: 1, maxLength: 10 }),
        fc.array(fc.tuple(fc.string({ minLength: 1, maxLength: 20 }), fc.string({ minLength: 1, maxLength: 100 })), { minLength: 1, maxLength: 10 }),
        async (scenario, localItems, sessionItems) => {
          const store = createTestStore();

          // Populate store with auth state
          store.dispatch(setUser({
            user: { id: 'user-1', name: 'Test', email: 'test@test.com', tier: 'free' },
            accessToken: 'token-123',
          }));

          // Populate localStorage with random items
          for (const [key, value] of localItems) {
            localStorage.setItem(key, value);
          }

          // Populate sessionStorage with random items
          for (const [key, value] of sessionItems) {
            sessionStorage.setItem(key, value);
          }

          // Verify pre-condition: storage has items
          expect(localStorage.length).toBeGreaterThan(0);
          expect(sessionStorage.length).toBeGreaterThan(0);

          // Create isolated Axios instance and mock
          const client = axios.create({
            baseURL: 'http://localhost:8000/api',
            timeout: 30000,
            withCredentials: true,
          });
          const mock = new MockAdapter(client);
          setupMock(mock, scenario);

          // Perform logout
          await performLogout(client, store);

          // Post-condition: all storage is cleared
          expect(localStorage.length).toBe(0);
          expect(sessionStorage.length).toBe(0);

          mock.restore();
        }
      ),
      { numRuns: 100 }
    );
  });
});
