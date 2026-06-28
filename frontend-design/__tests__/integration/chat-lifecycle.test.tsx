/**
 * Integration Test: Chat Lifecycle
 *
 * Tests the complete chat flow:
 * - Create chat session → send message → receive AI response → credit update
 *
 * Uses actual service functions which call the global api-client (with interceptors).
 * MSW intercepts all API calls at the network level.
 *
 * Validates: Requirements 10.1, 11.1
 */
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { store } from '@/store';
import { setUser, clearAuth } from '@/store/slices/authSlice';
import { createChat, sendMessage, getMessages } from '@/services/chat.service';

// ─── MSW Server ────────────────────────────────────────────────────────────────

const API_BASE = 'http://localhost:8000/api';

let messageCount = 0;
let remainingCredits = 20;

const server = setupServer(
  // Token refresh — the global api-client interceptor may call this
  http.post(`${API_BASE}/v1/auth/refresh`, () => {
    return HttpResponse.json(
      { access_token: 'refreshed-chat-token', token_type: 'bearer' },
      { status: 200 }
    );
  }),

  // Create chat session
  http.post(`${API_BASE}/v1/chats`, async ({ request }) => {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return HttpResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Missing token', details: {} } },
        { status: 401 }
      );
    }

    const body = (await request.json()) as { character_id: string; user_id?: string; guest_id?: string };

    return HttpResponse.json(
      {
        id: 'session-new-456',
        user_id: body.user_id || '',
        guest_id: body.guest_id || '',
        character_id: body.character_id,
        last_message_preview: '',
        last_message_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { status: 201 }
    );
  }),

  // Get messages
  http.get(`${API_BASE}/v1/chats/:chatId/messages`, () => {
    return HttpResponse.json({
      items: [],
      total: 0,
      page: 1,
      page_size: 50,
      pages: 0,
    });
  }),

  // Send message
  http.post(`${API_BASE}/v1/chats/:chatId/messages`, async ({ request }) => {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return HttpResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Missing token', details: {} } },
        { status: 401 }
      );
    }

    const body = (await request.json()) as { content: string; user_id: string };

    messageCount++;
    remainingCredits--;

    if (remainingCredits < 0) {
      return HttpResponse.json(
        { error: { code: 'INSUFFICIENT_CREDITS', message: 'Daily credit limit reached', details: {} } },
        { status: 403 }
      );
    }

    return HttpResponse.json(
      {
        message_id: `msg-ai-${messageCount}`,
        content: `AI response to: "${body.content}"`,
        created_at: new Date().toISOString(),
        remaining_credits: remainingCredits,
      },
      { status: 201 }
    );
  })
);

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'bypass' });
});

afterEach(() => {
  server.resetHandlers();
  messageCount = 0;
  remainingCredits = 20;
  // Reset the global store auth state
  store.dispatch(clearAuth());
});

afterAll(() => server.close());

// ─── Test Helpers ──────────────────────────────────────────────────────────────

/**
 * Sets up the global store with an authenticated user.
 * Since chat.service uses the global api-client which reads from the global store,
 * we need to use the real global store.
 */
function authenticateGlobalStore() {
  store.dispatch(setUser({
    user: { id: 'user-123', name: 'Test User', email: 'test@example.com', tier: 'free' },
    accessToken: 'valid-access-token',
  }));
}

// ─── Tests ─────────────────────────────────────────────────────────────────────

describe('Chat Lifecycle Integration', () => {
  describe('Session creation', () => {
    it('should create a new chat session with character_id and user_id', async () => {
      authenticateGlobalStore();

      const session = await createChat('char-001', 'user-123');

      expect(session.id).toBe('session-new-456');
      expect(session.character_id).toBe('char-001');
      expect(session.user_id).toBe('user-123');
      expect(session.created_at).toBeTruthy();
    });

    it('should create a guest chat session with guest_id', async () => {
      authenticateGlobalStore();

      // Override to accept guest sessions
      server.use(
        http.post(`${API_BASE}/v1/chats`, async ({ request }) => {
          const body = (await request.json()) as { character_id: string; guest_id?: string };
          return HttpResponse.json(
            {
              id: 'session-guest-789',
              user_id: '',
              guest_id: body.guest_id || '',
              character_id: body.character_id,
              last_message_preview: '',
              last_message_at: new Date().toISOString(),
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
            { status: 201 }
          );
        })
      );

      const session = await createChat('char-002', undefined, 'guest-abc');

      expect(session.id).toBe('session-guest-789');
      expect(session.guest_id).toBe('guest-abc');
      expect(session.character_id).toBe('char-002');
    });
  });

  describe('Message exchange', () => {
    it('should send a message and receive AI response', async () => {
      authenticateGlobalStore();

      const response = await sendMessage('session-new-456', 'Hello, how are you?', 'user-123');

      expect(response.message_id).toBeTruthy();
      expect(response.content).toContain('AI response to');
      expect(response.content).toContain('Hello, how are you?');
      expect(response.created_at).toBeTruthy();
    });

    it('should include remaining_credits in message response', async () => {
      authenticateGlobalStore();

      const response = await sendMessage('session-new-456', 'Test message', 'user-123');

      expect(response.remaining_credits).toBeDefined();
      expect(response.remaining_credits).toBe(19); // Started at 20, sent 1
    });

    it('should track credit depletion across multiple messages', async () => {
      authenticateGlobalStore();

      const response1 = await sendMessage('session-new-456', 'Message 1', 'user-123');
      const response2 = await sendMessage('session-new-456', 'Message 2', 'user-123');
      const response3 = await sendMessage('session-new-456', 'Message 3', 'user-123');

      expect(response1.remaining_credits).toBe(19);
      expect(response2.remaining_credits).toBe(18);
      expect(response3.remaining_credits).toBe(17);
    });

    it('should return 403 when credits are exhausted', async () => {
      authenticateGlobalStore();
      remainingCredits = 1; // Only 1 credit left

      // First message should succeed
      const response = await sendMessage('session-new-456', 'Last allowed message', 'user-123');
      expect(response.message_id).toBeTruthy();
      expect(response.remaining_credits).toBe(0);

      // Second message should fail with 403
      await expect(
        sendMessage('session-new-456', 'This should fail', 'user-123')
      ).rejects.toMatchObject({
        code: 'INSUFFICIENT_CREDITS',
        status: 403,
      });
    });
  });

  describe('Message history', () => {
    it('should fetch empty message history for new session', async () => {
      authenticateGlobalStore();

      const messages = await getMessages('session-new-456');

      expect(messages.items).toEqual([]);
      expect(messages.total).toBe(0);
    });

    it('should fetch existing messages with pagination', async () => {
      authenticateGlobalStore();

      server.use(
        http.get(`${API_BASE}/v1/chats/:chatId/messages`, ({ request }) => {
          const url = new URL(request.url);
          const page = Number(url.searchParams.get('page') || '1');

          return HttpResponse.json({
            items: [
              {
                id: `msg-${page}-1`,
                session_id: 'session-new-456',
                role: 'user',
                content: `User message page ${page}`,
                created_at: new Date(Date.now() - 120000).toISOString(),
              },
              {
                id: `msg-${page}-2`,
                session_id: 'session-new-456',
                role: 'assistant',
                content: `AI response page ${page}`,
                created_at: new Date(Date.now() - 60000).toISOString(),
              },
            ],
            total: 10,
            page,
            page_size: 2,
            pages: 5,
          });
        })
      );

      const page1 = await getMessages('session-new-456', 1, 2);
      expect(page1.items).toHaveLength(2);
      expect(page1.items[0].role).toBe('user');
      expect(page1.items[1].role).toBe('assistant');
      expect(page1.pages).toBe(5);

      const page2 = await getMessages('session-new-456', 2, 2);
      expect(page2.items).toHaveLength(2);
      expect(page2.page).toBe(2);
    });
  });

  describe('Full lifecycle flow', () => {
    it('should complete: create session → send message → get response → track credits', async () => {
      authenticateGlobalStore();

      // Step 1: Create session
      const session = await createChat('char-001', 'user-123');
      expect(session.id).toBeTruthy();
      expect(session.character_id).toBe('char-001');

      // Step 2: Verify session starts with empty messages
      const history = await getMessages(session.id);
      expect(history.items).toHaveLength(0);

      // Step 3: Send first message
      const msg1 = await sendMessage(session.id, 'Hi there!', 'user-123');
      expect(msg1.content).toContain('Hi there!');
      expect(msg1.remaining_credits).toBe(19);

      // Step 4: Send second message, credits decrease
      const msg2 = await sendMessage(session.id, 'Tell me about yourself', 'user-123');
      expect(msg2.remaining_credits).toBe(18);

      // Step 5: Verify credit tracking is consistent
      expect(msg2.remaining_credits!).toBeLessThan(msg1.remaining_credits!);
    });
  });
});
