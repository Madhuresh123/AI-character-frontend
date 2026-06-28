'use client';

import { startTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { ChatSession } from '@/types/chat.types';
import type { ApiError } from '@/types/api.types';
import type { PaginationMeta } from '@/types/credit.types';
import { truncateDescription } from '@/utils/format';
import { Loader2, MessageSquare } from 'lucide-react';

export interface ChatHistoryListProps {
  sessions: ChatSession[];
  isLoading: boolean;
  error: ApiError | Error | null;
  onRetry: () => void;
  pagination: PaginationMeta | null;
  onPageChange: (page: number) => void;
}

/**
 * Formats an ISO date string into a human-readable relative or absolute date.
 */
function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

/**
 * Extracts a user-friendly error message from ApiError or standard Error.
 */
function getErrorMessage(error: ApiError | Error): string {
  if ('error' in error && error.error?.message) {
    return error.error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'Failed to load chat history. Please try again.';
}

/**
 * ChatHistoryList renders a list of past chat sessions.
 *
 * Each item displays:
 * - Character name (character_id as placeholder since name is not in session)
 * - Last message preview (truncated to 100 characters)
 * - Last message timestamp (formatted)
 *
 * Handles:
 * - Loading state with spinner
 * - Error state with retry button
 * - Empty state message
 * - Pagination controls
 * - On session click: navigates to /chat/{sessionId}
 *
 * Validates: Requirements 10.5, 10.6, 10.7
 */
export function ChatHistoryList({
  sessions,
  isLoading,
  error,
  onRetry,
  pagination,
  onPageChange,
}: ChatHistoryListProps) {
  const router = useRouter();

  const handleSessionClick = (sessionId: string) => {
    // Use startTransition to keep the click interaction responsive (INP < 200ms).
    startTransition(() => {
      router.push(`/chat/${sessionId}`);
    });
  };

  // Loading state
  if (isLoading && sessions.length === 0) {
    return (
      <div
        className="flex min-h-[30vh] items-center justify-center"
        role="status"
        aria-label="Loading chat history"
      >
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading chat history...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-4 py-16"
        role="alert"
      >
        <p className="text-center text-muted-foreground">
          {getErrorMessage(error)}
        </p>
        <button
          onClick={onRetry}
          className="min-h-[44px] min-w-[44px] rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Retry
        </button>
      </div>
    );
  }

  // Empty state
  if (!isLoading && sessions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-16">
        <MessageSquare className="h-12 w-12 text-muted-foreground/50" />
        <p className="text-center text-muted-foreground">
          No chat history yet. Start a conversation with a character!
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Session list */}
      <ul className="flex flex-col gap-2" aria-label="Chat sessions">
        {sessions.map((session) => (
          <li key={session.id}>
            <button
              onClick={() => handleSessionClick(session.id)}
              className="flex w-full items-start gap-3 rounded-lg border border-border bg-card p-4 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background min-h-[44px]"
              aria-label={`Chat with character ${session.character_id}, last message: ${session.last_message_preview || 'No messages yet'}`}
            >
              {/* Icon */}
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <MessageSquare className="h-5 w-5 text-primary" />
              </div>

              {/* Content */}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                {/* Character name and timestamp */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground truncate">
                    Chat
                  </span>
                  {session.last_message_at && (
                    <time
                      dateTime={session.last_message_at}
                      className="shrink-0 text-xs text-muted-foreground"
                    >
                      {formatDate(session.last_message_at)}
                    </time>
                  )}
                </div>

                {/* Last message preview - truncated to 100 chars */}
                <p className="text-sm text-muted-foreground truncate">
                  {session.last_message_preview
                    ? truncateDescription(session.last_message_preview, 100)
                    : 'No messages yet'}
                </p>
              </div>
            </button>
          </li>
        ))}
      </ul>

      {/* Pagination controls */}
      {pagination && pagination.pages > 1 && (
        <nav
          aria-label="Chat history pagination"
          className="flex items-center justify-center gap-2 pt-4"
        >
          <button
            onClick={() => onPageChange(pagination.page - 1)}
            disabled={pagination.page <= 1}
            className="min-h-[44px] min-w-[44px] rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            aria-label="Previous page"
          >
            Previous
          </button>
          <span className="text-sm text-muted-foreground" aria-current="page">
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            onClick={() => onPageChange(pagination.page + 1)}
            disabled={pagination.page >= pagination.pages}
            className="min-h-[44px] min-w-[44px] rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            aria-label="Next page"
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}

export default ChatHistoryList;
