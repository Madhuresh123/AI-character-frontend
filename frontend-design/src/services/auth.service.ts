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
 *
 * API paths (relative to baseURL http://localhost:8000/api):
 * - POST /auth/register
 * - POST /auth/login
 * - POST /auth/refresh
 * - POST /auth/logout
 * - POST /auth/guest
 * - POST /auth/upgrade
 */

/**
 * Log in with email and password.
 * POST /api/auth/login
 */
export async function login(credentials: LoginRequest): Promise<LoginResponse> {
  const response = await apiClient.post<LoginResponse>(
    '/auth/login',
    credentials
  );
  return response.data;
}

/**
 * Register a new user account.
 * POST /api/auth/register
 */
export async function register(
  data: RegisterRequest
): Promise<RegisterResponse> {
  const response = await apiClient.post<RegisterResponse>(
    '/auth/register',
    data
  );
  return response.data;
}

/**
 * Log out the current user.
 * POST /api/auth/logout (cookie-based, sends refresh token automatically)
 *
 * Uses a 5-second timeout. Clears auth state regardless of whether the
 * request succeeds, fails, or times out.
 */
export async function logout(): Promise<void> {
  try {
    await apiClient.post('/auth/logout', {}, { timeout: 5000 });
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
 * POST /api/auth/refresh (cookie-based)
 */
export async function refresh(): Promise<LoginResponse> {
  const response = await apiClient.post<LoginResponse>('/auth/refresh', {});
  return response.data;
}

/**
 * Get the current authenticated user's profile.
 * Note: Backend doesn't have a /me endpoint — profile comes from login/upgrade response.
 * This function is kept for compatibility but may need to be updated based on actual API.
 */
export async function getMe(): Promise<UserProfile> {
  // Try /auth/me first, fall back behavior handled by caller
  const response = await apiClient.get<UserProfile>('/auth/me');
  return response.data;
}

/**
 * Create a guest session for unauthenticated users.
 * POST /api/auth/guest
 */
export async function createGuestSession(): Promise<GuestResponse> {
  const response = await apiClient.post<GuestResponse>(
    '/auth/guest',
    {}
  );
  return response.data;
}
