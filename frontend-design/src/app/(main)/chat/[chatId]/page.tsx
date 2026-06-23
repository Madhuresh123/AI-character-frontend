'use client';

import { use } from 'react';
import { ChatView } from '@/components/chat/ChatView';

/**
 * Active chat page — renders the ChatView for an existing chat session.
 *
 * Extracts the chatId from dynamic route params and passes it to ChatView,
 * which handles message fetching, sending, and display.
 *
 * Requirements: 10.1, 10.2, 10.4
 */
export default function ChatPage({
  params,
}: {
  params: Promise<{ chatId: string }>;
}) {
  const { chatId } = use(params);

  return (
    <section className="flex h-[calc(100vh-4rem)] flex-col">
      <ChatView chatId={chatId} />
    </section>
  );
}
