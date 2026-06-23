'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

/** staleTime for character data: 5 minutes (300 000 ms) */
const CHARACTERS_STALE_TIME = 5 * 60 * 1000;

/** staleTime for chat/session data: 60 seconds (60 000 ms) */
const CHATS_STALE_TIME = 60 * 1000;

/**
 * Default stale time used for queries that don't specify their own.
 * Character queries should override with CHARACTERS_STALE_TIME;
 * chat queries should override with CHATS_STALE_TIME.
 */
const DEFAULT_STALE_TIME = CHATS_STALE_TIME;

/** Garbage collection time: 10 minutes */
const GC_TIME = 10 * 60 * 1000;

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: DEFAULT_STALE_TIME,
        gcTime: GC_TIME,
        retry: 3,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

export { CHARACTERS_STALE_TIME, CHATS_STALE_TIME };

interface QueryProviderProps {
  children: ReactNode;
}

/**
 * React Query provider wrapper.
 *
 * Creates one QueryClient per component lifecycle to avoid
 * sharing cache between requests in SSR and between tests.
 */
export function QueryProvider({ children }: QueryProviderProps) {
  const [queryClient] = useState(makeQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
