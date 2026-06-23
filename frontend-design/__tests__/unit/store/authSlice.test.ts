import { describe, it, expect } from 'vitest';
import authReducer, {
  setUser,
  setGuest,
  clearAuth,
  setAuthStatus,
  setAuthError,
  setCreditExhausted,
} from '@/store/slices/authSlice';
import type { AuthState } from '@/types/auth.types';

const initialState: AuthState = {
  accessToken: null,
  user: null,
  isGuest: false,
  guestId: null,
  creditExhausted: false,
  status: 'idle',
  error: null,
};

describe('authSlice', () => {
  it('should return the initial state', () => {
    expect(authReducer(undefined, { type: 'unknown' })).toEqual(initialState);
  });

  it('setUser should set user, accessToken, status=succeeded, and clear error', () => {
    const user = { id: '1', name: 'Alice', email: 'alice@example.com', tier: 'free' };
    const state = authReducer(
      { ...initialState, error: 'previous error', status: 'failed' },
      setUser({ user, accessToken: 'token123' })
    );
    expect(state.user).toEqual(user);
    expect(state.accessToken).toBe('token123');
    expect(state.status).toBe('succeeded');
    expect(state.error).toBeNull();
  });

  it('setGuest should set isGuest=true, guestId, and status=succeeded', () => {
    const state = authReducer(initialState, setGuest({ guestId: 'guest-abc' }));
    expect(state.isGuest).toBe(true);
    expect(state.guestId).toBe('guest-abc');
    expect(state.status).toBe('succeeded');
  });

  it('clearAuth should reset state to initial values (resetOnLogout)', () => {
    const dirtyState: AuthState = {
      accessToken: 'some-token',
      user: { id: '1', name: 'Bob', email: 'bob@test.com', tier: 'free' },
      isGuest: false,
      guestId: null,
      creditExhausted: true,
      status: 'succeeded',
      error: 'old error',
    };
    const state = authReducer(dirtyState, clearAuth());
    expect(state).toEqual(initialState);
  });

  it('setAuthStatus should update the status field', () => {
    const state = authReducer(initialState, setAuthStatus('loading'));
    expect(state.status).toBe('loading');
  });

  it('setAuthError should set error and status=failed', () => {
    const state = authReducer(initialState, setAuthError('Something went wrong'));
    expect(state.error).toBe('Something went wrong');
    expect(state.status).toBe('failed');
  });

  it('setCreditExhausted should set the creditExhausted flag', () => {
    const state = authReducer(initialState, setCreditExhausted(true));
    expect(state.creditExhausted).toBe(true);

    const state2 = authReducer(state, setCreditExhausted(false));
    expect(state2.creditExhausted).toBe(false);
  });
});
