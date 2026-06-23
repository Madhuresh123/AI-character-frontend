"use client";

import { AlertCircle, RefreshCw, X } from "lucide-react";
import type { MessageError, MessageErrorType } from "./ChatView";

/** Maximum retry attempts for network errors */
const MAX_RETRIES = 3;

export interface MessageErrorIndicatorProps {
  /** The error information for this message */
  error: MessageError;
  /** Retry handler — only available for network errors with retries remaining */
  onRetry?: () => void;
  /** Dismiss error handler */
  onDismiss?: () => void;
}

/**
 * Returns the user-facing error message based on the error type.
 */
function getErrorMessage(type: MessageErrorType): string {
  switch (type) {
    case "timeout":
      return "Message timed out. Please try again.";
    case "network":
      return "Failed to send. Check your connection.";
    case "credits":
      return "Daily credit limit reached.";
    case "service_unavailable":
      return "AI service temporarily unavailable. Please try again shortly.";
    default:
      return "Failed to send message.";
  }
}

/**
 * MessageErrorIndicator — Displays an inline error indicator below a failed message.
 *
 * Shows:
 * - Error icon and contextual message based on error type
 * - Retry button for network errors (up to 3 attempts)
 * - Dismiss button to clear the error
 *
 * Requirements: 11.5, 11.6, 11.7, 11.9
 */
export function MessageErrorIndicator({
  error,
  onRetry,
  onDismiss,
}: MessageErrorIndicatorProps) {
  const canRetry = error.type === "network" && error.retryCount < MAX_RETRIES;
  const retriesRemaining = MAX_RETRIES - error.retryCount;

  return (
    <div
      className="flex items-center justify-end gap-2 px-4 py-1"
      role="alert"
      aria-live="assertive"
    >
      <div className="flex items-center gap-1.5 rounded-md bg-destructive/10 px-2.5 py-1.5 text-xs text-destructive">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{getErrorMessage(error.type)}</span>

        {/* Retry button — shown for network errors with retries remaining */}
        {canRetry && onRetry && (
          <button
            onClick={onRetry}
            className="ml-1.5 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-destructive underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Retry sending message (${retriesRemaining} ${retriesRemaining === 1 ? "attempt" : "attempts"} remaining)`}
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            Retry ({retriesRemaining})
          </button>
        )}

        {/* Show "retries exhausted" message when all retries are used */}
        {error.type === "network" && error.retryCount >= MAX_RETRIES && (
          <span className="ml-1.5 text-xs opacity-75">
            No retries remaining
          </span>
        )}

        {/* Dismiss button */}
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="ml-1 rounded p-0.5 text-destructive/70 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Dismiss error"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
