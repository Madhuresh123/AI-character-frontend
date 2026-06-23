import axios from 'axios';
import axiosRetry, { isNetworkError } from 'axios-retry';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { store } from '@/store';
import { clearAuth, setUser } from '@/store/slices/authSlice';

/**
 * Structured error returned when a request fails after all retry attempts.
 */
export interface ApiClientError {
  status: number | null;
  code: string;
  message: string;
  requestURL: string;
}

/**
 * Axios API client configured with:
 * - baseURL from NEXT_PUBLIC_API_URL environment variable
 * - 30s request timeout
 * - withCredentials: true (sends cookies automatically)
 */
const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api',
  timeout: 30000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Retry condition: retry on network errors, 502, or 503 responses.
 */
function shouldRetry(error: AxiosError): boolean {
  if (isNetworkError(error)) {
    return true;
  }

  const status = error.response?.status;
  return status === 502 || status === 503;
}

/**
 * Configure axios-retry:
 * - 3 retries maximum
 * - Exponential backoff starting from 1000ms (1s, 2s, 4s)
 * - Retry on 502, 503, and network errors only
 */
axiosRetry(apiClient, {
  retries: 3,
  retryDelay: (retryCount: number) => {
    return 1000 * Math.pow(2, retryCount - 1);
  },
  retryCondition: shouldRetry,
});

// ─── Request Interceptor: Attach Bearer Token from Redux Store ─────────────────

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const { accessToken } = store.getState().auth;
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response Interceptor: Token Refresh with Request Queue ────────────────────

/** Maximum number of requests to queue while refresh is in progress */
const MAX_QUEUED_REQUESTS = 10;

/** Flag indicating a token refresh is currently in progress */
let isRefreshing = false;

/** Queue of requests waiting for the refresh to complete */
let requestQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

/**
 * Process the queue after a successful refresh: resolve all queued promises
 * with the new access token so they can retry.
 */
function processQueue(newToken: string): void {
  requestQueue.forEach(({ resolve }) => resolve(newToken));
  requestQueue = [];
}

/**
 * Reject all queued requests when refresh fails.
 */
function rejectQueue(error: unknown): void {
  requestQueue.forEach(({ reject }) => reject(error));
  requestQueue = [];
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    // Only handle 401 responses that are NOT from the refresh endpoint itself
    // and have NOT already been retried
    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest.url === '/v1/auth/refresh'
    ) {
      return Promise.reject(error);
    }

    // If a refresh is already in progress, queue this request (max 10)
    if (isRefreshing) {
      if (requestQueue.length >= MAX_QUEUED_REQUESTS) {
        return Promise.reject(error);
      }

      return new Promise<string>((resolve, reject) => {
        requestQueue.push({ resolve, reject });
      }).then((newToken) => {
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        originalRequest._retry = true;
        return apiClient(originalRequest);
      });
    }

    // Start the refresh flow — exactly one refresh request at a time
    isRefreshing = true;
    originalRequest._retry = true;

    try {
      // Call POST /api/v1/auth/refresh — refresh token cookie is sent automatically
      const refreshResponse = await axios.post(
        `${apiClient.defaults.baseURL}/v1/auth/refresh`,
        {},
        { withCredentials: true, timeout: 30000 }
      );

      const { access_token } = refreshResponse.data as {
        access_token: string;
        token_type: string;
      };

      // Update the Redux store with the new access token
      const currentUser = store.getState().auth.user;
      if (currentUser) {
        store.dispatch(setUser({ user: currentUser, accessToken: access_token }));
      }

      // Retry the original request with the new token
      originalRequest.headers.Authorization = `Bearer ${access_token}`;

      // Resolve all queued requests so they retry with the new token
      processQueue(access_token);

      return apiClient(originalRequest);
    } catch (refreshError) {
      // Refresh failed — clear auth state, reject all queued requests
      store.dispatch(clearAuth());
      rejectQueue(refreshError);

      // Redirect to login page (client-side only)
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }

      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

// ─── Response Interceptor: Structured Error Extraction ─────────────────────────

/**
 * Response interceptor for structured error extraction.
 *
 * - Success (2xx): passes through the response as-is (backend returns direct objects, no wrapper).
 * - Error: parses the backend error format { "error": { "code": "string", "message": "string", "details": {} } }
 *   and rejects with a structured ApiClientError.
 * - 401 errors are skipped (let the token refresh interceptor handle them).
 *
 * This interceptor is added AFTER the token refresh interceptor so that 401s
 * that come through after refresh failure are still handled gracefully.
 */
apiClient.interceptors.response.use(
  // Success handler: pass through response as-is
  (response) => response,

  // Error handler: extract structured error info
  (error: AxiosError) => {
    // Skip 401 errors — let the token refresh interceptor handle them
    if (error.response?.status === 401) {
      return Promise.reject(error);
    }

    const status: number | null = error.response?.status ?? null;
    const requestURL: string = error.config?.url || '';

    // Attempt to extract structured error from response body
    let code = 'UNKNOWN_ERROR';
    let message = 'An unexpected error occurred';

    if (error.response?.data) {
      const data = error.response.data as Record<string, unknown>;

      if (data.error && typeof data.error === 'object') {
        const errorObj = data.error as Record<string, unknown>;
        if (typeof errorObj.code === 'string') {
          code = errorObj.code;
        }
        if (typeof errorObj.message === 'string') {
          message = errorObj.message;
        }
      }
    }

    // For network errors or timeouts without a response
    if (!error.response) {
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        code = 'TIMEOUT';
        message = 'Request timed out';
      } else {
        code = 'NETWORK_ERROR';
        message = 'Network error occurred';
      }
    }

    const apiError: ApiClientError = {
      status,
      code,
      message,
      requestURL,
    };

    return Promise.reject(apiError);
  }
);

// ─── Testing Utilities ─────────────────────────────────────────────────────────

/** Exposed for testing: reset the internal refresh state */
export function _resetRefreshState(): void {
  isRefreshing = false;
  requestQueue = [];
}

export default apiClient;
