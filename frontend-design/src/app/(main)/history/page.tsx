'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useChatsQuery } from '@/queries/useChatsQuery';
import { ChatHistoryList } from '@/components/chat/ChatHistoryList';
import { AuthGuard } from '@/components/auth/AuthGuard';

/**
 * Chat History page — displays a list of past chat sessions.
 *
 * - Protected route: requires authentication (wrapped with AuthGuard)
 * - Reads `page` from URL search params (defaults to 1)
 * - Uses useChatsQuery hook for data fetching with React Query
 * - On page change: updates URL query params
 * - On session select: navigates to /chat/{sessionId} to load message history
 *
 * Validates: Requirements 10.5, 10.6, 10.7, 13.1
 */
export default function HistoryPage() {
  return (
    <AuthGuard>
      <HistoryContent />
    </AuthGuard>
  );
}

function HistoryContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const currentPage = Number(searchParams.get('page')) || 1;
  const pageSize = 20;

  const { data, isLoading, error, refetch } = useChatsQuery(currentPage, pageSize);

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (page === 1) {
      params.delete('page');
    } else {
      params.set('page', String(page));
    }
    const query = params.toString();
    router.push(query ? `/history?${query}` : '/history');
  };

  return (
    <section className="mx-auto min-h-content max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Chat History</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Resume a previous conversation or browse your past chats
        </p>
      </header>

      <ChatHistoryList
        sessions={data?.items ?? []}
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        pagination={
          data
            ? {
                page: data.page,
                pages: data.pages,
                total: data.total,
                page_size: data.page_size,
              }
            : null
        }
        onPageChange={handlePageChange}
      />
    </section>
  );
}
