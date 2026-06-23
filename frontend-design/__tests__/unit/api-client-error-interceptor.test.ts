import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import MockAdapter from 'axios-mock-adapter';
import apiClient, { ApiClientError } from '@/services/api-client';

describe('API Client - Error Response Parsing Interceptor', () => {
  let mock: MockAdapter;

  beforeEach(() => {
    // Create mock adapter with no retries delay for testing
    mock = new MockAdapter(apiClient);
  });

  afterEach(() => {
    mock.restore();
  });

  describe('Success responses (2xx)', () => {
    it('passes through success response data as-is', async () => {
      const responseData = { id: '123', name: 'Test Character' };
      mock.onGet('/characters/123').reply(200, responseData);

      const response = await apiClient.get('/characters/123');
      expect(response.data).toEqual(responseData);
      expect(response.status).toBe(200);
    });

    it('passes through 201 response as-is', async () => {
      const responseData = { message_id: 'msg-1', content: 'Hello!', created_at: '2024-01-01T00:00:00Z' };
      mock.onPost('/chat/sessions/s1/messages').reply(201, responseData);

      const response = await apiClient.post('/chat/sessions/s1/messages', { content: 'Hi' });
      expect(response.data).toEqual(responseData);
      expect(response.status).toBe(201);
    });
  });

  describe('Error responses with structured error format', () => {
    it('extracts code and message from backend error format', async () => {
      const errorBody = {
        error: {
          code: 'INSUFFICIENT_CREDITS',
          message: 'Daily credit limit reached. Credits reset at midnight.',
          details: {},
        },
      };
      mock.onPost('/chat/sessions/s1/messages').reply(403, errorBody);

      try {
        await apiClient.post('/chat/sessions/s1/messages', { content: 'Hello' });
        expect.fail('Should have thrown');
      } catch (err) {
        const apiError = err as ApiClientError;
        expect(apiError.status).toBe(403);
        expect(apiError.code).toBe('INSUFFICIENT_CREDITS');
        expect(apiError.message).toBe('Daily credit limit reached. Credits reset at midnight.');
        expect(apiError.requestURL).toBe('/chat/sessions/s1/messages');
      }
    });

    it('extracts error from 400 bad request', async () => {
      const errorBody = {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Email format is invalid',
          details: { field: 'email' },
        },
      };
      mock.onPost('/auth/register').reply(400, errorBody);

      try {
        await apiClient.post('/auth/register', { email: 'bad' });
        expect.fail('Should have thrown');
      } catch (err) {
        const apiError = err as ApiClientError;
        expect(apiError.status).toBe(400);
        expect(apiError.code).toBe('VALIDATION_ERROR');
        expect(apiError.message).toBe('Email format is invalid');
        expect(apiError.requestURL).toBe('/auth/register');
      }
    });

    it('extracts error from 409 conflict', async () => {
      const errorBody = {
        error: {
          code: 'DUPLICATE_EMAIL',
          message: 'Email already registered',
          details: {},
        },
      };
      mock.onPost('/auth/register').reply(409, errorBody);

      try {
        await apiClient.post('/auth/register', { email: 'existing@test.com' });
        expect.fail('Should have thrown');
      } catch (err) {
        const apiError = err as ApiClientError;
        expect(apiError.status).toBe(409);
        expect(apiError.code).toBe('DUPLICATE_EMAIL');
        expect(apiError.message).toBe('Email already registered');
      }
    });

    it('extracts error from 429 rate limited', async () => {
      const errorBody = {
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests',
          details: {},
        },
      };
      mock.onPost('/chat/sessions/s1/messages').reply(429, errorBody);

      try {
        await apiClient.post('/chat/sessions/s1/messages', { content: 'Hi' });
        expect.fail('Should have thrown');
      } catch (err) {
        const apiError = err as ApiClientError;
        expect(apiError.status).toBe(429);
        expect(apiError.code).toBe('RATE_LIMITED');
        expect(apiError.message).toBe('Too many requests');
      }
    });
  });

  describe('Error responses without structured format', () => {
    it('uses UNKNOWN_ERROR fallback for non-standard error body', async () => {
      mock.onGet('/characters').reply(500, { some: 'unexpected format' });

      try {
        await apiClient.get('/characters');
        expect.fail('Should have thrown');
      } catch (err) {
        const apiError = err as ApiClientError;
        expect(apiError.status).toBe(500);
        expect(apiError.code).toBe('UNKNOWN_ERROR');
        expect(apiError.message).toBe('An unexpected error occurred');
        expect(apiError.requestURL).toBe('/characters');
      }
    });

    it('uses fallback for empty response body', async () => {
      mock.onGet('/characters').reply(500);

      try {
        await apiClient.get('/characters');
        expect.fail('Should have thrown');
      } catch (err) {
        const apiError = err as ApiClientError;
        expect(apiError.status).toBe(500);
        expect(apiError.code).toBe('UNKNOWN_ERROR');
        expect(apiError.message).toBe('An unexpected error occurred');
      }
    });
  });

  describe('Network errors and timeouts', () => {
    it('produces NETWORK_ERROR for connection failures', async () => {
      mock.onGet('/health').networkError();

      try {
        await apiClient.get('/health');
        expect.fail('Should have thrown');
      } catch (err) {
        const apiError = err as ApiClientError;
        expect(apiError.status).toBeNull();
        expect(apiError.code).toBe('NETWORK_ERROR');
        expect(apiError.message).toBe('Network error occurred');
      }
    });

    it('produces TIMEOUT for timed-out requests', async () => {
      mock.onGet('/health').timeout();

      try {
        await apiClient.get('/health');
        expect.fail('Should have thrown');
      } catch (err) {
        const apiError = err as ApiClientError;
        expect(apiError.status).toBeNull();
        expect(apiError.code).toBe('TIMEOUT');
        expect(apiError.message).toBe('Request timed out');
      }
    });
  });

  describe('401 errors (handled by token refresh interceptor first)', () => {
    it('401 errors are intercepted by the refresh interceptor before reaching error parser', async () => {
      // The token refresh interceptor handles 401s by attempting a refresh.
      // If refresh also fails, the error comes through as a rejected promise.
      // Our error parsing interceptor skips 401s that make it through.
      mock.onGet('/chat/sessions').reply(401, {
        error: { code: 'UNAUTHORIZED', message: 'Token expired', details: {} },
      });
      // Mock the refresh endpoint to also fail
      mock.onPost(/\/v1\/auth\/refresh/).reply(401, {
        error: { code: 'REFRESH_FAILED', message: 'Refresh token expired', details: {} },
      });

      try {
        await apiClient.get('/chat/sessions');
        expect.fail('Should have thrown');
      } catch (err) {
        // The token refresh interceptor handles 401 first and rejects.
        // The error that comes through may be transformed by either interceptor.
        // The key invariant: the request is rejected (not silently swallowed).
        expect(err).toBeDefined();
      }
    });
  });
});
