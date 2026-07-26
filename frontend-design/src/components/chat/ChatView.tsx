"use client";

import { useMemo, useCallback, useRef, useState, useEffect, startTransition } from "react";
import type { Message } from "@/types/chat.types";
import type { ApiClientError } from "@/services/api-client";
import { useMessagesQuery } from "@/queries/useMessagesQuery";
import { useSendMessageMutation } from "@/queries/useSendMessageMutation";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { setCreditExhausted } from "@/store/slices/authSlice";
import { useCredits } from "@/hooks/useCredits";
import { MessageList } from "./MessageList";
import { MessageInput, type MessageInputHandle } from "./MessageInput";
import { TypingIndicator } from "./TypingIndicator";
import { ChatHeader } from "./ChatHeader";
import { CreditDepletionNotice } from "@/components/credits/CreditDepletionNotice";
import { CreditWarning } from "@/components/credits/CreditWarning";

export interface ChatViewProps {
  /** The active chat session ID (maps to the URL param chatId) */
  chatId: string;
  /** Optional character ID for display context */
  characterId?: string;
  /** Optional character name for screen reader announcements */
  characterName?: string;
}

/** Error types that can occur when sending a message */
export type MessageErrorType = "timeout" | "network" | "credits" | "service_unavailable";

/** Tracks error state for a specific failed message */
export interface MessageError {
  messageId: string;
  type: MessageErrorType;
  retryCount: number;
}

/** Maximum retry attempts for network errors */
const MAX_RETRIES = 3;

/**
 * ChatView — Orchestrates the message list, message input, and typing indicator
 * for an active chat session.
 *
 * Responsibilities:
 * - Fetches messages via useMessagesQuery (infinite query for pagination)
 * - Manages send state via useSendMessageMutation
 * - Shows TypingIndicator while awaiting AI response
 * - Provides onLoadMore callback for loading older messages
 * - Handles all error scenarios from message send (timeout, network, 403, 503)
 *
 * Requirements: 10.4, 11.3, 11.4, 11.5, 11.6, 11.7, 11.9
 */
export function ChatView({ chatId, characterId, characterName }: ChatViewProps) {
  const dispatch = useAppDispatch();
  const { user, isGuest, guestId, creditExhausted, accessToken } = useAppSelector(
    (state) => state.auth
  );

  // Credit state from the useCredits hook (server-authoritative)
  const { remaining, isError: isCreditQueryError, isLowCredits } = useCredits();

  // Determine if credits are depleted: explicit exhaustion flag OR remaining === 0
  const isCreditsExhausted = creditExhausted || remaining === 0;

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useMessagesQuery(chatId, user?.id);

  const sendMessageMutation = useSendMessageMutation();
  const messageInputRef = useRef<MessageInputHandle>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Focus management: move focus to the message input when chat loads
  const hasFocusedRef = useRef(false);
  useEffect(() => {
    if (!isLoading && !hasFocusedRef.current) {
      hasFocusedRef.current = true;
      // Delay slightly to ensure the textarea is rendered
      requestAnimationFrame(() => {
        const textarea = chatContainerRef.current?.querySelector<HTMLTextAreaElement>(
          'textarea'
        );
        textarea?.focus();
      });
    }
  }, [isLoading]);

  // Track failed messages with their error types and retry counts
  const [messageErrors, setMessageErrors] = useState<Map<string, MessageError>>(
    () => new Map()
  );

  // Track the last sent message content for retries
  const lastSentContentRef = useRef<string>("");
  // Track the message ID created during the optimistic update
  const pendingMessageIdRef = useRef<string>("");

  // Flatten all pages into a single messages array.
  const messages: Message[] = useMemo(() => {
    if (!data?.pages) return [];
    const allPages = [...data.pages].reverse();
    return allPages.flatMap((page) => page.items);
  }, [data?.pages]);

  // Determine if typing indicator should show (mutation is pending)
  const isTyping = sendMessageMutation.isPending;

  // Determine if message input should be disabled
  const isInputDisabled = isTyping || isCreditsExhausted;

  // Get the user ID to send with messages
  const userId = user?.id ?? guestId ?? "";

  /**
   * Classify an error from the mutation into a MessageErrorType.
   */
  const classifyError = useCallback((error: unknown): MessageErrorType => {
    const apiError = error as ApiClientError;

    // Timeout: status is null with code TIMEOUT, or no status
    if (apiError?.code === "TIMEOUT") {
      return "timeout";
    }

    // 403 INSUFFICIENT_CREDITS
    if (apiError?.status === 403 || apiError?.code === "INSUFFICIENT_CREDITS") {
      return "credits";
    }

    // 503 Service Unavailable
    if (apiError?.status === 503) {
      return "service_unavailable";
    }

    // Network error (no status, or NETWORK_ERROR code)
    if (apiError?.code === "NETWORK_ERROR" || apiError?.status === null) {
      return "network";
    }

    // Default to network error for unknown error types
    return "network";
  }, []);

  /**
   * Handle errors from the send message mutation.
   * Uses startTransition for error state updates to keep INP < 200ms.
   */
  const handleSendError = useCallback(
    (error: unknown) => {
      const errorType = classifyError(error);
      const messageId = pendingMessageIdRef.current || `error-${Date.now()}`;

      // Re-enable input via imperative handle
      messageInputRef.current?.handleSendComplete();

      // Wrap error state updates in startTransition to avoid blocking main thread
      startTransition(() => {
        switch (errorType) {
          case "timeout": {
            setMessageErrors((prev) => {
              const next = new Map(prev);
              next.set(messageId, { messageId, type: "timeout", retryCount: 0 });
              return next;
            });
            break;
          }

          case "network": {
            setMessageErrors((prev) => {
              const next = new Map(prev);
              const existing = prev.get(messageId);
              next.set(messageId, {
                messageId,
                type: "network",
                retryCount: existing?.retryCount ?? 0,
              });
              return next;
            });
            break;
          }

          case "credits": {
            dispatch(setCreditExhausted(true));
            setMessageErrors((prev) => {
              const next = new Map(prev);
              next.set(messageId, { messageId, type: "credits", retryCount: 0 });
              return next;
            });
            break;
          }

          case "service_unavailable": {
            setMessageErrors((prev) => {
              const next = new Map(prev);
              next.set(messageId, {
                messageId,
                type: "service_unavailable",
                retryCount: 0,
              });
              return next;
            });
            break;
          }
        }
      });
    },
    [classifyError, dispatch]
  );

  /**
   * Handle sending a message.
   */
  const handleSendMessage = useCallback(
    (content: string) => {
      // Check if user is logged in before sending message
      if (!accessToken) {
        // Not authenticated — redirect to login with return URL
        if (typeof window !== 'undefined') {
          const returnUrl = encodeURIComponent(window.location.pathname);
          window.location.href = `/login?redirect=${returnUrl}`;
        }
        return;
      }

      if (!chatId || !userId || isInputDisabled) return;

      // Store content for potential retry
      lastSentContentRef.current = content;
      // Generate an optimistic message ID for tracking
      pendingMessageIdRef.current = `optimistic-${Date.now()}`;

      sendMessageMutation.mutate(
        { chatId, content, userId },
        {
          onSuccess: (data) => {
            // Clear any previous error for this message
            setMessageErrors((prev) => {
              if (prev.size === 0) return prev;
              const next = new Map(prev);
              next.delete(pendingMessageIdRef.current);
              return next;
            });
            // Re-enable input
            messageInputRef.current?.handleSendComplete();

            // Server-authoritative credit update: if remaining_credits = 0, mark exhausted
            if (data.remaining_credits !== undefined && data.remaining_credits <= 0) {
              dispatch(setCreditExhausted(true));
            }
          },
          onError: (error) => {
            handleSendError(error);
          },
        }
      );
    },
    [chatId, userId, isInputDisabled, user?.id, guestId, accessToken, sendMessageMutation, handleSendError, dispatch]
  );

  /**
   * Retry sending a failed message (for network errors, up to MAX_RETRIES).
   */
  const handleRetry = useCallback(
    (messageId: string) => {
      const errorEntry = messageErrors.get(messageId);
      if (!errorEntry || errorEntry.retryCount >= MAX_RETRIES) return;

      const content = lastSentContentRef.current;
      if (!content || !chatId || !userId) return;

      // Increment retry count
      setMessageErrors((prev) => {
        const next = new Map(prev);
        next.set(messageId, {
          ...errorEntry,
          retryCount: errorEntry.retryCount + 1,
        });
        return next;
      });

      // Update the pending message ID to the current one being retried
      pendingMessageIdRef.current = messageId;

      sendMessageMutation.mutate(
        { chatId, content, userId },
        {
          onSuccess: () => {
            // Clear error on success
            setMessageErrors((prev) => {
              const next = new Map(prev);
              next.delete(messageId);
              return next;
            });
            messageInputRef.current?.handleSendComplete();
          },
          onError: (error) => {
            const newErrorType = classifyError(error);
            setMessageErrors((prev) => {
              const next = new Map(prev);
              const existing = prev.get(messageId);
              next.set(messageId, {
                messageId,
                type: newErrorType,
                retryCount: (existing?.retryCount ?? 0),
              });
              return next;
            });
            messageInputRef.current?.handleSendComplete();
          },
        }
      );
    },
    [messageErrors, chatId, userId, sendMessageMutation, classifyError]
  );

  /**
   * Dismiss an error for a specific message.
   */
  const handleDismissError = useCallback((messageId: string) => {
    setMessageErrors((prev) => {
      const next = new Map(prev);
      next.delete(messageId);
      return next;
    });
  }, []);

  // Handle loading older messages
  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  // Loading state for initial fetch
  if (isLoading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="mt-3 text-sm text-muted-foreground">
          Loading messages...
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-chat flex-col" ref={chatContainerRef}>
      {/* Character info header */}
      {characterId && characterName && (
        <ChatHeader
          characterId={characterId}
          characterName={characterName}
        />
      )}

      {/* Message list with scroll-to-bottom and pagination */}
      <MessageList
        messages={messages}
        isLoadingMore={isFetchingNextPage}
        hasMore={!!hasNextPage}
        onLoadMore={handleLoadMore}
        messageErrors={messageErrors}
        onRetry={handleRetry}
        onDismissError={handleDismissError}
        characterName={characterName}
      />

      {/* Typing indicator — shown while AI response is pending */}
      {isTyping && <TypingIndicator />}

      {/* API expired/unavailable banner */}
      {messageErrors.size > 0 && Array.from(messageErrors.values()).some(e => e.type === 'network' || e.type === 'service_unavailable' || e.type === 'timeout') && (
        <div
          className="mx-4 mb-2 px-4 py-3 rounded-xl text-sm text-center"
          style={{ backgroundColor: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.3)', color: '#f87171' }}
          role="alert"
        >
          Sorry, API got expired. Please contact developer to update the API.
        </div>
      )}

      {/* Low credit warning (shown when 0 < remaining ≤ 2, not yet exhausted) */}
      {isLowCredits && !isCreditsExhausted && (
        <div className="px-4 pb-2">
          <CreditWarning />
        </div>
      )}

      {/* Credit depletion notice — shown when credits are exhausted */}
      {isCreditsExhausted && (
        <CreditDepletionNotice isGuest={isGuest} />
      )}

      {/* Message input with imperative handle for rate-limit and send-complete */}
      <div className="shrink-0">
        <MessageInput
          ref={messageInputRef}
          onSend={handleSendMessage}
          disabled={isInputDisabled}
          maxLength={2000}
          placeholder={
            isCreditsExhausted
              ? "Daily credit limit reached"
              : "Type a message..."
          }
        />
        {/* Stale credit data indicator when GET /api/v1/credits failed */}
        {isCreditQueryError && !isCreditsExhausted && (
          <p
            className="mt-2 flex items-center gap-1 text-xs text-muted-foreground/70"
            role="status"
            aria-live="polite"
          >
            <StaleDataIcon />
            Credit information may be outdated
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Small icon indicator for stale/outdated credit data in the chat view.
 */
function StaleDataIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-yellow-500"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}
