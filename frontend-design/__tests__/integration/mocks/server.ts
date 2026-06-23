import { setupServer } from 'msw/node';
import { handlers } from './handlers';

// Set up MSW server for integration tests
export const server = setupServer(...handlers);

// Start server before all tests
beforeAll(() => server.listen({ onUnhandledRequest: 'warn' }));

// Reset handlers after each test (to avoid test pollution)
afterEach(() => server.resetHandlers());

// Close server after all tests
afterAll(() => server.close());
