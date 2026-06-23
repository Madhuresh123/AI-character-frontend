import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '@/store/slices/authSlice';
import uiReducer from '@/store/slices/uiSlice';
import { LoginForm } from '@/components/auth/LoginForm';

// Mock next/navigation
const mockPush = vi.fn();
const mockGet = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => ({ get: mockGet }),
}));

// Mock auth service
const mockLogin = vi.fn();
const mockGetMe = vi.fn();

vi.mock('@/services/auth.service', () => ({
  login: (...args: unknown[]) => mockLogin(...args),
  getMe: (...args: unknown[]) => mockGetMe(...args),
}));

function createTestStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      ui: uiReducer,
    },
  });
}

function renderLoginForm(props: { redirectUrl?: string } = {}) {
  const store = createTestStore();
  return {
    store,
    ...render(
      <Provider store={store}>
        <LoginForm {...props} />
      </Provider>
    ),
  };
}

describe('LoginForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGet.mockReturnValue(null);
  });

  it('renders email and password fields with labels', () => {
    renderLoginForm();

    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
  });

  it('disables submit button when form is invalid (empty fields)', () => {
    renderLoginForm();

    const submitBtn = screen.getByRole('button', { name: 'Sign In' });
    expect(submitBtn).toBeDisabled();
  });

  it('enables submit button when both fields are valid', async () => {
    const user = userEvent.setup();
    renderLoginForm();

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');

    const submitBtn = screen.getByRole('button', { name: 'Sign In' });
    expect(submitBtn).toBeEnabled();
  });

  it('shows loading indicator on submit', async () => {
    const user = userEvent.setup();
    mockLogin.mockReturnValue(new Promise(() => {})); // Never resolves

    renderLoginForm();

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(screen.getByText('Signing in…')).toBeInTheDocument();
  });

  it('redirects to /characters on successful login and profile fetch', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValue({ access_token: 'tok123', token_type: 'bearer' });
    mockGetMe.mockResolvedValue({
      id: 'user-1',
      name: 'Test User',
      email: 'test@example.com',
      tier: 'free',
    });

    renderLoginForm();

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/characters');
    });
  });

  it('uses redirect search param for post-login navigation', async () => {
    const user = userEvent.setup();
    mockGet.mockReturnValue('/history');
    mockLogin.mockResolvedValue({ access_token: 'tok123', token_type: 'bearer' });
    mockGetMe.mockResolvedValue({
      id: 'user-1',
      name: 'Test User',
      email: 'test@example.com',
      tier: 'free',
    });

    renderLoginForm();

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/history');
    });
  });

  it('uses redirectUrl prop over search param', async () => {
    const user = userEvent.setup();
    mockGet.mockReturnValue('/history');
    mockLogin.mockResolvedValue({ access_token: 'tok123', token_type: 'bearer' });
    mockGetMe.mockResolvedValue({
      id: 'user-1',
      name: 'Test User',
      email: 'test@example.com',
      tier: 'free',
    });

    renderLoginForm({ redirectUrl: '/profile' });

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/profile');
    });
  });

  it('shows "Invalid email or password" on 401 response', async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValue({
      response: { status: 401, data: { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid credentials' } } },
    });

    renderLoginForm();

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrongpass1');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(screen.getByText('Invalid email or password')).toBeInTheDocument();
    });
  });

  it('shows connection error on 5xx response', async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValue({
      response: { status: 500, data: {} },
    });

    renderLoginForm();

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(screen.getByText('Connection error. Please try again.')).toBeInTheDocument();
    });
  });

  it('shows connection error on network failure', async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValue(new Error('Network Error'));

    renderLoginForm();

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(screen.getByText('Connection error. Please try again.')).toBeInTheDocument();
    });
  });

  it('shows profile fetch error when getMe fails after login', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValue({ access_token: 'tok123', token_type: 'bearer' });
    mockGetMe.mockRejectedValue(new Error('Profile fetch failed'));

    renderLoginForm();

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(screen.getByText('Could not load profile. Please try again.')).toBeInTheDocument();
    });
    // Should NOT redirect
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('updates auth state in Redux store on success', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValue({ access_token: 'tok123', token_type: 'bearer' });
    mockGetMe.mockResolvedValue({
      id: 'user-1',
      name: 'Test User',
      email: 'test@example.com',
      tier: 'free',
    });

    const { store } = renderLoginForm();

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      const state = store.getState().auth;
      expect(state.accessToken).toBe('tok123');
      expect(state.user).toEqual({
        id: 'user-1',
        name: 'Test User',
        email: 'test@example.com',
        tier: 'free',
      });
      expect(state.status).toBe('succeeded');
    });
  });

  it('has proper accessibility attributes on error state', async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValue({
      response: { status: 401, data: {} },
    });

    renderLoginForm();

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrongpass1');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      const alert = screen.getByRole('alert');
      expect(alert).toHaveTextContent('Invalid email or password');
    });
  });
});
