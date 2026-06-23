import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '@/store/slices/authSlice';
import uiReducer from '@/store/slices/uiSlice';
import GuestSessionProvider from '@/components/auth/GuestSessionProvider';

// Mock auth service
const mockCreateGuestSession = vi.fn();

vi.mock('@/services/auth.service', () => ({
  createGuestSession: (...args: unknown[]) => mockCreateGuestSession(...args),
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

function renderProvider(
  preloadedState?: Parameters<typeof createTestStore>[0]
) {
  const store = createTestStore(preloadedState);
  const result = render(
    <Provider store={store}>
      <GuestSessionProvider retryDelayMs={10}>
        <div data-testid="child-content">App Content</div>
      </GuestSessionProvider>
    </Provider>
  );
  return { store, ...result };
}

describe('GuestSessionProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders children immediately when user is authenticated', () => {
    renderProvider({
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

    expect(screen.getByTestId('child-content')).toBeInTheDocument();
    expect(mockCreateGuestSession).not.toHaveBeenCalled();
  });

  it('renders children immediately when guest session already exists', () => {
    renderProvider({
      auth: {
        user: null,
        accessToken: null,
        isGuest: true,
        guestId: 'guest-123',
        creditExhausted: false,
        status: 'succeeded',
        error: null,
      },
    });

    expect(screen.getByTestId('child-content')).toBeInTheDocument();
    expect(mockCreateGuestSession).not.toHaveBeenCalled();
  });

  it('does not create guest session while auth is loading', () => {
    renderProvider({
      auth: {
        user: null,
        accessToken: null,
        isGuest: false,
        guestId: null,
        creditExhausted: false,
        status: 'loading',
        error: null,
      },
    });

    expect(screen.getByTestId('child-content')).toBeInTheDocument();
    expect(mockCreateGuestSession).not.toHaveBeenCalled();
  });

  it('creates guest session on mount when unauthenticated', async () => {
    mockCreateGuestSession.mockResolvedValue({ guest_id: 'new-guest-id' });

    const { store } = renderProvider({
      auth: {
        user: null,
        accessToken: null,
        isGuest: false,
        guestId: null,
        creditExhausted: false,
        status: 'idle',
        error: null,
      },
    });

    await waitFor(() => {
      const state = store.getState().auth;
      expect(state.isGuest).toBe(true);
      expect(state.guestId).toBe('new-guest-id');
    });

    expect(mockCreateGuestSession).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('child-content')).toBeInTheDocument();
  });

  it('retries up to 3 times on failure then shows error', async () => {
    mockCreateGuestSession.mockRejectedValue(new Error('Network error'));

    renderProvider({
      auth: {
        user: null,
        accessToken: null,
        isGuest: false,
        guestId: null,
        creditExhausted: false,
        status: 'idle',
        error: null,
      },
    });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    expect(mockCreateGuestSession).toHaveBeenCalledTimes(3);
    expect(
      screen.getByText(
        'Unable to create a session. Please refresh the page to try again.'
      )
    ).toBeInTheDocument();
  });

  it('succeeds on retry after initial failure', async () => {
    mockCreateGuestSession
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({ guest_id: 'retry-guest-id' });

    const { store } = renderProvider({
      auth: {
        user: null,
        accessToken: null,
        isGuest: false,
        guestId: null,
        creditExhausted: false,
        status: 'idle',
        error: null,
      },
    });

    await waitFor(() => {
      const state = store.getState().auth;
      expect(state.isGuest).toBe(true);
      expect(state.guestId).toBe('retry-guest-id');
    });

    expect(mockCreateGuestSession).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('child-content')).toBeInTheDocument();
  });

  it('shows retry button on error that allows re-attempting', async () => {
    const user = userEvent.setup();
    mockCreateGuestSession.mockRejectedValue(new Error('Network error'));

    renderProvider({
      auth: {
        user: null,
        accessToken: null,
        isGuest: false,
        guestId: null,
        creditExhausted: false,
        status: 'idle',
        error: null,
      },
    });

    // Wait for all retries to exhaust
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    // Now mock success and click retry
    mockCreateGuestSession.mockResolvedValue({ guest_id: 'retry-success' });

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => {
      expect(screen.getByTestId('child-content')).toBeInTheDocument();
    });
  });
});
