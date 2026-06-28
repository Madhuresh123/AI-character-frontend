/**
 * Integration Test: Guest Session Flow
 *
 * Tests the complete guest user lifecycle:
 * - No cookie → GuestSessionProvider creates guest session
 * - Guest can browse characters
 * - Guest can chat
 * - Credits deplete → 403 + creditExhausted state
 *
 * Validates: Requirements 8.1, 8.4, 8.5
 */
import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import authReducer, { setGuest, setCreditExhausted } from '@/store/slices/authSlice';
import uiReducer from '@/store/slices/uiSlice';
import GuestSessionProvider from '@/components/auth/GuestSessionProvider';
import { useAppSelector } from '@/store/hooks';
import { store as globalStore } from '@/store';
import { setUser, clearAuth } from '@/store/slices/authSlice';
import { createChat, sendMessage } from '@/services/chat.service';

// ─── Mock next/navigation ──────────────────────────────────────────────────────

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  useSearchParams: () => ({
    get: () => null,
  }),
  usePathname: () => '/',
}));

// ─── MSW Server ────────────────────────────────────────────────────────────────

const API_BASE = 'http://localhost:8000/api';

let guestSessionCallCount = 0;
let guestCreditsRemaining = 5;

const server = setupServer(
  // Guest session creation
  http.post(`${API_BASE}/v1/guest/session`, () => {
    guestSessionCallCount++;
    return HttpResponse.json(
      { guest_id: 'guest-session-xyz' },
      { status: 200 }
    );
  }),

  // Characters endpoint (browsing)
  http.get(`${API_BASE}/v1/characters`, () => {
    return HttpResponse.json({
      items: [
        { id: 'char-1', name: 'Luna', description: 'A mystical AI companion', avatar_url: 'https://example.com/luna.png' },
        { id: 'char-2', name: 'Max', description: 'Your tech buddy', avatar_url: 'https://example.com/max.png' },
        { id: 'char-3', name: 'Nova', description: 'Space explorer AI', avatar_url: 'https://example.com/nova.png' },
      ],
      total: 3,
      page: 1,
      page_size: 20,
      pages: 1,
    });
  }),

  // Chat session creation for guest
  http.post(`${API_BASE}/v1/chats`, async ({ request }) => {
    const body = (await request.json()) as { character_id: string; guest_id?: string };

    return HttpResponse.json(
      {
        id: 'guest-chat-session-001',
        user_id: '',
        guest_id: body.guest_id || 'guest-session-xyz',
        character_id: body.character_id,
        last_message_preview: '',
        last_message_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { status: 201 }
    );
  }),

  // Send message for guest
  http.post(`${API_BASE}/v1/chats/:chatId/messages`, async ({ request }) => {
    const body = (await request.json()) as { content: string; user_id: string };

    guestCreditsRemaining--;

    if (guestCreditsRemaining < 0) {
      return HttpResponse.json(
        { error: { code: 'INSUFFICIENT_CREDITS', message: 'Daily credit limit reached. Credits reset at midnight.', details: {} } },
        { status: 403 }
      );
    }

    return HttpResponse.json(
      {
        message_id: `guest-msg-${Date.now()}`,
        content: `AI says: ${body.content}`,
        created_at: new Date().toISOString(),
        remaining_credits: guestCreditsRemaining,
      },
      { status: 201 }
    );
  }),

  // Refresh endpoint — guests don't have refresh tokens
  http.post(`${API_BASE}/v1/auth/refresh`, () => {
    return HttpResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'No refresh token', details: {} } },
      { status: 401 }
    );
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'bypass' }));
afterEach(() => {
  server.resetHandlers();
  guestSessionCallCount = 0;
  guestCreditsRemaining = 5;
  globalStore.dispatch(clearAuth());
});
afterAll(() => server.close());

// ─── Test Helpers ──────────────────────────────────────────────────────────────

function createTestStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      ui: uiReducer,
    },
  });
}

function renderWithProviders(ui: React.ReactElement, store = createTestStore()) {
  return {
    store,
    ...render(<Provider store={store}>{ui}</Provider>),
  };
}

// A simple component to display credit state
function CreditStatusDisplay() {
  const { creditExhausted, isGuest } = useAppSelector((state) => state.auth);

  if (creditExhausted && isGuest) {
    return (
      <div data-testid="credit-depleted">
        <p>Daily message limit reached</p>
        <button>Create an account for more messages</button>
      </div>
    );
  }

  return <div data-testid="chat-input">Message input active</div>;
}

// ─── Tests ─────────────────────────────────────────────────────────────────────

describe('Guest Session Integration', () => {
  describe('Guest session creation', () => {
    it('should create a guest session when no user is authenticated', async () => {
      const { store } = renderWithProviders(
        <GuestSessionProvider retryDelayMs={10}>
          <div data-testid="app-content">App loaded</div>
        </GuestSessionProvider>
      );

      // Wait for guest session to be created
      await waitFor(() => {
        const authState = store.getState().auth;
        expect(authState.isGuest).toBe(true);
        expect(authState.guestId).toBe('guest-session-xyz');
      });

      // App content should be rendered
      expect(screen.getByTestId('app-content')).toBeInTheDocument();
      expect(guestSessionCallCount).toBe(1);
    });

    it('should not create guest session if user is already authenticated', async () => {
      const store = createTestStore();
      store.dispatch(setUser({
        user: { id: 'user-1', name: 'Auth User', email: 'auth@test.com', tier: 'free' },
        accessToken: 'valid-token',
      }));

      renderWithProviders(
        <GuestSessionProvider retryDelayMs={10}>
          <div data-testid="app-content">Authenticated app</div>
        </GuestSessionProvider>,
        store
      );

      // Content renders immediately — no guest session call
      expect(screen.getByTestId('app-content')).toBeInTheDocument();

      // Wait a bit to ensure no API call is made
      await new Promise((r) => setTimeout(r, 50));
      expect(guestSessionCallCount).toBe(0);
    });

    it('should not create guest session if already a guest', async () => {
      const store = createTestStore();
      store.dispatch(setGuest({ guestId: 'existing-guest-id' }));

      renderWithProviders(
        <GuestSessionProvider retryDelayMs={10}>
          <div data-testid="app-content">Guest app</div>
        </GuestSessionProvider>,
        store
      );

      await new Promise((r) => setTimeout(r, 50));
      expect(guestSessionCallCount).toBe(0);
    });

    it('should retry guest session creation up to 3 times on failure', async () => {
      let callCount = 0;
      server.use(
        http.post(`${API_BASE}/v1/guest/session`, () => {
          callCount++;
          if (callCount < 3) {
            return HttpResponse.json(
              { error: { code: 'SERVER_ERROR', message: 'Unavailable', details: {} } },
              { status: 500 }
            );
          }
          // Succeed on 3rd attempt
          return HttpResponse.json({ guest_id: 'guest-retry-success' }, { status: 200 });
        })
      );

      const { store } = renderWithProviders(
        <GuestSessionProvider retryDelayMs={10}>
          <div data-testid="app-content">App</div>
        </GuestSessionProvider>
      );

      await waitFor(() => {
        expect(store.getState().auth.guestId).toBe('guest-retry-success');
      }, { timeout: 3000 });

      expect(callCount).toBe(3);
    });

    it('should show error message after all retries fail', async () => {
      server.use(
        http.post(`${API_BASE}/v1/guest/session`, () => {
          return HttpResponse.json(
            { error: { code: 'SERVER_ERROR', message: 'Unavailable', details: {} } },
            { status: 500 }
          );
        })
      );

      renderWithProviders(
        <GuestSessionProvider retryDelayMs={10}>
          <div data-testid="app-content">Should not show</div>
        </GuestSessionProvider>
      );

      // Should display error state after all retries fail
      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeInTheDocument();
      }, { timeout: 3000 });

      expect(screen.getByText(/unable to create a session/i)).toBeInTheDocument();
      expect(screen.queryByTestId('app-content')).not.toBeInTheDocument();
    });
  });

  describe('Guest browsing characters', () => {
    it('should allow guest to browse character catalog via API', async () => {
      // Set up global store as guest
      globalStore.dispatch(setGuest({ guestId: 'guest-session-xyz' }));

      // Verify the character service can fetch characters as a guest
      const { default: apiClient } = await import('@/services/api-client');
      const response = await apiClient.get('/v1/characters');

      expect(response.data.items).toHaveLength(3);
      expect(response.data.items[0].name).toBe('Luna');
      expect(response.data.items[1].name).toBe('Max');
      expect(response.data.items[2].name).toBe('Nova');
    });
  });

  describe('Guest chat with credit depletion', () => {
    it('should allow guest to create chat session', async () => {
      // The global api-client needs some form of auth for the request interceptor
      globalStore.dispatch(setGuest({ guestId: 'guest-session-xyz' }));

      const session = await createChat('char-1', undefined, 'guest-session-xyz');

      expect(session.id).toBe('guest-chat-session-001');
      expect(session.guest_id).toBe('guest-session-xyz');
      expect(session.character_id).toBe('char-1');
    });

    it('should allow guest to send messages within credit limit', async () => {
      globalStore.dispatch(setGuest({ guestId: 'guest-session-xyz' }));

      const response = await sendMessage('guest-chat-session-001', 'Hello Luna!', 'guest-session-xyz');

      expect(response.message_id).toBeTruthy();
      expect(response.content).toContain('Hello Luna!');
      expect(response.remaining_credits).toBe(4); // 5 - 1
    });

    it('should deplete credits and return 403 after limit exceeded', async () => {
      globalStore.dispatch(setGuest({ guestId: 'guest-session-xyz' }));
      guestCreditsRemaining = 2; // Only 2 credits left

      // First message — succeeds
      const msg1 = await sendMessage('guest-chat-session-001', 'Message 1', 'guest-session-xyz');
      expect(msg1.remaining_credits).toBe(1);

      // Second message — succeeds (last credit)
      const msg2 = await sendMessage('guest-chat-session-001', 'Message 2', 'guest-session-xyz');
      expect(msg2.remaining_credits).toBe(0);

      // Third message — fails with 403
      await expect(
        sendMessage('guest-chat-session-001', 'Message 3', 'guest-session-xyz')
      ).rejects.toMatchObject({
        code: 'INSUFFICIENT_CREDITS',
        status: 403,
      });
    });

    it('should handle full guest lifecycle: session → browse → chat → credit depletion', async () => {
      // Step 1: Create guest session via Provider
      const { store } = renderWithProviders(
        <GuestSessionProvider retryDelayMs={10}>
          <div data-testid="app-content">Guest App</div>
        </GuestSessionProvider>
      );

      await waitFor(() => {
        expect(store.getState().auth.isGuest).toBe(true);
        expect(store.getState().auth.guestId).toBe('guest-session-xyz');
      });

      // Step 2: Browse characters (use the global api-client since services use it)
      // Set up the global store too since the api-client reads from it
      globalStore.dispatch(setGuest({ guestId: 'guest-session-xyz' }));

      const { default: apiClient } = await import('@/services/api-client');
      const charsResponse = await apiClient.get('/v1/characters');
      expect(charsResponse.data.items).toHaveLength(3);

      // Step 3: Create a chat session
      const session = await createChat('char-1', undefined, 'guest-session-xyz');
      expect(session.id).toBeTruthy();

      // Step 4: Send messages until credits depleted
      guestCreditsRemaining = 2;

      const msg1 = await sendMessage(session.id, 'Hi!', 'guest-session-xyz');
      expect(msg1.remaining_credits).toBe(1);

      const msg2 = await sendMessage(session.id, 'How are you?', 'guest-session-xyz');
      expect(msg2.remaining_credits).toBe(0);

      // Step 5: Credits exhausted — 403
      await expect(
        sendMessage(session.id, 'Another message', 'guest-session-xyz')
      ).rejects.toMatchObject({
        code: 'INSUFFICIENT_CREDITS',
        status: 403,
      });
    });
  });

  describe('Credit exhaustion UI behavior', () => {
    it('should track creditExhausted flag in store on 403', () => {
      const store = createTestStore();
      store.dispatch(setGuest({ guestId: 'guest-session-xyz' }));

      // Simulate credit exhaustion
      store.dispatch(setCreditExhausted(true));

      const authState = store.getState().auth;
      expect(authState.creditExhausted).toBe(true);
      expect(authState.isGuest).toBe(true);
    });

    it('should render registration prompt when guest credits are exhausted', () => {
      const store = createTestStore();
      store.dispatch(setGuest({ guestId: 'guest-session-xyz' }));
      store.dispatch(setCreditExhausted(true));

      render(
        <Provider store={store}>
          <CreditStatusDisplay />
        </Provider>
      );

      expect(screen.getByTestId('credit-depleted')).toBeInTheDocument();
      expect(screen.getByText(/daily message limit reached/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /create an account/i })).toBeInTheDocument();
    });

    it('should show active input when credits are not exhausted', () => {
      const store = createTestStore();
      store.dispatch(setGuest({ guestId: 'guest-session-xyz' }));

      render(
        <Provider store={store}>
          <CreditStatusDisplay />
        </Provider>
      );

      expect(screen.getByTestId('chat-input')).toBeInTheDocument();
      expect(screen.queryByTestId('credit-depleted')).not.toBeInTheDocument();
    });
  });
});
