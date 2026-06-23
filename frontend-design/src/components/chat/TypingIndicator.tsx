"use client";

/**
 * TypingIndicator — Animated dots shown while the AI response is pending.
 *
 * Displays three animated dots in a pulsing sequence to indicate the AI
 * character is "typing" a response. Uses a subtle bounce animation with
 * staggered delays for visual rhythm.
 *
 * Accessibility: aria-live="polite" announces the typing state to screen readers.
 */
export function TypingIndicator() {
  return (
    <div
      className="flex items-start gap-2 px-4 py-2"
      role="status"
      aria-live="polite"
      aria-label="AI is typing a response"
    >
      <div className="rounded-2xl rounded-tl-sm bg-card border border-border px-4 py-3">
        <div className="flex items-center gap-1">
          <span
            className="inline-block h-2 w-2 animate-bounce rounded-full bg-muted-foreground"
            style={{ animationDelay: "0ms", animationDuration: "1s" }}
            aria-hidden="true"
          />
          <span
            className="inline-block h-2 w-2 animate-bounce rounded-full bg-muted-foreground"
            style={{ animationDelay: "150ms", animationDuration: "1s" }}
            aria-hidden="true"
          />
          <span
            className="inline-block h-2 w-2 animate-bounce rounded-full bg-muted-foreground"
            style={{ animationDelay: "300ms", animationDuration: "1s" }}
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}
