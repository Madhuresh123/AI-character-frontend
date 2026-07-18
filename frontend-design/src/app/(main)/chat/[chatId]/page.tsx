'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChatView } from '@/components/chat/ChatView';
import { ChatHistorySidebar } from '@/components/chat/ChatHistorySidebar';
import apiClient from '@/services/api-client';

/**
 * Active chat page with message history sidebar + chat view.
 */
export default function ChatPage({
  params,
}: {
  params: Promise<{ chatId: string }>;
}) {
  const { chatId } = use(params);
  const router = useRouter();
  const [characterId, setCharacterId] = useState<string | undefined>();
  const [characterName, setCharacterName] = useState<string | undefined>();

  useEffect(() => {
    async function fetchCharacterInfo() {
      try {
        // Check for preview/new mode (chatId starts with "new-" or "preview-")
        const isPreview = chatId.startsWith('new-') || chatId.startsWith('preview-');
        const actualCharId = isPreview ? chatId.replace(/^(new-|preview-)/, '') : null;

        if (isPreview && actualCharId) {
          const previewStored = localStorage.getItem(`chat_new_${actualCharId}_character`) || localStorage.getItem(`chat_preview_${actualCharId}_character`);
          if (previewStored) {
            const parsed = JSON.parse(previewStored);
            setCharacterId(parsed.id);
            setCharacterName(parsed.name);
            return;
          }
          // Fetch character name
          try {
            const charRes = await apiClient.get(`/characters/${actualCharId}`);
            setCharacterId(actualCharId);
            setCharacterName(charRes.data?.name || 'AI Character');
          } catch { setCharacterId(actualCharId); setCharacterName('AI Character'); }
          return;
        }

        const stored = localStorage.getItem(`chat_${chatId}_character`);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.name && !parsed.name.match(/^[0-9a-f]{8}-/)) {
            setCharacterId(parsed.id);
            setCharacterName(parsed.name);
            return;
          }
          if (parsed.id) {
            setCharacterId(parsed.id);
            try {
              const charRes = await apiClient.get(`/characters/${parsed.id}`);
              const charName = charRes.data?.name;
              if (charName) {
                setCharacterName(charName);
                localStorage.setItem(`chat_${chatId}_character`, JSON.stringify({ id: parsed.id, name: charName }));
                return;
              }
            } catch { /* fall through */ }
          }
        }

        const charListRes = await apiClient.get('/characters');
        const characters = charListRes.data?.items || [];
        if (characters.length > 0) {
          setCharacterId(characters[0].id);
          setCharacterName(characters[0].name);
        }
      } catch { /* silent */ }
    }

    fetchCharacterInfo();
  }, [chatId]);

  useEffect(() => {
    if (chatId) {
      try {
        localStorage.setItem('last_chat_id', chatId);
      } catch { /* silent */ }
    }
  }, [chatId]);

  return (
    <section className="flex h-[calc(100vh-4rem)]" style={{ backgroundColor: '#131313' }}>
      {/* Chat history sidebar — visible on desktop (lg+) */}
      <div className="hidden lg:block shrink-0">
        <ChatHistorySidebar
          activeChatId={chatId}
          onSelectChat={(id) => router.push(`/chat/${id}`)}
          onNewChat={() => router.push('/characters')}
        />
      </div>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0" style={{ backgroundColor: '#131313' }}>
        <ChatView
          chatId={chatId}
          characterId={characterId}
          characterName={characterName}
        />
      </div>
    </section>
  );
}
