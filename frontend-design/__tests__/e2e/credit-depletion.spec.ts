/**
 * E2E Credit Depletion Test: Send Messages Until Exhausted
 *
 * Validates: Requirements 15.1–15.8, 14.1–14.6
 *
 * Flow: Login → Start Chat → Send messages until 403 (credits exhausted) →
 *       Verify input is disabled → Verify appropriate depletion message shown
 *
 * Tests both:
 * - Registered user depletion: shows "resets at start of next day" message
 * - Guest user depletion: shows registration prompt CTA
 *
 * Runs at both 375px (mobile) and 1280px (desktop) viewports via Playwright projects.
 *
 * ---
 * RUNNING WITH REAL BACKEND:
 *   The test would need an account with very few remaining credits.
 *   Configure the backend to have a low limit for the test user.
 *
 * RUNNING WITH MOCKED BACKEND:
 *   Tests use Playwright's page.route() to simulate credit depletion
 *   by returning 403 after a certain number of messages.
 * ---
 */
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Run axe-core accessibility audit on the current page.
 */
async function runAccessibilityAudit(page: import('@playwright/test').Page, pageName: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  expect.soft(results.violations, `Accessibility violations on "${pageName}"`).toEqual([]);
}

test.describe('Credit Depletion: Registered User', () => {
  test('send messages until credits exhausted → verify UI lockout', async ({ page }) => {
    let messagesSent = 0;
    const MAX_MESSAGES_BEFORE_DEPLETION = 2; // Deplete after 2 messages for faster test

    // --- Setup API Mocks ---

    // Guest session (not needed for authenticated, but GuestSessionProvider may fire)
    await page.route('**/api/v1/guest/session', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ guest_id: 'guest-credit-001' }),
      });
    });

    // Auth refresh (authenticated user)
    await page.route('**/api/auth/refresh', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ access_token: 'mock-token-credits', token_type: 'bearer' }),
      });
    });

    // Auth /me endpoint
    await page.route('**/api/v1/auth/me', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'user-credit-001',
          name: 'Credit Test User',
          email: 'credits@example.com',
          tier: 'free',
        }),
      });
    });

    // Login endpoint
    await page.route('**/api/auth/login', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ access_token: 'mock-token-credits', token_type: 'bearer' }),
      });
    });

    // Characters list
    await page.route('**/api/characters*', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            { id: 'char-001', name: 'Luna', description: 'A wise companion.', avatar_url: '/placeholder.png' },
          ],
          total: 1,
          page: 1,
          page_size: 20,
          pages: 1,
        }),
      });
    });

    // Create chat session
    await page.route('**/api/chat/sessions', (route, request) => {
      if (request.method() === 'POST') {
        route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'session-credit-001',
            user_id: 'user-credit-001',
            guest_id: '',
            character_id: 'char-001',
            last_message_preview: '',
            last_message_at: new Date().toISOString(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }),
        });
      } else {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ items: [], total: 0, page: 1, page_size: 20, pages: 0 }),
        });
      }
    });

    // Get messages (empty initially)
    await page.route('**/api/chat/sessions/*/messages*', (route, request) => {
      if (request.method() === 'GET') {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ items: [], total: 0, page: 1, page_size: 50, pages: 0 }),
        });
      } else if (request.method() === 'POST') {
        messagesSent++;

        if (messagesSent > MAX_MESSAGES_BEFORE_DEPLETION) {
          // Credits exhausted — 403 Forbidden
          route.fulfill({
            status: 403,
            contentType: 'application/json',
            body: JSON.stringify({
              error: {
                code: 'INSUFFICIENT_CREDITS',
                message: 'Daily credit limit reached. Credits reset at midnight.',
                details: {},
              },
            }),
          });
        } else {
          // Normal AI response
          route.fulfill({
            status: 201,
            contentType: 'application/json',
            body: JSON.stringify({
              message_id: `msg-ai-${messagesSent}`,
              content: `AI response #${messagesSent}`,
              created_at: new Date().toISOString(),
            }),
          });
        }
      } else {
        route.continue();
      }
    });

    // Credits endpoint
    await page.route('**/api/v1/credits*', (route) => {
      const remaining = Math.max(0, 20 - messagesSent);
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ remaining_credits: remaining, daily_limit: 20 }),
      });
    });

    // Logout endpoint
    await page.route('**/api/auth/logout', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Successfully logged out' }),
      });
    });

    // =========================================================================
    // Step 1: Login
    // =========================================================================
    await page.goto('/login');
    await page.getByLabel(/email/i).fill('credits@example.com');
    await page.getByLabel(/password/i).fill('TestPass123!');
    await page.getByRole('button', { name: /sign in/i }).click();

    // Wait for redirect to characters
    await page.waitForURL('**/characters');

    // Accessibility audit: Characters page
    await runAccessibilityAudit(page, 'Characters');

    // =========================================================================
    // Step 2: Start a chat with a character
    // =========================================================================
    await page.getByText('Luna').click();
    await page.waitForURL('**/chat/**');

    const messageInput = page.getByRole('textbox', { name: /message/i });
    await expect(messageInput).toBeVisible();

    // Accessibility audit: Chat page (before sending)
    await runAccessibilityAudit(page, 'Chat - Initial');

    // =========================================================================
    // Step 3: Send messages until credits are exhausted
    // =========================================================================

    // Send first message (should succeed)
    await messageInput.fill('Hello Luna, message 1');
    await page.getByRole('button', { name: /send/i }).click();
    await expect(page.getByText('AI response #1')).toBeVisible();

    // Send second message (should succeed — last before depletion)
    await messageInput.fill('Hello Luna, message 2');
    await page.getByRole('button', { name: /send/i }).click();
    await expect(page.getByText('AI response #2')).toBeVisible();

    // Send third message (should trigger 403 INSUFFICIENT_CREDITS)
    await messageInput.fill('Hello Luna, message 3');
    await page.getByRole('button', { name: /send/i }).click();

    // =========================================================================
    // Step 4: Verify UI lockout after credit depletion
    // =========================================================================

    // Verify the message input is disabled
    await expect(messageInput).toBeDisabled({ timeout: 10_000 });

    // Verify credit depletion message is displayed
    // For registered users, should show "resets" or "limit reached" message
    const depletionNotice = page.getByText(/credit limit|resets|limit reached/i);
    await expect(depletionNotice).toBeVisible();

    // Verify send button is also disabled
    const sendButton = page.getByRole('button', { name: /send/i });
    await expect(sendButton).toBeDisabled();

    // Accessibility audit: Chat page (credit depleted state)
    // Ensures depletion warning is announced to screen readers
    await runAccessibilityAudit(page, 'Chat - Credits Depleted (Registered)');
  });
});

test.describe('Credit Depletion: Guest User', () => {
  test('guest sends messages until exhausted → verify registration prompt', async ({ page }) => {
    let messagesSent = 0;
    const MAX_GUEST_MESSAGES = 2; // Deplete after 2 for faster test

    // --- Setup API Mocks for Guest ---

    // Guest session
    await page.route('**/api/v1/guest/session', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ guest_id: 'guest-depletion-001' }),
      });
    });

    // Auth refresh (guest has no session)
    await page.route('**/api/auth/refresh', (route) => {
      route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'No session', details: {} } }),
      });
    });

    // Auth /me (not authenticated)
    await page.route('**/api/v1/auth/me', (route) => {
      route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated', details: {} } }),
      });
    });

    // Characters list
    await page.route('**/api/characters*', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            { id: 'char-001', name: 'Luna', description: 'A wise companion.', avatar_url: '/placeholder.png' },
          ],
          total: 1,
          page: 1,
          page_size: 20,
          pages: 1,
        }),
      });
    });

    // Create chat session (guest)
    await page.route('**/api/chat/sessions', (route, request) => {
      if (request.method() === 'POST') {
        route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'session-guest-depl-001',
            user_id: '',
            guest_id: 'guest-depletion-001',
            character_id: 'char-001',
            last_message_preview: '',
            last_message_at: new Date().toISOString(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }),
        });
      } else {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ items: [], total: 0, page: 1, page_size: 20, pages: 0 }),
        });
      }
    });

    // Messages — deplete after MAX_GUEST_MESSAGES
    await page.route('**/api/chat/sessions/*/messages*', (route, request) => {
      if (request.method() === 'GET') {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ items: [], total: 0, page: 1, page_size: 50, pages: 0 }),
        });
      } else if (request.method() === 'POST') {
        messagesSent++;

        if (messagesSent > MAX_GUEST_MESSAGES) {
          route.fulfill({
            status: 403,
            contentType: 'application/json',
            body: JSON.stringify({
              error: {
                code: 'INSUFFICIENT_CREDITS',
                message: 'Daily guest credit limit reached. Register for more messages.',
                details: {},
              },
            }),
          });
        } else {
          route.fulfill({
            status: 201,
            contentType: 'application/json',
            body: JSON.stringify({
              message_id: `msg-guest-ai-${messagesSent}`,
              content: `Guest AI response #${messagesSent}`,
              created_at: new Date().toISOString(),
            }),
          });
        }
      } else {
        route.continue();
      }
    });

    // Credits endpoint
    await page.route('**/api/v1/credits*', (route) => {
      const remaining = Math.max(0, 5 - messagesSent);
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ remaining_credits: remaining, daily_limit: 5 }),
      });
    });

    // =========================================================================
    // Step 1: Navigate to characters as guest
    // =========================================================================
    await page.goto('/characters');

    // Wait for guest session to initialize and characters to load
    await expect(page.getByText('Luna')).toBeVisible();

    // Accessibility audit: Characters page (guest)
    await runAccessibilityAudit(page, 'Characters - Guest');

    // =========================================================================
    // Step 2: Start chat as guest
    // =========================================================================
    await page.getByText('Luna').click();
    await page.waitForURL('**/chat/**');

    const messageInput = page.getByRole('textbox', { name: /message/i });
    await expect(messageInput).toBeVisible();

    // =========================================================================
    // Step 3: Send messages until depleted
    // =========================================================================

    // First message (succeeds)
    await messageInput.fill('Hi Luna from guest!');
    await page.getByRole('button', { name: /send/i }).click();
    await expect(page.getByText('Guest AI response #1')).toBeVisible();

    // Second message (succeeds — last before depletion)
    await messageInput.fill('Another guest message');
    await page.getByRole('button', { name: /send/i }).click();
    await expect(page.getByText('Guest AI response #2')).toBeVisible();

    // Third message (triggers 403)
    await messageInput.fill('One more try');
    await page.getByRole('button', { name: /send/i }).click();

    // =========================================================================
    // Step 4: Verify guest-specific depletion UI
    // =========================================================================

    // Verify input is disabled
    await expect(messageInput).toBeDisabled({ timeout: 10_000 });

    // Verify registration prompt is displayed for guest users
    // The UI should show a CTA to register/sign up
    const registrationPrompt = page.getByText(/register|sign up|create.*account/i);
    await expect(registrationPrompt).toBeVisible();

    // Verify send button is disabled
    const sendButton = page.getByRole('button', { name: /send/i });
    await expect(sendButton).toBeDisabled();

    // Accessibility audit: Chat page (guest depleted state)
    // Ensures registration prompt is accessible
    await runAccessibilityAudit(page, 'Chat - Credits Depleted (Guest)');
  });
});
