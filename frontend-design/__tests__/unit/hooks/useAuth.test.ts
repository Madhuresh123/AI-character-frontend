import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import React from 'react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import authReducer, { setUser } from '@/store/slices/authSlice';
import uiReducer from '@/store/slices/uiSlice';
import { useAuth } from '@/hooks/useAuth';

// Mock next/navigation
const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

// Mock auth service
const mockLogout = vi.fn();
vi.mock('@/services/auth.service', () => ({
  logout: () => mockLogout(),
}));

function createTestStore(preloadedState?: Record<string, unknown>) {
  return configureStore({
    reducer: {
      auth: authReducer,
      ui: uiReducer,
    },
    preloadedState: preloadedState as never,
  });
}

function createWrapper(store: ReturnType<typeof createTestStore>) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(Provider, { store }, children);
  };
}

describe('useAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLogout.mockResolvedValue(undefined);
  });

  it('should return user as null when not authenticated', () => {
    const store = createTestStore();
    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(store),
    });

    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.isGuest).toBe(false);
    expect(result.current.isLoggingOut).toBe(false);
  });

  it('should return isAuthenticated true when user exists', () => {
    const store = createTestStore();
    store.dispatch(
      setUser({
        user: { id: '1', name: 'Test', email: 'test@example.com', tier: 'free' },
        accessToken: 'token123',
      })
    );

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(store),
    });

    expect(result.current.user).not.toBeNull();
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('should set isLoggingOut true during logout and false after', async () => {
    let resolveLogout: () => void;
    mockLogout.mockImplementation(
      () => new Promise<void>((resolve) => { resolveLogout = resolve; })
    );

    const store = createTestStore();
    store.dispatch(
      setUser({
        user: { id: '1', name: 'Test', email: 'test@example.com', tier: 'free' },
        accessToken: 'token123',
      })
    );

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(store),
    });

    let logoutPromise: Promise<void>;
    act(() => {
      logoutPromise = result.current.logout();
    });

    // isLoggingOut should be true while in progress
    expect(result.current.isLoggingOut).toBe(true);

    // Resolve the logout
    await act(async () => {
      resolveLogout!();
      await logoutPromise;
    });

    expect(result.current.isLoggingOut).toBe(false);
  });

  it('should redirect to /login after logout', async () => {
    const store = createTestStore();
    store.dispatch(
      setUser({
        user: { id: '1', name: 'Test', email: 'test@example.com', tier: 'free' },
        accessToken: 'token123',
      })
    );

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(store),
    });

    await act(async () => {
      await result.current.logout();
    });

    expect(mockPush).toHaveBeenCalledWith('/login');
  });

  it('should redirect to /login even when logout service throws', async () => {
    mockLogout.mockRejectedValue(new Error('Network error'));

    const store = createTestStore();
    store.dispatch(
      setUser({
        user: { id: '1', name: 'Test', email: 'test@example.com', tier: 'free' },
        accessToken: 'token123',
      })
    );

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(store),
    });

    await act(async () => {
      await result.current.logout();
    });

    // Should still redirect even on error
    expect(mockPush).toHaveBeenCalledWith('/login');
    expect(result.current.isLoggingOut).toBe(false);
  });

  it('should call authService.logout when logout is invoked', async () => {
    const store = createTestStore();

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(store),
    });

    await act(async () => {
      await result.current.logout();
    });

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
