/**
 * Property 14: Protected route redirect preserves destination
 *
 * For any valid protected route path that an unauthenticated user attempts to access,
 * the Router SHALL redirect to the login page with the original path encoded as a
 * query parameter, such that after successful login the user can be navigated to the
 * originally requested destination.
 *
 * Feature: frontend-backend-integration, Property 14: Protected route redirect preserves destination
 * Validates: Requirements 13.3, 13.4
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { NextRequest } from 'next/server';
import { middleware } from '@/middleware';

/**
 * Generator for valid route path segments (alphanumeric + hyphens, typical URL-safe chars).
 * Produces segments like "history", "profile", "chat", "abc-123", etc.
 */
const pathSegmentArb = fc.stringMatching(/^[a-z0-9][a-z0-9\-_]{0,29}$/);

/**
 * Generator for protected route paths.
 * The middleware protects /history and /profile (and their sub-paths).
 * We generate paths starting with these prefixes, optionally with sub-segments.
 */
const protectedBaseArb = fc.constantFrom('/history', '/profile');

const protectedRoutePathArb = fc.tuple(
  protectedBaseArb,
  fc.array(pathSegmentArb, { minLength: 0, maxLength: 3 })
).map(([base, segments]) => {
  if (segments.length === 0) return base;
  return `${base}/${segments.join('/')}`;
});

/**
 * Generator for arbitrary valid route paths (used for general path encoding tests).
 * Generates paths like /history/settings, /profile/edit, /history/abc-123/details, etc.
 */
const generalProtectedPathArb = fc.tuple(
  protectedBaseArb,
  fc.array(pathSegmentArb, { minLength: 0, maxLength: 4 })
).map(([base, segments]) => {
  if (segments.length === 0) return base;
  return `${base}/${segments.join('/')}`;
});

/**
 * Helper: Create a NextRequest for a given path without auth cookies.
 * This simulates an unauthenticated user trying to access a protected route.
 */
function createUnauthenticatedRequest(path: string): NextRequest {
  const url = new URL(path, 'http://localhost:3000');
  return new NextRequest(url, {
    method: 'GET',
  });
}

/**
 * Helper: Create a NextRequest for a given path WITH auth cookies.
 * This simulates an authenticated user accessing a protected route.
 */
function createAuthenticatedRequest(path: string): NextRequest {
  const url = new URL(path, 'http://localhost:3000');
  const request = new NextRequest(url, {
    method: 'GET',
    headers: {
      cookie: 'refresh_token=valid-token-abc123',
    },
  });
  return request;
}

/**
 * Extracts the redirect path from the middleware response's Location header.
 * Returns null if not a redirect.
 */
function getRedirectInfo(response: ReturnType<typeof middleware>): {
  isRedirect: boolean;
  loginPath?: string;
  redirectParam?: string;
} {
  if (!response || response.status !== 307) {
    return { isRedirect: false };
  }

  const location = response.headers.get('location');
  if (!location) {
    return { isRedirect: false };
  }

  const locationUrl = new URL(location);
  return {
    isRedirect: true,
    loginPath: locationUrl.pathname,
    redirectParam: locationUrl.searchParams.get('redirect') || undefined,
  };
}

describe('Feature: frontend-backend-integration, Property 14: Protected route redirect preserves destination', () => {
  /**
   * Validates: Requirements 13.3
   *
   * Property: For any protected route path accessed by an unauthenticated user,
   * the middleware SHALL redirect to /login with the original path as a query parameter.
   */
  it('redirects unauthenticated users to /login with redirect query parameter preserving original path', () => {
    fc.assert(
      fc.property(
        protectedRoutePathArb,
        (protectedPath) => {
          const request = createUnauthenticatedRequest(protectedPath);
          const response = middleware(request);

          const { isRedirect, loginPath, redirectParam } = getRedirectInfo(response);

          // Must be a redirect
          expect(isRedirect).toBe(true);

          // Must redirect to /login
          expect(loginPath).toBe('/login');

          // Must include the original path as redirect parameter
          expect(redirectParam).toBe(protectedPath);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Validates: Requirements 13.3, 13.4
   *
   * Property: The redirect parameter preserves the full original path such that
   * it can be decoded back to the exact original path. This ensures the login page
   * can navigate the user to the originally requested destination after successful login.
   */
  it('redirect parameter can be decoded back to the exact original path', () => {
    fc.assert(
      fc.property(
        generalProtectedPathArb,
        (originalPath) => {
          const request = createUnauthenticatedRequest(originalPath);
          const response = middleware(request);

          const { isRedirect, redirectParam } = getRedirectInfo(response);

          expect(isRedirect).toBe(true);

          // The redirect param should decode back to the original path
          // (middleware uses pathname directly, which is already decoded)
          expect(redirectParam).toBeDefined();
          expect(redirectParam).toBe(originalPath);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Validates: Requirements 13.3
   *
   * Property: Authenticated users (with refresh_token cookie) are NOT redirected
   * on protected routes — they pass through to the protected content.
   */
  it('does NOT redirect authenticated users with valid session cookie', () => {
    fc.assert(
      fc.property(
        protectedRoutePathArb,
        (protectedPath) => {
          const request = createAuthenticatedRequest(protectedPath);
          const response = middleware(request);

          // Authenticated requests should pass through (not be a redirect)
          const { isRedirect } = getRedirectInfo(response);
          expect(isRedirect).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Validates: Requirements 13.3, 13.4
   *
   * Property: The redirect URL is always well-formed — it follows the pattern
   * /login?redirect={path} where path is the original protected route.
   */
  it('redirect URL is well-formed with /login path and redirect search param', () => {
    fc.assert(
      fc.property(
        protectedRoutePathArb,
        (protectedPath) => {
          const request = createUnauthenticatedRequest(protectedPath);
          const response = middleware(request);

          // Get the full Location header
          const location = response.headers.get('location');
          expect(location).toBeDefined();

          // Parse as URL and verify structure
          const redirectUrl = new URL(location!);
          expect(redirectUrl.pathname).toBe('/login');
          expect(redirectUrl.searchParams.has('redirect')).toBe(true);

          // Only one redirect parameter should exist
          const allParams = Array.from(redirectUrl.searchParams.entries());
          const redirectParams = allParams.filter(([key]) => key === 'redirect');
          expect(redirectParams).toHaveLength(1);
        }
      ),
      { numRuns: 100 }
    );
  });
});
