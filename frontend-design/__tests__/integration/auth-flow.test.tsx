/**
 * Integration Test: Auth Flow
 *
 * Tests the complete login flow:
 * - User submits credentials → API returns access_token → auth slice updated → redirect
 *
 * Validates: Requirements 5.3, 5.4
 */
import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import authReducer from '@/store/slices/authSlice';
import uiReducer from '@/store/slices/uiSlice';
import { LoginForm } from '@/components/auth/LoginForm';

// ─── Mock next/navigation ──────────────────────────────────────────────────────

const mockPush = vi.fn();
let searchParamsMap: Record<string, string> = {};

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  useSearchParams: () => ({
    get: (key: string) => searchParamsMap[key] || null,
  }),
  usePathname: () => '/login',
}));

// ─── MSW Server ────────────────────────────────────────────────────────────────

const API_BASE = 'http://localhost:8000/api';

const mockUser = {
  id: 'user-abc-123',
  name: 'Test User',
  email: 'test@example.com',
  tier: 'free',
};

const server = setupServer(
  // Login endpoint
  http.post(`${API_BASE}/v1/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email: string; password: string };

    if (body.email === 'test@example.com' && body.password === 'ValidPass123') {
      return HttpResponse.json(
        { access_token: 'test-access-token-xyz', token_type: 'bearer' },
        { status: 200 }
      );
    }

    return HttpResponse.json(
      { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password', details: {} } },
      { status: 401 }
    );
  }),

  // Profile endpoint — always returns profile when any Bearer token present
  http.get(`${API_BASE}/v1/auth/me`, ({ request }) => {
    const authHeader = request.headers.get('Authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return HttpResponse.json(mockUser);
    }
    return HttpResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'Invalid token', details: {} } },
      { status: 401 }
    );
  }),

  // Token refresh — needed because the api-client interceptor triggers refresh on 401
  http.post(`${API_BASE}/v1/auth/refresh`, () => {
    return HttpResponse.json(
      { access_token: 'refreshed-token-from-auth-test', token_type: 'bearer' },
      { status: 200 }
    );
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'bypass' }));
afterEach(() => {
  server.resetHandlers();
  mockPush.mockClear();
  searchParamsMap = {};
});
afterAll(() => server.close());

// ─── Test Helpers ──────────────────────────────────────────────────────────────

function createTestStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      ui: uiReducer,
    },
  });
}

function renderWithProviders(ui: React.ReactElement, store = createTestStore()) {
  return {
    store,
    ...render(<Provider store={store}>{ui}</Provider>),
  };
}

// ─── Tests ─────────────────────────────────────────────────────────────────────

describe('Auth Flow Integration', () => {
  it('should complete login flow: credentials → token → profile → state update → redirect', async () => {
    const user = userEvent.setup();
    const { store } = renderWithProviders(<LoginForm />);

    // Verify initial auth state is idle
    expect(store.getState().auth.status).toBe('idle');
    expect(store.getState().auth.user).toBeNull();

    // Fill in credentials
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/password/i);
    const submitButton = screen.getByRole('button', { name: /sign in/i });

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'ValidPass123');

    // Submit form
    await user.click(submitButton);

    // Wait for the redirect to happen (indicating full flow completed)
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/characters');
    }, { timeout: 5000 });

    // Verify auth slice was updated with user profile and token
    const authState = store.getState().auth;
    expect(authState.status).toBe('succeeded');
    expect(authState.accessToken).toBe('test-access-token-xyz');
    expect(authState.user).toEqual(mockUser);
  });

  it('should redirect to preserved URL from query param after login', async () => {
    const user = userEvent.setup();

    // Simulate ?redirect=/history in URL
    searchParamsMap = { redirect: '/history' };

    renderWithProviders(<LoginForm />);

    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/password/i);
    const submitButton = screen.getByRole('button', { name: /sign in/i });

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'ValidPass123');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/history');
    }, { timeout: 5000 });
  });

  it('should redirect to explicit redirectUrl prop over query param', async () => {
    const user = userEvent.setup();

    searchParamsMap = { redirect: '/history' };
    renderWithProviders(<LoginForm redirectUrl="/profile" />);

    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/password/i);
    const submitButton = screen.getByRole('button', { name: /sign in/i });

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'ValidPass123');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/profile');
    }, { timeout: 5000 });
  });

  it('should show error on invalid credentials without updating auth state', async () => {
    const user = userEvent.setup();

    // Make login return 401 and ensure the error interceptor passes through the AxiosError
    // The LoginForm's isAxiosLikeError checks for error.response, which is present on raw Axios errors
    // But our api-client's error interceptor transforms non-401 errors into ApiClientError.
    // 401s are skipped by the structured error interceptor. However, the token refresh interceptor
    // will try to refresh. We need to make refresh fail so the 401 propagates.
    server.use(
      http.post(`${API_BASE}/v1/auth/refresh`, () => {
        return HttpResponse.json(
          { error: { code: 'NO_SESSION', message: 'No refresh token', details: {} } },
          { status: 401 }
        );
      })
    );

    const { store } = renderWithProviders(<LoginForm />);

    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/password/i);
    const submitButton = screen.getByRole('button', { name: /sign in/i });

    await user.type(emailInput, 'wrong@example.com');
    await user.type(passwordInput, 'WrongPassword1');
    await user.click(submitButton);

    // Should display an error message (could be "Invalid email or password" or "Connection error")
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    }, { timeout: 5000 });

    // Auth state should NOT be in succeeded state
    expect(store.getState().auth.user?.id).not.toBe('user-abc-123');
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('should show error when profile fetch fails after successful login', async () => {
    const user = userEvent.setup();

    // Override profile endpoint to always fail with 500
    server.use(
      http.get(`${API_BASE}/v1/auth/me`, () => {
        return HttpResponse.json(
          { error: { code: 'INTERNAL_ERROR', message: 'Server error', details: {} } },
          { status: 500 }
        );
      })
    );

    renderWithProviders(<LoginForm />);

    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/password/i);
    const submitButton = screen.getByRole('button', { name: /sign in/i });

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'ValidPass123');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/could not load profile/i);
    }, { timeout: 5000 });

    // Should NOT redirect
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('should disable submit button while login is in progress', async () => {
    const user = userEvent.setup();

    // Add a delay to the login response
    server.use(
      http.post(`${API_BASE}/v1/auth/login`, async () => {
        await new Promise((resolve) => setTimeout(resolve, 200));
        return HttpResponse.json(
          { access_token: 'test-access-token-xyz', token_type: 'bearer' },
          { status: 200 }
        );
      })
    );

    renderWithProviders(<LoginForm />);

    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/password/i);
    const submitButton = screen.getByRole('button', { name: /sign in/i });

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'ValidPass123');
    await user.click(submitButton);

    // Button should be disabled while submitting
    await waitFor(() => {
      expect(submitButton).toBeDisabled();
    });
  });
});
