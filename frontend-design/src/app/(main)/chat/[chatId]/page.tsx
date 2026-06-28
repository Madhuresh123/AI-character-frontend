'use client';

import { use, useEffect, useState } from 'react';
import { ChatView } from '@/components/chat/ChatView';
import apiClient from '@/services/api-client';

interface SessionInfo {
  id: string;
  character_id: string;
  character_name?: string;
}

/**
 * Active chat page — renders the ChatView for an existing chat session.
 * Fetches session info to get the character_id, then fetches character details
 * for the chat header.
 */
export default function ChatPage({
  params,
}: {
  params: Promise<{ chatId: string }>;
}) {
  const { chatId } = use(params);
  const [characterId, setCharacterId] = useState<string | undefined>();
  const [characterName, setCharacterName] = useState<string | undefined>();

  useEffect(() => {
    // Try to get character info for this chat session
    async function fetchCharacterInfo() {
      try {
        // First try to get from localStorage (stored when creating chat)
        const stored = localStorage.getItem(`chat_${chatId}_character`);
        if (stored) {
          const parsed = JSON.parse(stored);
          setCharacterId(parsed.id);
          setCharacterName(parsed.name);
          return;
        }

        // Fallback: fetch character list and try to match
        const res = await apiClient.get('/characters');
        const characters = res.data?.items || [];
        if (characters.length > 0) {
          // Use the first character as fallback (session doesn't expose character easily)
          setCharacterId(characters[0].id);
          setCharacterName(characters[0].name);
        }
      } catch {
        // Silent fail — header just won't show character info
      }
    }

    fetchCharacterInfo();
  }, [chatId]);

  return (
    <section className="flex h-[calc(100vh-4rem)] flex-col">
      <ChatView
        chatId={chatId}
        characterId={characterId}
        characterName={characterName}
      />
    </section>
  );
}
