/**
 * E2E Happy Path Test: Full User Journey
 *
 * Validates: Requirements 15.1–15.8, 14.1–14.6
 *
 * Flow: Register → Login → Browse Characters → Select Character → Start Chat →
 *       Send Messages → Receive AI Responses → Logout
 *
 * Runs at both 375px (mobile) and 1280px (desktop) viewports via Playwright projects.
 *
 * ---
 * RUNNING WITH REAL BACKEND:
 *   Set NEXT_PUBLIC_API_URL to your backend URL and start the dev server.
 *   The tests will hit the actual API endpoints.
 *
 * RUNNING WITH MOCKED BACKEND:
 *   Tests use Playwright's page.route() to intercept API calls and return
 *   mock responses. No external server needed beyond the Next.js dev server.
 * ---
 */
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// --- Mock Data ---
const TEST_USER = {
  name: 'Test User',
  email: `testuser_${Date.now()}@example.com`,
  password: 'SecurePass123!',
};

const MOCK_CHARACTERS = {
  items: [
    {
      id: 'char-001',
      name: 'Luna',
      description: 'A wise and mysterious AI companion who loves discussing philosophy and the stars.',
      avatar_url: '/placeholder-avatar.png',
    },
    {
      id: 'char-002',
      name: 'Rex',
      description: 'An energetic and adventurous character who loves exploring and telling stories about far-off lands.',
      avatar_url: '/placeholder-avatar.png',
    },
  ],
  total: 2,
  page: 1,
  page_size: 20,
  pages: 1,
};

const MOCK_CHAT_SESSION = {
  id: 'session-001',
  user_id: 'user-001',
  guest_id: '',
  character_id: 'char-001',
  last_message_preview: '',
  last_message_at: new Date().toISOString(),
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const MOCK_AI_RESPONSE = {
  message_id: 'msg-ai-001',
  content: 'Hello! I am Luna. How can I help you today?',
  created_at: new Date().toISOString(),
};

/**
 * Set up API mocks using Playwright's route interception.
 * This allows tests to run without a real backend.
 */
async function setupAPIMocks(page: import('@playwright/test').Page) {
  // Guest session endpoint
  await page.route('**/api/v1/guest/session', (route) => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ guest_id: 'guest-test-001' }),
    });
  });

  // Auth refresh (initially fails for unauthenticated users)
  await page.route('**/api/auth/refresh', (route) => {
    route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'No session', details: {} } }),
    });
  });

  // Registration endpoint
  await page.route('**/api/auth/register', (route) => {
    route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'user-001',
        name: TEST_USER.name,
        email: TEST_USER.email,
        tier: 'free',
        created_at: new Date().toISOString(),
      }),
    });
  });

  // Login endpoint
  await page.route('**/api/auth/login', (route) => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        access_token: 'mock-access-token-123',
        token_type: 'bearer',
      }),
    });
  });

  // Auth /me endpoint (returns user profile after login)
  await page.route('**/api/v1/auth/me', (route) => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'user-001',
        name: TEST_USER.name,
        email: TEST_USER.email,
        tier: 'free',
      }),
    });
  });

  // Characters list
  await page.route('**/api/characters*', (route) => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_CHARACTERS),
    });
  });

  // Create chat session
  await page.route('**/api/chat/sessions', (route, request) => {
    if (request.method() === 'POST') {
      route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_CHAT_SESSION),
      });
    } else {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], total: 0, page: 1, page_size: 20, pages: 0 }),
      });
    }
  });

  // Get messages for a session
  await page.route('**/api/chat/sessions/*/messages*', (route, request) => {
    if (request.method() === 'GET') {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], total: 0, page: 1, page_size: 50, pages: 0 }),
      });
    } else if (request.method() === 'POST') {
      // Send message → AI response
      route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_AI_RESPONSE),
      });
    } else {
      route.continue();
    }
  });

  // Logout endpoint
  await page.route('**/api/auth/logout', (route) => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Successfully logged out' }),
    });
  });

  // Credits fallback endpoint
  await page.route('**/api/v1/credits*', (route) => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ remaining_credits: 18, daily_limit: 20 }),
    });
  });
}

/**
 * Run axe-core accessibility audit on the current page.
 * Reports violations but does not fail the test (soft assertion).
 */
async function runAccessibilityAudit(page: import('@playwright/test').Page, pageName: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  // Use soft assertion so test continues but reports violations
  expect.soft(results.violations, `Accessibility violations on "${pageName}"`).toEqual([]);
}

test.describe('Happy Path: Full User Journey', () => {
  test.beforeEach(async ({ page }) => {
    await setupAPIMocks(page);
  });

  test('register → login → browse → chat → send messages → logout', async ({ page }) => {
    // =========================================================================
    // Step 1: Navigate to Register page
    // =========================================================================
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: /create account/i })).toBeVisible();

    // Accessibility audit: Register page
    await runAccessibilityAudit(page, 'Register');

    // Fill out registration form
    await page.getByLabel(/name/i).fill(TEST_USER.name);
    await page.getByLabel(/email/i).fill(TEST_USER.email);
    await page.getByLabel(/password/i).fill(TEST_USER.password);

    // Submit registration
    await page.getByRole('button', { name: /create account/i }).click();

    // Wait for redirect to login page
    await page.waitForURL('**/login');

    // =========================================================================
    // Step 2: Login with new credentials
    // =========================================================================
    await expect(page.getByRole('heading', { name: /sign in/i })).toBeVisible();

    // Accessibility audit: Login page
    await runAccessibilityAudit(page, 'Login');

    // Fill login form
    await page.getByLabel(/email/i).fill(TEST_USER.email);
    await page.getByLabel(/password/i).fill(TEST_USER.password);

    // Update auth refresh to succeed after login
    await page.route('**/api/auth/refresh', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ access_token: 'mock-access-token-123', token_type: 'bearer' }),
      });
    });

    // Submit login
    await page.getByRole('button', { name: /sign in/i }).click();

    // Wait for redirect to characters page
    await page.waitForURL('**/characters');

    // =========================================================================
    // Step 3: Browse Character Catalog
    // =========================================================================
    // Verify character cards are displayed
    await expect(page.getByText('Luna')).toBeVisible();
    await expect(page.getByText('Rex')).toBeVisible();

    // Accessibility audit: Characters page
    await runAccessibilityAudit(page, 'Characters');

    // =========================================================================
    // Step 4: Select a character and start chat
    // =========================================================================
    // Click on Luna character card
    await page.getByText('Luna').click();

    // Wait for navigation to chat page
    await page.waitForURL('**/chat/**');

    // =========================================================================
    // Step 5: Send a message and receive AI response
    // =========================================================================
    // Wait for chat view to load
    const messageInput = page.getByRole('textbox', { name: /message/i });
    await expect(messageInput).toBeVisible();

    // Accessibility audit: Chat page
    await runAccessibilityAudit(page, 'Chat');

    // Type and send a message
    await messageInput.fill('Hello Luna! Tell me about the stars.');
    await page.getByRole('button', { name: /send/i }).click();

    // Verify user message appears in the chat
    await expect(page.getByText('Hello Luna! Tell me about the stars.')).toBeVisible();

    // Verify AI response appears
    await expect(page.getByText('Hello! I am Luna. How can I help you today?')).toBeVisible();

    // =========================================================================
    // Step 6: Logout
    // =========================================================================
    // Open user menu
    await page.getByRole('button', { name: /user menu/i }).click();

    // Click logout
    await page.getByRole('menuitem', { name: /log out/i }).click();

    // Verify redirect to login page
    await page.waitForURL('**/login');
    await expect(page.getByRole('heading', { name: /sign in/i })).toBeVisible();
  });
});
