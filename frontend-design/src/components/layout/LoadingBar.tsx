'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { usePathname, useSearchParams, useRouter } from 'next/navigation';
import { cn } from '@/components/ui/utils';

/**
 * State machine for the loading bar:
 * - idle: no route transition in progress
 * - loading: route transition detected, progress bar visible
 * - timeout: transition exceeded 10 seconds, show timeout message
 */
type LoadingState = 'idle' | 'loading' | 'timeout';

/**
 * LoadingBar — a global top progress bar that appears during route transitions.
 *
 * Behavior:
 * - Appears within 200ms of route transition start
 * - Disappears within 100ms of page ready (pathname change completes)
 * - Shows timeout message with "Return to previous" link after 10 seconds
 *
 * Uses Next.js `usePathname` and `useSearchParams` to detect route changes.
 * The progress bar is positioned fixed at the very top of the viewport.
 *
 * Requirements: 16.1, 16.2, 16.3
 */
export function LoadingBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [state, setState] = useState<LoadingState>('idle');
  const [progress, setProgress] = useState(0);

  // Track the previous pathname to detect transitions
  const prevPathnameRef = useRef(pathname);
  const prevSearchParamsRef = useRef(searchParams?.toString());

  // Timer refs
  const showDelayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timeoutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Track whether a navigation is in-flight
  const isNavigatingRef = useRef(false);

  const clearAllTimers = useCallback(() => {
    if (showDelayTimerRef.current) {
      clearTimeout(showDelayTimerRef.current);
      showDelayTimerRef.current = null;
    }
    if (timeoutTimerRef.current) {
      clearTimeout(timeoutTimerRef.current);
      timeoutTimerRef.current = null;
    }
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
  }, []);

  /**
   * Starts a navigation loading sequence:
   * 1. After 200ms delay, show the progress bar (state → loading)
   * 2. After 10s total, show timeout message (state → timeout)
   */
  const startNavigation = useCallback(() => {
    isNavigatingRef.current = true;
    clearAllTimers();

    // Show loading bar after 200ms delay
    showDelayTimerRef.current = setTimeout(() => {
      setState('loading');
      setProgress(10);

      // Animate progress: simulate indeterminate progress
      progressTimerRef.current = setInterval(() => {
        setProgress((prev) => {
          // Slow down as it approaches 90%
          if (prev >= 90) return prev;
          const increment = Math.max(1, (90 - prev) * 0.1);
          return Math.min(90, prev + increment);
        });
      }, 300);
    }, 200);

    // Timeout after 10 seconds
    timeoutTimerRef.current = setTimeout(() => {
      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current);
        progressTimerRef.current = null;
      }
      setState('timeout');
    }, 10000);
  }, [clearAllTimers]);

  /**
   * Completes the navigation (page is ready):
   * - Fills progress to 100%
   * - Hides within 100ms
   */
  const completeNavigation = useCallback(() => {
    isNavigatingRef.current = false;
    clearAllTimers();

    // Quick fill to 100% then hide
    setProgress(100);

    hideTimerRef.current = setTimeout(() => {
      setState('idle');
      setProgress(0);
    }, 100);
  }, [clearAllTimers]);

  // Detect route changes via pathname/searchParams
  useEffect(() => {
    const currentSearch = searchParams?.toString();
    const prevPathname = prevPathnameRef.current;
    const prevSearch = prevSearchParamsRef.current;

    if (pathname !== prevPathname || currentSearch !== prevSearch) {
      // Route has changed — complete the navigation
      if (isNavigatingRef.current || state !== 'idle') {
        completeNavigation();
      }

      // Update refs
      prevPathnameRef.current = pathname;
      prevSearchParamsRef.current = currentSearch;
    }
  }, [pathname, searchParams, state, completeNavigation]);

  // Listen for click events on links to start navigation early
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const anchor = target.closest('a');

      if (!anchor) return;

      const href = anchor.getAttribute('href');
      if (!href) return;

      // Skip external links, hash links, and same-page links
      if (
        href.startsWith('http') ||
        href.startsWith('#') ||
        href.startsWith('mailto:') ||
        href.startsWith('tel:') ||
        anchor.target === '_blank'
      ) {
        return;
      }

      // Skip if modifier keys are held (new tab, etc.)
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      // Check if it's a different route
      const url = new URL(href, window.location.origin);
      const currentSearch = searchParams?.toString() ?? '';
      if (url.pathname === pathname && url.search === `?${currentSearch}`) {
        return;
      }

      // Start navigation loading
      startNavigation();
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [pathname, searchParams, startNavigation]);

  // Handle browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      startNavigation();
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [startNavigation]);

  // Cleanup on unmount
  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const handleReturnToPrevious = () => {
    clearAllTimers();
    setState('idle');
    setProgress(0);
    isNavigatingRef.current = false;
    router.back();
  };

  // When idle with no progress, hide completely
  if (state === 'idle' && progress === 0) {
    return (
      <div aria-hidden="true" className="fixed top-0 left-0 right-0 z-[60] h-0" />
    );
  }

  return (
    <>
      {/* Progress bar */}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
        aria-label="Page loading"
        className={cn(
          'fixed top-0 left-0 right-0 z-[60] h-[3px]',
          state === 'idle' && 'opacity-0 transition-opacity duration-100'
        )}
      >
        <div
          className={cn(
            'h-full bg-[#ec4899] transition-all ease-out',
            state === 'loading' && 'duration-300',
            state === 'idle' && 'duration-100'
          )}
          style={{ width: `${progress}%` }}
        />
        {/* Glow effect at the leading edge */}
        {state === 'loading' && (
          <div
            className="absolute right-0 top-0 h-full w-24 -translate-x-1 opacity-80"
            style={{
              background:
                'linear-gradient(to right, transparent, #ec4899, transparent)',
              boxShadow: '0 0 10px #ec4899, 0 0 5px #ec4899',
            }}
          />
        )}
      </div>

      {/* Timeout message */}
      {state === 'timeout' && (
        <div
          role="alert"
          className={cn(
            'fixed top-3 left-1/2 z-[60] -translate-x-1/2',
            'rounded-lg border border-border bg-card px-4 py-3 shadow-lg',
            'flex items-center gap-3 text-sm animate-in fade-in slide-in-from-top-2 duration-200'
          )}
        >
          <span className="text-muted-foreground">
            Loading is taking longer than expected.
          </span>
          <button
            onClick={handleReturnToPrevious}
            className={cn(
              'whitespace-nowrap font-medium text-[#ec4899] underline underline-offset-2',
              'hover:text-[#ec4899]/80 focus-visible:outline-none focus-visible:ring-2',
              'focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              'min-h-[44px] min-w-[44px] flex items-center'
            )}
          >
            Return to previous
          </button>
        </div>
      )}
    </>
  );
}

export default LoadingBar;
