import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Next.js Middleware for server-side route protection.
 *
 * Checks for auth-related cookies on protected routes and redirects
 * unauthenticated users to the login page with a ?redirect= query parameter
 * preserving the intended destination.
 *
 * Protected routes: /history, /profile
 * Public routes: /login, /register, /characters, /chat/*
 *
 * Validates: Requirements 13.1, 13.2, 13.3, 13.5
 */

// Routes that require authentication
const PROTECTED_ROUTES = ['/history', '/profile'];

// Cookie names to check for authentication session
const AUTH_COOKIES = ['refresh_token', 'session_id'];

function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

function hasAuthCookie(request: NextRequest): boolean {
  return AUTH_COOKIES.some((cookieName) => request.cookies.has(cookieName));
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Only check protected routes
  if (!isProtectedRoute(pathname)) {
    return NextResponse.next();
  }

  // Check for auth-related cookies
  if (hasAuthCookie(request)) {
    // User has a session cookie — allow through (actual token validation
    // happens client-side via AuthGuard and the API)
    return NextResponse.next();
  }

  // No session cookie found — redirect to login with redirect parameter
  const loginUrl = new URL('/login', request.url);
  loginUrl.searchParams.set('redirect', pathname);

  return NextResponse.redirect(loginUrl);
}

// Configure which routes the middleware should run on
export const config = {
  matcher: [
    // Match protected routes
    '/history/:path*',
    '/profile/:path*',
  ],
};
