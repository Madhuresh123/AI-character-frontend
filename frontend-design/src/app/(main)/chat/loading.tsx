/**
 * Loading UI for chat routes.
 *
 * Displays a skeleton matching the chat interface layout:
 * - Message area with placeholder message bubbles
 * - Input area skeleton at the bottom
 *
 * Next.js App Router automatically shows this during route transitions.
 */
export default function ChatLoading() {
  return (
    <section className="flex h-[calc(100vh-4rem)] flex-col">
      {/* Messages area skeleton */}
      <div className="flex-1 space-y-4 overflow-hidden px-4 py-6">
        {/* Assistant message skeleton */}
        <div className="flex justify-start">
          <div className="max-w-[70%] space-y-2">
            <div className="h-16 w-64 animate-pulse rounded-2xl rounded-tl-sm bg-muted" />
            <div className="h-3 w-12 animate-pulse rounded bg-muted" />
          </div>
        </div>

        {/* User message skeleton */}
        <div className="flex justify-end">
          <div className="max-w-[70%] space-y-2">
            <div className="h-10 w-48 animate-pulse rounded-2xl rounded-tr-sm bg-muted" />
            <div className="ml-auto h-3 w-12 animate-pulse rounded bg-muted" />
          </div>
        </div>

        {/* Assistant message skeleton */}
        <div className="flex justify-start">
          <div className="max-w-[70%] space-y-2">
            <div className="h-24 w-72 animate-pulse rounded-2xl rounded-tl-sm bg-muted" />
            <div className="h-3 w-12 animate-pulse rounded bg-muted" />
          </div>
        </div>

        {/* User message skeleton */}
        <div className="flex justify-end">
          <div className="max-w-[70%] space-y-2">
            <div className="h-10 w-36 animate-pulse rounded-2xl rounded-tr-sm bg-muted" />
            <div className="ml-auto h-3 w-12 animate-pulse rounded bg-muted" />
          </div>
        </div>
      </div>

      {/* Input area skeleton */}
      <div className="border-t border-border px-4 py-3">
        <div className="flex items-end gap-2">
          <div className="h-[44px] flex-1 animate-pulse rounded-lg bg-muted" />
          <div className="h-[44px] w-[44px] animate-pulse rounded-lg bg-muted" />
        </div>
      </div>
    </section>
  );
}
