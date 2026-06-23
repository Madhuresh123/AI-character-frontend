import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '@/store/slices/authSlice';
import uiReducer from '@/store/slices/uiSlice';
import SessionRehydrator from '@/components/auth/SessionRehydrator';

// Mock the api-client module
const mockGet = vi.fn();

vi.mock('@/services/api-client', () => ({
  default: {
    get: (...args: unknown[]) => mockGet(...args),
  },
}));

function createTestStore(preloadedState?: {
  auth?: Partial<ReturnType<typeof authReducer>>;
}) {
  return configureStore({
    reducer: {
      auth: authReducer,
      ui: uiReducer,
    },
    preloadedState: preloadedState as Record<string, unknown>,
  });
}

function renderRehydrator(
  preloadedState?: Parameters<typeof createTestStore>[0]
) {
  const store = createTestStore(preloadedState);

  const result = render(
    <Provider store={store}>
      <SessionRehydrator>
        <div data-testid="child-content">App Content</div>
      </SessionRehydrator>
    </Provider>
  );
  return { store, ...result };
}

describe('SessionRehydrator', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders children immediately regardless of rehydration state', () => {
    mockGet.mockImplementation(() => new Promise(() => {})); // never resolves

    renderRehydrator();

    expect(screen.getByTestId('child-content')).toBeInTheDocument();
  });

  it('sets auth status to loading on mount', async () => {
    mockGet.mockImplementation(() => new Promise(() => {})); // pending

    const { store } = renderRehydrator();

    await waitFor(() => {
      expect(store.getState().auth.status).toBe('loading');
    });
  });

  it('populates auth state on successful GET /api/v1/auth/me', async () => {
    const mockUser = {
      id: 'user-123',
      name: 'Test User',
      email: 'test@example.com',
      tier: 'free',
    };

    mockGet.mockResolvedValue({ data: mockUser });

    const { store } = renderRehydrator({
      auth: {
        user: null,
        accessToken: 'existing-token',
        isGuest: false,
        guestId: null,
        creditExhausted: false,
        status: 'idle',
        error: null,
      },
    });

    await waitFor(() => {
      const state = store.getState().auth;
      expect(state.status).toBe('succeeded');
      expect(state.user).toEqual(mockUser);
      expect(state.accessToken).toBe('existing-token');
    });

    expect(mockGet).toHaveBeenCalledWith('/v1/auth/me', { timeout: 5000 });
  });

  it('sets idle state on 401 response (unauthenticated)', async () => {
    mockGet.mockRejectedValue({ response: { status: 401 } });

    const { store } = renderRehydrator();

    await waitFor(() => {
      const state = store.getState().auth;
      expect(state.status).toBe('idle');
      expect(state.user).toBeNull();
    });
  });

  it('sets idle state on network error', async () => {
    mockGet.mockRejectedValue(new Error('Network Error'));

    const { store } = renderRehydrator();

    await waitFor(() => {
      const state = store.getState().auth;
      expect(state.status).toBe('idle');
      expect(state.user).toBeNull();
    });
  });

  it('sets idle state on timeout', async () => {
    mockGet.mockRejectedValue({ code: 'ECONNABORTED', message: 'timeout' });

    const { store } = renderRehydrator();

    await waitFor(() => {
      const state = store.getState().auth;
      expect(state.status).toBe('idle');
      expect(state.user).toBeNull();
    });
  });

  it('sets idle state on 500 server error', async () => {
    mockGet.mockRejectedValue({ response: { status: 500 } });

    const { store } = renderRehydrator();

    await waitFor(() => {
      const state = store.getState().auth;
      expect(state.status).toBe('idle');
      expect(state.user).toBeNull();
    });
  });

  it('skips rehydration if auth status is already succeeded', () => {
    renderRehydrator({
      auth: {
        user: { id: '1', name: 'User', email: 'u@e.com', tier: 'free' },
        accessToken: 'tok',
        isGuest: false,
        guestId: null,
        creditExhausted: false,
        status: 'succeeded',
        error: null,
      },
    });

    expect(mockGet).not.toHaveBeenCalled();
    expect(screen.getByTestId('child-content')).toBeInTheDocument();
  });

  it('does not redirect on any failure type', async () => {
    const originalHref = window.location.href;
    mockGet.mockRejectedValue({ response: { status: 401 } });

    renderRehydrator();

    await waitFor(() => {
      expect(window.location.href).toBe(originalHref);
    });
  });

  it('uses 5-second timeout for the request', async () => {
    mockGet.mockResolvedValue({
      data: { id: '1', name: 'U', email: 'u@e.com', tier: 'free' },
    });

    renderRehydrator();

    await waitFor(() => {
      expect(mockGet).toHaveBeenCalledWith('/v1/auth/me', { timeout: 5000 });
    });
  });
});
