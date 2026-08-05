'use client';

import { use, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useCreateChatMutation } from '@/queries/useChatsQuery';
import { useAppSelector } from '@/store/hooks';

/**
 * New chat page — creates a chat session with the given character and
 * navigates to the active chat view on success.
 *
 * Flow:
 * 1. Extract characterId from route params
 * 2. On mount: POST to /api/v1/chats with characterId + userId/guestId
 * 3. On 201 success: router.replace(/chat/{newChatId})
 * 4. On error (401/404/timeout): show error with retry button
 *
 * Requirements: 10.1, 10.2, 10.3
 */
export default function NewChatPage({
  params,
}: {
  params: Promise<{ characterId: string }>;
}) {
  const { characterId } = use(params);
  const router = useRouter();
  const [hasAttempted, setHasAttempted] = useState(false);

  const { user, guestId, accessToken } = useAppSelector((state) => state.auth);
  const createChatMutation = useCreateChatMutation();
  const [charName, setCharName] = useState<string | null>(null); // null = loading

  // Fetch character name on mount
  useEffect(() => {
    async function fetchName() {
      try {
        const { getCharacter } = await import('@/services/character.service');
        const character = await getCharacter(characterId);
        setCharName(character.name);
      } catch {
        setCharName(''); // failed but allow chat to proceed
      }
    }
    fetchName();
  }, [characterId]);

  const createNewChat = useCallback(() => {
    createChatMutation.mutate(
      {
        characterId,
        userId: user?.id ?? undefined,
        guestId: guestId ?? undefined,
      },
      {
        onSuccess: (session) => {
          // Store character info with actual name for the chat header
          try {
            localStorage.setItem(`chat_${session.id}_character`, JSON.stringify({
              id: characterId,
              name: charName || 'AI Character',
            }));
            localStorage.setItem('last_chat_id', session.id);
          } catch { /* silent */ }
          router.replace(`/chat/${session.id}`);
        },
      }
    );
  }, [characterId, user?.id, guestId, charName, createChatMutation, router]);

  // Auto-trigger chat creation AFTER character name is fetched
  // Only create session if user is authenticated
  useEffect(() => {
    if (!hasAttempted && charName !== null) {
      setHasAttempted(true);
      if (accessToken) {
        createNewChat();
      } else {
        // Not logged in — go to chat page with characterId as the chatId placeholder
        // User will be prompted to login when they try to send a message
        try {
          localStorage.setItem(`chat_preview_${characterId}_character`, JSON.stringify({
            id: characterId,
            name: charName || 'AI Character',
          }));
        } catch { /* silent */ }
        router.replace(`/chat/preview-${characterId}`);
      }
    }
  }, [hasAttempted, charName, accessToken, characterId, createNewChat, router]);

  // Loading state
  if (createChatMutation.isPending) {
    return (
      <section className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-3 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">
            Starting conversation...
          </p>
          <p className="text-xs text-muted-foreground/60 mt-2 max-w-xs text-center">
            This project uses free tier service. Please wait.
          </p>
        </div>
      </section>
    );
  }

  // Error state with retry
  if (createChatMutation.isError) {
    const error = createChatMutation.error;
    const statusCode = (error as { status?: number })?.status;

    // 401 means not logged in — show the chat interface anyway
    // User will be prompted to login when they try to send a message
    if (statusCode === 401) {
      try {
        localStorage.setItem(`chat_new_${characterId}_character`, JSON.stringify({
          id: characterId,
          name: charName || 'AI Character',
        }));
      } catch { /* silent */ }
      router.replace(`/chat/new-${characterId}`);
      return null;
    }

    let errorMessage = 'Failed to start the conversation. Please try again.';
    if (statusCode === 404) {
      errorMessage = 'Character not found. It may have been removed.';
    } else if (error?.name === 'TimeoutError' || error?.message?.includes('timeout')) {
      errorMessage = 'The request timed out. Please check your connection and try again.';
    }

    return (
      <section className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div
          className="flex flex-col items-center gap-4 text-center"
          role="alert"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-6 w-6 text-destructive"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-foreground">
            Could not start chat
          </h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            {errorMessage}
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => createNewChat()}
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Try again
            </button>
            <button
              onClick={() => router.back()}
              className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Go back
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Idle/success transitional state (brief flash before redirect)
  return (
    <section className="flex h-[calc(100vh-4rem)] items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="h-10 w-10 animate-spin rounded-full border-3 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground">
          Starting conversation...
        </p>
      </div>
    </section>
  );
}
