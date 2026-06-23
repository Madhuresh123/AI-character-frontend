"use client";

import { useRef, useEffect, useCallback } from "react";
import type { Message } from "@/types/chat.types";
import type { MessageError } from "./ChatView";
import { MessageItem } from "./MessageItem";
import { MessageErrorIndicator } from "./MessageErrorIndicator";

export interface MessageListProps {
  messages: Message[];
  isLoadingMore: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  /** Map of message IDs to their error state */
  messageErrors?: Map<string, MessageError>;
  /** Retry handler for failed messages */
  onRetry?: (messageId: string) => void;
  /** Dismiss error handler */
  onDismissError?: (messageId: string) => void;
}

/**
 * MessageList — Renders messages in chronological order (oldest first).
 *
 * Features:
 * - Scroll-to-bottom when new messages arrive
 * - Preserves scroll position when loading older messages (scroll-up pagination)
 * - Displays a loading spinner at the top while fetching older messages
 * - Triggers onLoadMore when user scrolls near the top and more messages exist
 * - Shows error indicators on failed messages with retry options
 * - Accessible: aria-live="polite" region announces new messages to screen readers
 *
 * Requirements: 10.4, 11.3, 11.4, 11.5, 11.6, 11.7, 11.9
 */
export function MessageList({
  messages,
  isLoadingMore,
  hasMore,
  onLoadMore,
  messageErrors,
  onRetry,
  onDismissError,
}: MessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const prevMessageCountRef = useRef<number>(messages.length);
  const prevScrollHeightRef = useRef<number>(0);
  const isNearBottomRef = useRef<boolean>(true);

  /**
   * Checks if the user is scrolled near the bottom of the container.
   * A threshold of 100px determines "near bottom".
   */
  const checkNearBottom = useCallback(() => {
    const container = containerRef.current;
    if (!container) return true;
    const { scrollTop, scrollHeight, clientHeight } = container;
    return scrollHeight - scrollTop - clientHeight < 100;
  }, []);

  /**
   * Scroll-to-bottom when new messages are appended (user sent or AI responded).
   * Only auto-scrolls if user was already near the bottom.
   */
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const currentCount = messages.length;
    const prevCount = prevMessageCountRef.current;

    if (currentCount > prevCount) {
      // New messages were added
      const addedAtBottom = currentCount > prevCount;
      const prevScrollHeight = prevScrollHeightRef.current;
      const currentScrollHeight = container.scrollHeight;

      if (prevScrollHeight > 0 && !isNearBottomRef.current && addedAtBottom) {
        // Older messages loaded at top — preserve scroll position
        const scrollDiff = currentScrollHeight - prevScrollHeight;
        container.scrollTop += scrollDiff;
      } else {
        // New messages at bottom — scroll to bottom
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    }

    prevMessageCountRef.current = currentCount;
  }, [messages.length]);

  /**
   * Scroll-up detection to trigger loading older messages.
   */
  const handleScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    // Track if user is near bottom for auto-scroll decisions
    isNearBottomRef.current = checkNearBottom();

    // Save scroll height before potential load for scroll preservation
    prevScrollHeightRef.current = container.scrollHeight;

    // Load older messages when scrolled near the top
    if (container.scrollTop < 50 && hasMore && !isLoadingMore) {
      onLoadMore();
    }
  }, [hasMore, isLoadingMore, onLoadMore, checkNearBottom]);

  /**
   * On initial mount, scroll to the bottom to show latest messages.
   */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "instant" });
  }, []);

  // Sort messages in chronological order (oldest first)
  const sortedMessages = [...messages].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  return (
    <div
      ref={containerRef}
      className="flex flex-1 flex-col overflow-y-auto"
      onScroll={handleScroll}
      role="log"
      aria-label="Chat messages"
    >
      {/* Loading spinner for older messages */}
      {isLoadingMore && (
        <div className="flex items-center justify-center py-4" aria-busy="true">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
          <span className="sr-only">Loading older messages</span>
        </div>
      )}

      {/* Load more trigger area */}
      {hasMore && !isLoadingMore && (
        <div className="flex items-center justify-center py-2">
          <button
            onClick={onLoadMore}
            className="text-xs text-muted-foreground underline hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Load older messages
          </button>
        </div>
      )}

      {/* Messages rendered oldest first */}
      <div className="flex flex-col gap-0.5 py-4">
        {sortedMessages.map((message) => {
          const error = messageErrors?.get(message.id);
          return (
            <div key={message.id}>
              <MessageItem message={message} hasError={!!error} />
              {error && (
                <MessageErrorIndicator
                  error={error}
                  onRetry={onRetry ? () => onRetry(message.id) : undefined}
                  onDismiss={
                    onDismissError ? () => onDismissError(message.id) : undefined
                  }
                />
              )}
            </div>
          );
        })}
      </div>

      {/* aria-live region for new message announcements */}
      <div aria-live="polite" aria-atomic="false" className="sr-only">
        {sortedMessages.length > 0 && (
          <span>
            New message from{" "}
            {sortedMessages[sortedMessages.length - 1]?.role === "assistant"
              ? "AI"
              : "you"}
          </span>
        )}
      </div>

      {/* Scroll anchor */}
      <div ref={bottomRef} aria-hidden="true" />
    </div>
  );
}
