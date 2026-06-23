import apiClient from '@/services/api-client';
import { store } from '@/store';
import { clearAuth } from '@/store/slices/authSlice';
import type {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
  UserProfile,
  GuestResponse,
} from '@/types/auth.types';

/**
 * Authentication service module.
 *
 * Each method calls the correct backend endpoint using the shared Axios API client.
 * The API client handles token attachment, refresh, and error extraction via interceptors.
 */

/**
 * Log in with email and password.
 * POST /api/v1/auth/login
 */
export async function login(credentials: LoginRequest): Promise<LoginResponse> {
  const response = await apiClient.post<LoginResponse>(
    '/v1/auth/login',
    credentials
  );
  return response.data;
}

/**
 * Register a new user account.
 * POST /api/v1/auth/register
 */
export async function register(
  data: RegisterRequest
): Promise<RegisterResponse> {
  const response = await apiClient.post<RegisterResponse>(
    '/v1/auth/register',
    data
  );
  return response.data;
}

/**
 * Log out the current user.
 * POST /api/v1/auth/logout (cookie-based, sends refresh token automatically)
 *
 * Uses a 5-second timeout. Clears auth state regardless of whether the
 * request succeeds, fails, or times out.
 */
export async function logout(): Promise<void> {
  try {
    await apiClient.post('/v1/auth/logout', {}, { timeout: 5000 });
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
 * Refresh the access token using the refresh token cookie.
 * POST /api/v1/auth/refresh (cookie-based)
 */
export async function refresh(): Promise<LoginResponse> {
  const response = await apiClient.post<LoginResponse>('/v1/auth/refresh', {});
  return response.data;
}

/**
 * Get the current authenticated user's profile.
 * GET /api/v1/auth/me (Bearer token attached by interceptor)
 */
export async function getMe(): Promise<UserProfile> {
  const response = await apiClient.get<UserProfile>('/v1/auth/me');
  return response.data;
}

/**
 * Create a guest session for unauthenticated users.
 * POST /api/v1/guest/session
 */
export async function createGuestSession(): Promise<GuestResponse> {
  const response = await apiClient.post<GuestResponse>(
    '/v1/guest/session',
    {}
  );
  return response.data;
}
