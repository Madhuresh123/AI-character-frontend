/**
 * Property 1: Redux state immutability
 *
 * For any Redux action dispatched to any slice in the State_Store,
 * the original state object reference SHALL NOT be mutated —
 * the new state must be a distinct object from the previous state
 * when the action produces a state change.
 *
 * Feature: frontend-backend-integration, Property 1: Redux state immutability
 * Validates: Requirements 2.3
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import authReducer, {
  setUser,
  setGuest,
  clearAuth,
  setAuthStatus,
  setAuthError,
  setCreditExhausted,
} from '@/store/slices/authSlice';
import uiReducer, {
  toggleSidebar,
  setGlobalLoading,
  setNetworkStatus,
  setTheme,
} from '@/store/slices/uiSlice';
import type { AuthState } from '@/types/auth.types';
import type { UiState } from '@/store/slices/uiSlice';

// --- Generators ---

const sliceStatusArb = fc.constantFrom('idle', 'loading', 'succeeded', 'failed' as const);

const userProfileArb = fc.record({
  id: fc.string({ minLength: 1, maxLength: 36 }),
  name: fc.string({ minLength: 1, maxLength: 100 }),
  email: fc.string({ minLength: 5, maxLength: 100 }),
  tier: fc.constantFrom('guest', 'free', 'premium'),
});

const authStateArb: fc.Arbitrary<AuthState> = fc.record({
  accessToken: fc.option(fc.string({ minLength: 1, maxLength: 200 }), { nil: null }),
  user: fc.option(userProfileArb, { nil: null }),
  isGuest: fc.boolean(),
  guestId: fc.option(fc.string({ minLength: 1, maxLength: 36 }), { nil: null }),
  creditExhausted: fc.boolean(),
  status: sliceStatusArb,
  error: fc.option(fc.string({ minLength: 1, maxLength: 200 }), { nil: null }),
});

const uiStateArb: fc.Arbitrary<UiState> = fc.record({
  sidebarOpen: fc.boolean(),
  globalLoading: fc.boolean(),
  networkOnline: fc.boolean(),
  theme: fc.constantFrom('dark', 'light' as const),
});

// Generator for auth actions
const authActionArb = fc.oneof(
  fc.record({
    type: fc.constant('setUser'),
    payload: fc.record({
      user: userProfileArb,
      accessToken: fc.string({ minLength: 1, maxLength: 200 }),
    }),
  }).map(({ payload }) => setUser(payload)),

  fc.record({
    type: fc.constant('setGuest'),
    payload: fc.record({
      guestId: fc.string({ minLength: 1, maxLength: 36 }),
    }),
  }).map(({ payload }) => setGuest(payload)),

  fc.constant(clearAuth()),

  sliceStatusArb.map((status) => setAuthStatus(status)),

  fc.string({ minLength: 1, maxLength: 200 }).map((err) => setAuthError(err)),

  fc.boolean().map((val) => setCreditExhausted(val)),
);

// Generator for UI actions
const uiActionArb = fc.oneof(
  fc.constant(toggleSidebar()),
  fc.boolean().map((val) => setGlobalLoading(val)),
  fc.boolean().map((val) => setNetworkStatus(val)),
  fc.constantFrom('dark', 'light' as const).map((val) => setTheme(val)),
);

// Deep clone helper for state comparison
function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

describe('Feature: frontend-backend-integration, Property 1: Redux state immutability', () => {
  /**
   * Validates: Requirements 2.3
   */
  it('authSlice: dispatching any action produces a new state reference without mutating the original', () => {
    fc.assert(
      fc.property(authStateArb, authActionArb, (initialState, action) => {
        // Deep clone to preserve original for comparison
        const originalStateSnapshot = deepClone(initialState);

        // Run the reducer
        const newState = authReducer(initialState, action);

        // The original state object must not have been mutated
        expect(initialState).toEqual(originalStateSnapshot);

        // If the action produced a change, the references must be different
        if (JSON.stringify(newState) !== JSON.stringify(initialState)) {
          expect(newState).not.toBe(initialState);
        }
      }),
      { numRuns: 200 },
    );
  });

  it('uiSlice: dispatching any action produces a new state reference without mutating the original', () => {
    fc.assert(
      fc.property(uiStateArb, uiActionArb, (initialState, action) => {
        // Deep clone to preserve original for comparison
        const originalStateSnapshot = deepClone(initialState);

        // Run the reducer
        const newState = uiReducer(initialState, action);

        // The original state object must not have been mutated
        expect(initialState).toEqual(originalStateSnapshot);

        // If the action produced a change, the references must be different
        if (JSON.stringify(newState) !== JSON.stringify(initialState)) {
          expect(newState).not.toBe(initialState);
        }
      }),
      { numRuns: 200 },
    );
  });

  it('authSlice: sequence of random actions never mutates any intermediate state', () => {
    fc.assert(
      fc.property(
        authStateArb,
        fc.array(authActionArb, { minLength: 1, maxLength: 10 }),
        (initialState, actions) => {
          let currentState = initialState;

          for (const action of actions) {
            const stateBeforeDispatch = deepClone(currentState);
            const nextState = authReducer(currentState, action);

            // The state before dispatch must not have been mutated
            expect(currentState).toEqual(stateBeforeDispatch);

            // When state changes, reference must differ
            if (JSON.stringify(nextState) !== JSON.stringify(currentState)) {
              expect(nextState).not.toBe(currentState);
            }

            currentState = nextState;
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it('uiSlice: sequence of random actions never mutates any intermediate state', () => {
    fc.assert(
      fc.property(
        uiStateArb,
        fc.array(uiActionArb, { minLength: 1, maxLength: 10 }),
        (initialState, actions) => {
          let currentState = initialState;

          for (const action of actions) {
            const stateBeforeDispatch = deepClone(currentState);
            const nextState = uiReducer(currentState, action);

            // The state before dispatch must not have been mutated
            expect(currentState).toEqual(stateBeforeDispatch);

            // When state changes, reference must differ
            if (JSON.stringify(nextState) !== JSON.stringify(currentState)) {
              expect(nextState).not.toBe(currentState);
            }

            currentState = nextState;
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
