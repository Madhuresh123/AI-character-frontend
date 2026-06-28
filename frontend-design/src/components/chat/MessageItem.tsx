"use client";

import type { Message } from "@/types/chat.types";

const C = {
  headerColor: "#ffffff",
  paraColor: "#9ca3af",
  gradient: "linear-gradient(to right, #c084fc, #ec4899)",
};

export interface MessageItemProps {
  message: Message;
  hasError?: boolean;
  characterEmoji?: string;
  characterColor?: string;
}

/**
 * MessageItem matching the Figma chat design:
 * - AI: dark bubble left-aligned + character avatar + reaction icons
 * - User: gradient pink bubble right-aligned + "M" avatar
 */
export function MessageItem({ message, hasError = false, characterEmoji = "🌙", characterColor = "#818cf8" }: MessageItemProps) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex items-end justify-end gap-2.5 px-4 py-2">
        <div
          className={`max-w-xs lg:max-w-sm px-4 py-3 text-sm leading-relaxed ${hasError ? 'opacity-70' : ''}`}
          style={{
            background: C.gradient,
            color: "#fff",
            borderRadius: "18px 18px 4px 18px",
          }}
        >
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        {/* User avatar */}
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 text-white"
          style={{ background: "rgba(255,255,255,0.15)", border: "1.5px solid rgba(255,255,255,0.2)" }}
        >
          M
        </div>
      </div>
    );
  }

  // AI message
  return (
    <div className="flex items-end gap-2.5 px-4 py-2">
      {/* Character avatar */}
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center text-lg shrink-0 mb-7"
        style={{
          background: `radial-gradient(ellipse, ${characterColor}55, #1a1a1a)`,
          border: `1.5px solid ${characterColor}44`,
        }}
      >
        {characterEmoji}
      </div>

      <div className="flex flex-col gap-1.5 max-w-xs lg:max-w-sm">
        <div
          className="px-4 py-3 text-sm leading-relaxed"
          style={{
            backgroundColor: "#1e1e2a",
            color: C.headerColor,
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "18px 18px 18px 4px",
          }}
        >
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        {/* Reaction icons */}
        <div className="flex items-center gap-3 pl-1">
          <button className="transition-colors hover:opacity-80" style={{ color: C.paraColor }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3"/></svg>
          </button>
          <button className="transition-colors hover:opacity-80" style={{ color: C.paraColor }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 15v4a3 3 0 003 3l4-9V2H5.72a2 2 0 00-2 1.7l-1.38 9a2 2 0 002 2.3H10zM17 2h2.67A2.31 2.31 0 0122 4v7a2.31 2.31 0 01-2.33 2H17"/></svg>
          </button>
          <button className="transition-colors hover:opacity-80" style={{ color: C.paraColor }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 010 7.07M19.07 4.93a10 10 0 010 14.14"/></svg>
          </button>
          <button className="transition-colors hover:opacity-80" style={{ color: C.paraColor }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          </button>
        </div>
      </div>
    </div>
  );
}
