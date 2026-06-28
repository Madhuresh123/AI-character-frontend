/**
 * E2E Error Scenarios Test: Invalid Login and Error Recovery
 *
 * Validates: Requirements 15.1–15.8, 14.1–14.6
 *
 * Flow: Attempt login with invalid credentials → Verify error message displayed →
 *       Fix credentials and login successfully
 *
 * Runs at both 375px (mobile) and 1280px (desktop) viewports via Playwright projects.
 *
 * ---
 * RUNNING WITH REAL BACKEND:
 *   Ensure you have a test account set up. The invalid credentials test
 *   expects a 401 from the backend.
 *
 * RUNNING WITH MOCKED BACKEND:
 *   Tests use Playwright's page.route() to intercept API calls and simulate
 *   error responses. No external server needed.
 * ---
 */
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// --- Test Data ---
const INVALID_CREDENTIALS = {
  email: 'wrong@example.com',
  password: 'WrongPassword123',
};

const VALID_CREDENTIALS = {
  email: 'correct@example.com',
  password: 'CorrectPass123!',
};

const MOCK_USER_PROFILE = {
  id: 'user-001',
  name: 'Test User',
  email: VALID_CREDENTIALS.email,
  tier: 'free',
};

/**
 * Run axe-core accessibility audit on the current page.
 */
async function runAccessibilityAudit(page: import('@playwright/test').Page, pageName: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  expect.soft(results.violations, `Accessibility violations on "${pageName}"`).toEqual([]);
}

test.describe('Error Scenarios: Invalid Login and Recovery', () => {
  test('invalid login → error display → fix credentials → success', async ({ page }) => {
    let loginAttemptCount = 0;

    // Mock guest session
    await page.route('**/api/v1/guest/session', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ guest_id: 'guest-err-001' }),
      });
    });

    // Mock auth refresh (initially unauthenticated)
    await page.route('**/api/auth/refresh', (route) => {
      route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'No session', details: {} } }),
      });
    });

    // Mock login endpoint — first attempt fails, second succeeds
    await page.route('**/api/auth/login', (route) => {
      loginAttemptCount++;

      if (loginAttemptCount === 1) {
        // First attempt: invalid credentials → 401
        route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({
            error: {
              code: 'INVALID_CREDENTIALS',
              message: 'Invalid email or password',
              details: {},
            },
          }),
        });
      } else {
        // Second attempt: valid credentials → 200
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            access_token: 'mock-access-token-valid',
            token_type: 'bearer',
          }),
        });
      }
    });

    // Mock /me endpoint (profile fetch after successful login)
    await page.route('**/api/v1/auth/me', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_USER_PROFILE),
      });
    });

    // Mock characters for post-login redirect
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

    // =========================================================================
    // Step 1: Navigate to Login page
    // =========================================================================
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /sign in/i })).toBeVisible();

    // Accessibility audit: Login page (initial state)
    await runAccessibilityAudit(page, 'Login - Initial');

    // =========================================================================
    // Step 2: Attempt login with invalid credentials
    // =========================================================================
    await page.getByLabel(/email/i).fill(INVALID_CREDENTIALS.email);
    await page.getByLabel(/password/i).fill(INVALID_CREDENTIALS.password);
    await page.getByRole('button', { name: /sign in/i }).click();

    // =========================================================================
    // Step 3: Verify error message is displayed
    // =========================================================================
    const errorAlert = page.getByRole('alert');
    await expect(errorAlert).toBeVisible();
    await expect(errorAlert).toContainText(/invalid email or password/i);

    // Verify the submit button is re-enabled (not stuck in loading)
    const submitButton = page.getByRole('button', { name: /sign in/i });
    await expect(submitButton).toBeEnabled();

    // Accessibility audit: Login page (error state)
    // Ensures error messages are properly announced to assistive tech
    await runAccessibilityAudit(page, 'Login - Error State');

    // =========================================================================
    // Step 4: Fix credentials and retry login
    // =========================================================================
    // Clear previous input and enter correct credentials
    await page.getByLabel(/email/i).clear();
    await page.getByLabel(/email/i).fill(VALID_CREDENTIALS.email);
    await page.getByLabel(/password/i).clear();
    await page.getByLabel(/password/i).fill(VALID_CREDENTIALS.password);

    // Update auth refresh to succeed after successful login
    await page.route('**/api/auth/refresh', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ access_token: 'mock-access-token-valid', token_type: 'bearer' }),
      });
    });

    // Submit with correct credentials
    await page.getByRole('button', { name: /sign in/i }).click();

    // =========================================================================
    // Step 5: Verify successful login and redirect
    // =========================================================================
    await page.waitForURL('**/characters');

    // Verify character catalog is visible (confirms successful login)
    await expect(page.getByText('Luna')).toBeVisible();

    // Accessibility audit: Characters page (post-login)
    await runAccessibilityAudit(page, 'Characters - Post Login');
  });

  test('network error on login → error display → retry on recovery', async ({ page }) => {
    let loginAttemptCount = 0;

    // Mock guest session
    await page.route('**/api/v1/guest/session', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ guest_id: 'guest-net-001' }),
      });
    });

    // Mock auth refresh (unauthenticated)
    await page.route('**/api/auth/refresh', (route) => {
      route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'No session', details: {} } }),
      });
    });

    // Mock login — first attempt: network error, second: success
    await page.route('**/api/auth/login', (route) => {
      loginAttemptCount++;

      if (loginAttemptCount === 1) {
        // Simulate network error by aborting the request
        route.abort('connectionrefused');
      } else {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            access_token: 'mock-access-token-net',
            token_type: 'bearer',
          }),
        });
      }
    });

    // Mock /me endpoint
    await page.route('**/api/v1/auth/me', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'user-002',
          name: 'Network User',
          email: 'netuser@example.com',
          tier: 'free',
        }),
      });
    });

    // Mock characters
    await page.route('**/api/characters*', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [{ id: 'char-001', name: 'Luna', description: 'A companion.', avatar_url: '/placeholder.png' }],
          total: 1,
          page: 1,
          page_size: 20,
          pages: 1,
        }),
      });
    });

    // =========================================================================
    // Step 1: Navigate to Login
    // =========================================================================
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /sign in/i })).toBeVisible();

    // =========================================================================
    // Step 2: Attempt login (simulated network error)
    // =========================================================================
    await page.getByLabel(/email/i).fill('netuser@example.com');
    await page.getByLabel(/password/i).fill('ValidPass123!');
    await page.getByRole('button', { name: /sign in/i }).click();

    // =========================================================================
    // Step 3: Verify connection error message
    // =========================================================================
    const errorAlert = page.getByRole('alert');
    await expect(errorAlert).toBeVisible();
    await expect(errorAlert).toContainText(/connection error/i);

    // Verify form data is preserved (email still filled)
    await expect(page.getByLabel(/email/i)).toHaveValue('netuser@example.com');

    // Verify submit button is re-enabled
    await expect(page.getByRole('button', { name: /sign in/i })).toBeEnabled();

    // Accessibility audit: Error state with preserved form
    await runAccessibilityAudit(page, 'Login - Network Error');

    // =========================================================================
    // Step 4: Retry login (network recovered)
    // =========================================================================
    // Update auth refresh to succeed
    await page.route('**/api/auth/refresh', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ access_token: 'mock-access-token-net', token_type: 'bearer' }),
      });
    });

    await page.getByRole('button', { name: /sign in/i }).click();

    // =========================================================================
    // Step 5: Verify successful login
    // =========================================================================
    await page.waitForURL('**/characters');
    await expect(page.getByText('Luna')).toBeVisible();
  });
});
