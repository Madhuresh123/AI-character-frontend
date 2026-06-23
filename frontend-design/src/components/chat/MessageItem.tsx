"use client";

import { useMemo } from "react";
import type { Message } from "@/types/chat.types";

export interface MessageItemProps {
  message: Message;
  /** Whether this message has an associated send error */
  hasError?: boolean;
}

/**
 * Formats a timestamp string to a human-readable time (e.g., "2:30 PM").
 */
function formatTimestamp(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    return date.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

/**
 * MessageItem — Renders a single chat message with role-based styling.
 *
 * - User messages: right-aligned with primary accent background
 * - Assistant messages: left-aligned with card background
 * - Shows timestamp below each message
 * - Accessible: proper semantic structure
 */
export function MessageItem({ message, hasError = false }: MessageItemProps) {
  const isUser = message.role === "user";
  const timestamp = useMemo(
    () => formatTimestamp(message.created_at),
    [message.created_at]
  );

  return (
    <div
      className={`flex w-full ${isUser ? "justify-end" : "justify-start"} px-4 py-1`}
    >
      <div
        className={`flex max-w-[80%] flex-col gap-1 sm:max-w-[70%] ${
          isUser ? "items-end" : "items-start"
        }`}
      >
        <div
          className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
            isUser
              ? "rounded-tr-sm bg-primary text-primary-foreground"
              : "rounded-tl-sm border border-border bg-card text-card-foreground"
          } ${hasError ? "opacity-70 ring-1 ring-destructive/50" : ""}`}
        >
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        <span
          className="px-1 text-[10px] text-muted-foreground"
          aria-label={`Sent at ${timestamp}`}
        >
          {timestamp}
        </span>
      </div>
    </div>
  );
}
