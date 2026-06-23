'use client';

import { Toaster, toast } from 'sonner';

/**
 * ToastProvider — wraps Sonner's Toaster with dark-themed styling
 * and provides a global toast notification interface.
 *
 * Usage:
 *   Place <ToastProvider /> once in the root layout.
 *   Import { showErrorToast, showSuccessToast } from this module for typed helpers,
 *   or use `toast` directly from 'sonner' anywhere in the app.
 */

const TOAST_DURATION = 5000; // 5 seconds auto-dismiss

export function ToastProvider() {
  return (
    <Toaster
      theme="dark"
      position="bottom-right"
      duration={TOAST_DURATION}
      closeButton
      toastOptions={{
        style: {
          background: '#1e1e1e',
          color: '#ffffff',
          border: '1px solid rgba(255, 255, 255, 0.08)',
        },
        className: 'aether-toast',
      }}
    />
  );
}

/**
 * Show an error toast for 500/server errors.
 * Auto-dismisses in 5s, includes a close button for manual dismissal.
 */
export function showErrorToast(message?: string) {
  toast.error(message || 'Something went wrong. Please try again later.', {
    duration: TOAST_DURATION,
  });
}

/**
 * Show a success toast (e.g., registration success).
 * Auto-dismisses in 5s.
 */
export function showSuccessToast(message: string) {
  toast.success(message, {
    duration: TOAST_DURATION,
  });
}

export { toast };
