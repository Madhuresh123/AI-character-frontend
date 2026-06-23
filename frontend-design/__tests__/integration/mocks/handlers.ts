import { http, HttpResponse } from 'msw';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export const handlers = [
  // Auth: Login
  http.post(`${API_BASE_URL}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email: string; password: string };

    if (body.email === 'test@example.com' && body.password === 'password123') {
      return HttpResponse.json(
        { access_token: 'mock-access-token', token_type: 'bearer' },
        { status: 200 }
      );
    }

    return HttpResponse.json(
      { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password', details: {} } },
      { status: 401 }
    );
  }),

  // Auth: Register
  http.post(`${API_BASE_URL}/auth/register`, async ({ request }) => {
    const body = (await request.json()) as { name: string; email: string; password: string };

    if (body.email === 'existing@example.com') {
      return HttpResponse.json(
        { error: { code: 'EMAIL_EXISTS', message: 'Email already registered', details: {} } },
        { status: 409 }
      );
    }

    return HttpResponse.json(
      {
        id: 'user-123',
        name: body.name,
        email: body.email,
        tier: 'free',
        created_at: new Date().toISOString(),
      },
      { status: 201 }
    );
  }),

  // Auth: Refresh
  http.post(`${API_BASE_URL}/auth/refresh`, () => {
    return HttpResponse.json(
      { access_token: 'mock-refreshed-token', token_type: 'bearer' },
      { status: 200 }
    );
  }),

  // Auth: Guest session
  http.post(`${API_BASE_URL}/auth/guest`, () => {
    return HttpResponse.json(
      { guest_id: 'guest-123' },
      { status: 200 }
    );
  }),

  // Auth: Logout
  http.post(`${API_BASE_URL}/auth/logout`, () => {
    return HttpResponse.json(
      { message: 'Successfully logged out' },
      { status: 200 }
    );
  }),

  // Characters: List
  http.get(`${API_BASE_URL}/characters`, ({ request }) => {
    const url = new URL(request.url);
    const page = Number(url.searchParams.get('page') || '1');
    const pageSize = Number(url.searchParams.get('page_size') || '20');

    const mockCharacters = Array.from({ length: pageSize }, (_, i) => ({
      id: `char-${(page - 1) * pageSize + i + 1}`,
      name: `Character ${(page - 1) * pageSize + i + 1}`,
      description: `A fascinating AI character with unique personality traits and conversation style.`,
      avatar_url: `https://example.com/avatars/char-${(page - 1) * pageSize + i + 1}.png`,
    }));

    return HttpResponse.json({
      items: mockCharacters,
      total: 50,
      page,
      page_size: pageSize,
      pages: Math.ceil(50 / pageSize),
    });
  }),

  // Chat: Create session
  http.post(`${API_BASE_URL}/chat/sessions`, async ({ request }) => {
    const body = (await request.json()) as { character_id: string; user_id?: string; guest_id?: string };

    return HttpResponse.json(
      {
        id: 'session-123',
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

  // Chat: Get messages
  http.get(`${API_BASE_URL}/chat/sessions/:sessionId/messages`, ({ request }) => {
    const url = new URL(request.url);
    const page = Number(url.searchParams.get('page') || '1');
    const pageSize = Number(url.searchParams.get('page_size') || '50');

    return HttpResponse.json({
      items: [
        {
          id: 'msg-1',
          session_id: 'session-123',
          role: 'user',
          content: 'Hello!',
          created_at: new Date(Date.now() - 60000).toISOString(),
        },
        {
          id: 'msg-2',
          session_id: 'session-123',
          role: 'assistant',
          content: 'Hi there! How can I help you today?',
          created_at: new Date().toISOString(),
        },
      ],
      total: 2,
      page,
      page_size: pageSize,
      pages: 1,
    });
  }),

  // Chat: Send message
  http.post(`${API_BASE_URL}/chat/sessions/:sessionId/messages`, async () => {
    return HttpResponse.json(
      {
        message_id: `msg-${Date.now()}`,
        content: 'This is a mock AI response to your message.',
        created_at: new Date().toISOString(),
      },
      { status: 201 }
    );
  }),
];
