# Requirements Document

## Introduction

This document specifies the requirements for integrating the Aether AI Character Chat Platform static frontend prototype with a FastAPI backend. The integration transforms the current hardcoded React+Vite prototype into a production-ready application with real API communication, JWT-based authentication, state management, and a credit-based messaging system. The scope covers migrating the build system to Next.js, implementing Redux Toolkit for state management, establishing Axios-based API communication with interceptors, and implementing the full authentication and credit lifecycle.

## Glossary

- **Frontend_App**: The Next.js-based client-side application that renders the Aether AI user interface and communicates with the Backend_API
- **Backend_API**: The FastAPI server providing RESTful endpoints for authentication, characters, and chat at the base path `/api`
- **Auth_Module**: The frontend subsystem responsible for managing JWT authentication flows, token storage, token refresh, and session state
- **API_Client**: The Axios-based HTTP client module configured with interceptors for authentication, error handling, and retry logic
- **State_Store**: The Redux Toolkit store managing global application state across auth, characters, chats, and UI slices
- **Credit_System**: The subsystem enforcing per-user daily message limits (5 for guests, 20 for free-tier users) based on server-side enforcement via HTTP 403 responses
- **Guest_Session**: A cookie-based anonymous session allowing unauthenticated users limited platform access, identified by a guest_id cookie
- **Chat_Engine**: The frontend subsystem managing chat session creation, message exchange, and history retrieval
- **Character_Catalog**: The frontend subsystem responsible for fetching and displaying AI character data from the Backend_API
- **Router**: The Next.js routing system managing navigation between pages and protecting authenticated routes
- **Access_Token**: A short-lived JWT returned in the login/refresh response body, stored client-side (in memory or State_Store), sent via Authorization header
- **Refresh_Token**: A long-lived token managed as an HttpOnly Secure SameSite=Lax cookie, used for token rotation via POST /api/auth/refresh

## Requirements

### Requirement 1: Project Migration to Next.js with TypeScript

**User Story:** As a developer, I want the project migrated from React+Vite to Next.js with TypeScript, so that the application supports server-side rendering, optimized builds, and Docker-based deployment.

#### Acceptance Criteria

1. THE Frontend_App SHALL use the latest stable LTS version of Next.js as the application framework with TypeScript enabled in strict mode
2. THE Frontend_App SHALL preserve existing Tailwind CSS v4, Radix UI, shadcn/ui, Lucide icons, and Framer Motion dependencies from the prototype at compatible versions
3. THE Frontend_App SHALL organize source code using the Next.js App Router with the following top-level directories within src/: app (routes and layouts), components, services, store, hooks, types, utils, and styles
4. THE Frontend_App SHALL produce a multi-stage Docker container image that exposes a single HTTP port, outputs a final image no larger than 500 MB uncompressed, and starts the Next.js production server on container launch
5. WHEN a production build is executed via the "next build" command, THE Frontend_App SHALL complete with zero TypeScript compilation errors and zero build errors
6. IF the Docker container is started, THEN THE Frontend_App SHALL respond to an HTTP health-check request at the root path within 30 seconds of container start

### Requirement 2: State Management with Redux Toolkit

**User Story:** As a developer, I want centralized state management via Redux Toolkit, so that application data flows predictably and components access shared state consistently.

#### Acceptance Criteria

1. THE State_Store SHALL contain separate slices for authentication state, character data, chat sessions, and UI flags, where each slice maintains a status field with one of the values: "idle", "loading", "succeeded", or "failed", and an error field that is null when no error exists
2. THE State_Store SHALL initialize each slice with status set to "idle", error set to null, and empty collections (empty array for lists, null for single entities) before any API interaction occurs
3. WHEN a Redux action is dispatched, THE State_Store SHALL update the relevant slice immutably and notify subscribed components within the same render cycle
4. THE State_Store SHALL expose typed hooks (useAppSelector, useAppDispatch) for type-safe access from React components
5. WHEN the Frontend_App loads, THE State_Store SHALL rehydrate authentication state by attempting a token refresh via POST /api/auth/refresh (which reads the refresh_token cookie) during initial application bootstrap within 3 seconds of app initialization
6. IF the rehydration token refresh call fails or returns HTTP 401, THEN THE State_Store SHALL set the authentication slice status to "idle" with user set to null and access_token set to null, allowing the app to continue in an unauthenticated state
7. WHEN the user logs out, THE State_Store SHALL reset the authentication and chat sessions slices to their initial default values while preserving the character data and UI flags slices

### Requirement 3: API Client Configuration

**User Story:** As a developer, I want a centralized Axios-based API client with interceptors, so that all HTTP communication handles authentication headers, error responses, and retries consistently.

#### Acceptance Criteria

1. THE API_Client SHALL use Axios configured with a base URL pointing to the Backend_API (configurable via environment variable), with the base path `/api`
2. THE API_Client SHALL include credentials (cookies) with every request by setting withCredentials to true
3. THE API_Client SHALL attach the Access_Token from the State_Store to every request as an `Authorization: Bearer {access_token}` header
4. WHEN the API_Client receives an HTTP 401 response, THE API_Client SHALL trigger the token refresh flow by calling POST /api/auth/refresh (which reads the refresh_token cookie) and retry the original request exactly once after a successful refresh
5. IF the token refresh request itself fails or returns a non-success status, THEN THE API_Client SHALL reject the original request and redirect the user to the login page without further retry attempts
6. WHILE a token refresh request is in progress, THE API_Client SHALL queue any additional requests that receive HTTP 401 responses and retry them once the refresh completes successfully
7. THE API_Client SHALL implement retry logic using axios-retry with a maximum of 3 retries and exponential backoff starting with a base delay of 1000 milliseconds for HTTP 502, 503, and network error responses
8. IF a request fails after all retry attempts, THEN THE API_Client SHALL reject the promise with a structured error object containing the HTTP status code, the error code from `response.error.code`, the error message from `response.error.message`, and the original request URL
9. THE API_Client SHALL enforce a request timeout of 30000 milliseconds per individual request attempt
10. THE API_Client SHALL parse all Backend_API error responses expecting the format `{ "error": { "code": "string", "message": "string", "details": {} } }` and extract the error code and message for display and logging

### Requirement 4: User Authentication - Registration

**User Story:** As a new user, I want to register with my name, email, and password, so that I can create an account and access the platform with higher message limits.

#### Acceptance Criteria

1. THE Auth_Module SHALL provide a registration form collecting name (between 1 and 100 characters), email (valid email format, maximum 254 characters), and password (minimum 8 characters, maximum 128 characters) fields with client-side validation that verifies all three fields are non-empty, the email matches a standard email format, and the password meets the minimum length requirement before enabling form submission
2. WHEN the user submits a valid registration form, THE Auth_Module SHALL disable the submit button, display a loading indicator, and send a POST request to /api/auth/register with a JSON body containing name, email, and password fields
3. WHEN the Backend_API returns HTTP 201 with a user object containing id, name, email, tier, and created_at fields, THE Auth_Module SHALL redirect the user to the login page and display a success notification that remains visible for at least 5 seconds or until dismissed by the user
4. IF the Backend_API returns HTTP 400 with `{ "error": { "code": "string", "message": "string", "details": {} } }`, THEN THE Auth_Module SHALL extract the error message from `error.message` and display it adjacent to the relevant form field, then re-enable the submit button
5. IF the Backend_API returns HTTP 409 (Conflict) indicating a duplicate email, THEN THE Auth_Module SHALL display a message stating the email is already registered adjacent to the email field and re-enable the submit button
6. IF the Backend_API is unreachable or the request fails due to a network error or times out after 30 seconds, THEN THE Auth_Module SHALL display an error message indicating a connection problem, re-enable the submit button, and preserve the user's entered form data

### Requirement 5: User Authentication - Login

**User Story:** As a registered user, I want to log in with my email and password, so that I can access my account, chat history, and higher credit limits.

#### Acceptance Criteria

1. THE Auth_Module SHALL provide a login form collecting an email field (validated as a well-formed email address, maximum 254 characters) and a password field (minimum 1 character, maximum 128 characters), disabling the submit button until both fields pass client-side validation
2. WHEN the user submits valid login credentials, THE Auth_Module SHALL disable the submit button, display a loading indicator, and send a POST request to /api/auth/login with a JSON body containing email and password fields
3. WHEN the Backend_API returns HTTP 200 with `{ "access_token": "string", "token_type": "bearer" }` in the response body and sets a refresh_token as an HttpOnly Secure SameSite=Lax cookie, THE Auth_Module SHALL store the access_token in the State_Store auth slice in memory (not in localStorage or sessionStorage) and update the auth slice status to "succeeded"
4. WHEN login succeeds, THE Auth_Module SHALL store the user information obtained from the login flow context (since no dedicated user profile endpoint exists) and redirect the user to the Characters page (or the preserved redirect URL if present)
5. IF the Backend_API returns HTTP 401 with `{ "error": { "code": "string", "message": "string", "details": {} } }`, THEN THE Auth_Module SHALL display an "Invalid email or password" error message without revealing which field is incorrect, re-enable the submit button, and hide the loading indicator
6. IF the login POST request fails due to a network error or the Backend_API returns an HTTP 5xx status, THEN THE Auth_Module SHALL display an error message indicating a connection or server problem, re-enable the submit button, and hide the loading indicator

### Requirement 6: User Authentication - Session Persistence and Token Refresh

**User Story:** As a logged-in user, I want my session to persist across page refreshes and automatically renew, so that I do not have to log in repeatedly.

#### Acceptance Criteria

1. WHEN the Frontend_App loads, THE Auth_Module SHALL display a loading state and attempt to refresh the session by calling POST /api/auth/refresh (which reads the refresh_token from the HttpOnly cookie) within 5 seconds to determine authentication state
2. WHEN the refresh call returns HTTP 200 with `{ "access_token": "string", "token_type": "bearer" }` and sets a new refresh_token cookie (token rotation), THE Auth_Module SHALL store the new access_token in the State_Store and set the auth status to "succeeded"
3. IF the POST /api/auth/refresh request fails with HTTP 401 or a network error, THEN THE Auth_Module SHALL treat the user as unauthenticated, set auth status to "idle" with user as null, and allow the app to continue without redirecting (unless accessing a protected route)
4. WHEN the API_Client receives an HTTP 401 response on any authenticated request, THE Auth_Module SHALL attempt a token refresh by calling POST /api/auth/refresh
5. WHEN the token refresh succeeds, THE API_Client SHALL update the access_token in the State_Store and retry the original failed request exactly once with the new token; IF the retried request also fails, THE API_Client SHALL NOT attempt another refresh and SHALL reject the request
6. IF the token refresh fails (HTTP 401), THEN THE Auth_Module SHALL clear the auth state in State_Store, reject all queued requests, and redirect the user to the login page
7. WHILE a token refresh is in progress, THE API_Client SHALL queue up to 10 subsequent authenticated requests and resolve them after the refresh completes rather than triggering multiple concurrent refresh calls

### Requirement 7: User Authentication - Logout

**User Story:** As a logged-in user, I want to log out securely, so that my session is terminated and tokens are invalidated.

#### Acceptance Criteria

1. WHEN the user clicks the logout action, THE Auth_Module SHALL send a POST request to /api/auth/logout (which reads the refresh_token cookie for server-side invalidation) with a timeout of 5 seconds
2. WHEN the Backend_API returns HTTP 200 with `{ "message": "Successfully logged out" }`, THE Auth_Module SHALL clear the access_token, user object, and session flags from the State_Store
3. WHEN the logout request fails due to network error or timeout, THE Auth_Module SHALL still clear all authentication state from the State_Store and proceed with local logout
4. WHEN logout state clearing completes, THE Router SHALL redirect the user to the login page
5. WHEN logout is initiated, THE Auth_Module SHALL clear cached user data and chat history from localStorage and sessionStorage
6. WHILE the logout request is in progress, THE Auth_Module SHALL disable the logout action to prevent duplicate requests

### Requirement 8: Guest Session Management

**User Story:** As an unauthenticated visitor, I want to browse characters and chat with limited credits without registering, so that I can try the platform before committing to an account.

#### Acceptance Criteria

1. WHEN an unauthenticated user accesses the Frontend_App and no valid guest_id cookie is present, THE Auth_Module SHALL send a POST request to /api/auth/guest to obtain a guest_id (returned in the response body as `{ "guest_id": "string" }` and also set as an HttpOnly Secure SameSite=Lax cookie) within 3 seconds
2. IF the POST request to /api/auth/guest fails or times out, THEN THE Frontend_App SHALL display an error message indicating the session could not be created and SHALL retry the request up to 3 times with a 1-second delay between attempts
3. WHILE a guest_id cookie is present and has not expired, THE Frontend_App SHALL allow the user to browse the Character_Catalog and initiate chat sessions
4. WHILE a guest session is active, THE Credit_System SHALL rely on the Backend_API to enforce a limit of 5 messages per day; WHEN the Backend_API returns HTTP 403, THE Frontend_App SHALL interpret this as credit exhaustion
5. WHEN a guest user's credits are exhausted (Backend_API returns HTTP 403), THE Frontend_App SHALL display a registration prompt that includes a call-to-action to create an account and SHALL disable the message input field
6. WHEN a guest user completes registration via POST /api/auth/upgrade (which reads the guest_id cookie and accepts name, email, password in the request body), THE Auth_Module SHALL receive the response containing `{ "access_token": "string", "token_type": "bearer", "user": { "id": "uuid", "name": "string", "email": "string", "tier": "string", "created_at": "datetime" } }`, store the access_token and user info in the State_Store, and transition the session to a registered user session with chat history preserved
7. IF a guest user attempts to send a message after credits are depleted (Backend_API returns HTTP 403), THEN THE Frontend_App SHALL prevent further message submissions and SHALL display a notification indicating that the daily message limit has been reached

### Requirement 9: Character Catalog Display

**User Story:** As a user, I want to browse a catalog of AI characters with their details, so that I can choose which character to chat with.

#### Acceptance Criteria

1. WHEN the Characters page loads, THE Character_Catalog SHALL fetch the character list from GET /api/characters with query parameters `page` (default 1, minimum 1) and `page_size` (default 20, minimum 1, maximum 100), and store the results from `response.items` in the State_Store characters slice along with pagination metadata (page, page_size, total, pages)
2. THE Character_Catalog SHALL render each character as a card displaying the character name, avatar_url (as an image), and description (truncated to 120 characters with ellipsis if longer)
3. WHEN the user clicks a character card, THE Router SHALL navigate to the chat page for that character using the character_id as a route parameter
4. IF the character list request fails, THEN THE Character_Catalog SHALL display the error message from `response.error.message` and a retry button that re-invokes the GET /api/characters request when clicked
5. WHILE the character data is being fetched, THE Character_Catalog SHALL display a loading skeleton in place of the character cards
6. IF the GET /api/characters request returns an empty items array, THEN THE Character_Catalog SHALL display an empty state message indicating no characters are available
7. IF a character avatar image fails to load, THEN THE Character_Catalog SHALL display a fallback placeholder image in its place
8. WHEN the total exceeds the current page size (pages > 1), THE Character_Catalog SHALL provide pagination controls allowing the user to navigate between pages

### Requirement 10: Chat Session Lifecycle

**User Story:** As a user, I want to start new chats and resume previous conversations with AI characters, so that I can have ongoing interactions.

#### Acceptance Criteria

1. WHEN a user navigates to a character chat without an existing session, THE Chat_Engine SHALL send a POST request to /api/chat/sessions with JSON body `{ "character_id": "<uuid>", "user_id": "<string>" }` for authenticated users or `{ "character_id": "<uuid>", "guest_id": "<string>" }` for guest users, and display a loading indicator until the response is received or a timeout of 10 seconds elapses
2. WHEN the Backend_API returns HTTP 201 with a session object containing id, user_id, guest_id, character_id, last_message_preview, last_message_at, created_at, and updated_at fields, THE Chat_Engine SHALL store the session id and navigate to the active chat view
3. IF the POST request to /api/chat/sessions returns HTTP 401 (Unauthorized) or HTTP 404 (character not found) or times out, THEN THE Chat_Engine SHALL display an error message indicating session creation failed and provide a retry option without navigating away from the current page
4. WHEN a chat session is created or resumed, THE Chat_Engine SHALL fetch messages from GET /api/chat/sessions/{session_id}/messages with query parameters `user_id` (required), `page` (default 1), and `page_size` (default 50, maximum 100), display a loading indicator during the fetch, and render the returned items (each with id, session_id, role, content, created_at) in chronological order (oldest first)
5. IF the message history fetch from GET /api/chat/sessions/{session_id}/messages fails, THEN THE Chat_Engine SHALL display an error message indicating that message history could not be loaded and provide a retry option
6. WHEN the user scrolls to the top of the chat message list and older messages exist (determined by pagination metadata where page < pages), THE Chat_Engine SHALL fetch the next page of older messages from GET /api/chat/sessions/{session_id}/messages with the appropriate page parameter, prepend them to the message list, and preserve the user's current scroll position
7. THE Chat_Engine SHALL store the current session_id, character_id, and messages array in the State_Store chats slice

### Requirement 11: Message Exchange

**User Story:** As a user, I want to send messages and receive AI responses in real time, so that I can have a conversation with the selected character.

#### Acceptance Criteria

1. WHEN the user submits a message containing between 1 and 2000 characters (excluding leading/trailing whitespace) via the chat input, THE Chat_Engine SHALL send a POST request to /api/chat/sessions/{session_id}/messages with JSON body `{ "content": "<message_text>", "user_id": "<string>" }` authenticated via Bearer token or guest_id cookie
2. IF the user attempts to submit an empty message or a message exceeding 2000 characters, THEN THE Chat_Engine SHALL keep the input unchanged and display a validation message indicating the character limit constraint
3. WHILE a message request is in flight, THE Chat_Engine SHALL display the user's message in the chat within 100ms of submission, show a typing indicator for the AI response, and disable the message input to prevent duplicate submissions
4. WHEN the Backend_API returns HTTP 201 with `{ "message_id": "string", "content": "string", "created_at": "datetime" }` (containing only the AI response), THE Chat_Engine SHALL remove the typing indicator, append the AI response to the chat display, scroll the chat to the latest message, and re-enable the message input
5. IF a message response is not received within 30 seconds, THEN THE Chat_Engine SHALL remove the typing indicator, display a timeout error indicator on the pending message, and re-enable the message input
6. IF the message request fails due to a network error, THEN THE Chat_Engine SHALL display an error indicator on the failed message with a retry option allowing up to 3 retry attempts
7. IF the Backend_API returns HTTP 403 (indicating credit quota exceeded), THEN THE Chat_Engine SHALL disable the message input and display a "Daily credit limit reached" notification with a prompt to register (for guests) or wait until reset (for registered users)
8. IF the Backend_API returns HTTP 429 (Rate Limited), THEN THE Chat_Engine SHALL display a "Too many requests" message and temporarily disable the send button for 10 seconds
9. IF the Backend_API returns HTTP 503 (Service Unavailable), THEN THE Chat_Engine SHALL display a message indicating the AI service is temporarily unavailable and suggest retrying shortly

### Requirement 12: Credit System Display and Enforcement

**User Story:** As a user, I want to be notified when my message credits are exhausted, so that I understand the daily limit and can take appropriate action.

#### Acceptance Criteria

1. THE Credit_System SHALL rely on the Backend_API for credit enforcement; the Backend_API returns HTTP 403 when a user's daily credit quota is exceeded, and no dedicated credit-checking endpoint exists
2. THE Credit_System SHALL distinguish between guest users (daily_limit: 5) and free-tier users (daily_limit: 20) based on the user's tier field obtained during login or guest upgrade
3. WHEN the Backend_API returns HTTP 403 on a message send request, THE Credit_System SHALL disable the message input, prevent further message submissions, and display a notification indicating that credits are exhausted and will reset at the start of the next calendar day
4. WHEN remaining credits are exhausted for a guest user, THE Credit_System SHALL display a registration prompt encouraging the user to create an account for higher limits
5. WHEN remaining credits are exhausted for a registered user, THE Credit_System SHALL display a message indicating that credits will reset at the start of the next calendar day
6. THE Credit_System SHALL display the user's tier (guest or free) and daily limit in the UI so users understand their quota allocation

### Requirement 13: Protected Route Guards

**User Story:** As a developer, I want route protection that redirects unauthenticated users appropriately, so that protected pages are not accessible without a valid session.

#### Acceptance Criteria

1. THE Router SHALL designate the Chat History page and Profile page as protected routes that require a valid authentication session (determined by a valid access_token in the State_Store and a successful token refresh)
2. WHILE the Router is verifying authentication status for a protected route, THE Router SHALL display a loading indicator and SHALL NOT render the protected page content until verification completes
3. WHEN an unauthenticated user attempts to access a protected route, THE Router SHALL redirect the user to the login page and preserve the intended destination URL as a query parameter in the login page URL
4. WHEN a user successfully logs in after being redirected, THE Router SHALL navigate the user to the URL preserved in the query parameter; IF no preserved destination URL exists, THEN THE Router SHALL navigate the user to the Characters page
5. IF the user's session expires while navigating to a protected route (access token expired and refresh token renewal fails), THEN THE Router SHALL redirect the user to the login page and preserve the originally requested destination URL
6. THE Router SHALL allow guest users to access the Characters page and individual Chat pages (with credit restrictions enforced by the Credit_System)

### Requirement 14: Responsive Layout

**User Story:** As a user, I want the application to adapt to my device screen size, so that I can use the platform on mobile, tablet, or desktop.

#### Acceptance Criteria

1. THE Frontend_App SHALL apply responsive layout changes at viewport width breakpoints of 576px (small), 768px (medium), 992px (large), and 1200px (extra-large), such that no horizontal scrollbar appears and all content remains accessible without horizontal scrolling at any viewport width from 320px to 1920px
2. WHILE the viewport width is below 768px, THE Frontend_App SHALL collapse the sidebar navigation into a hamburger menu icon that, when activated, opens a drawer overlay displaying the navigation links, and the drawer SHALL be dismissible by tapping the hamburger icon again, tapping outside the drawer, or swiping the drawer closed
3. WHILE the viewport width is below 768px, THE Frontend_App SHALL display the character catalog in a single-column layout with each character card occupying the full available width
4. WHILE the viewport width is below 768px, THE Frontend_App SHALL render all interactive elements (buttons, links, input fields, and menu items) with a minimum touch target size of 44x44 CSS pixels
5. WHILE the viewport width is at or above 768px, THE Frontend_App SHALL display the character catalog in a multi-column grid layout with at least 2 columns
6. WHEN the viewport width changes across a breakpoint boundary, THE Frontend_App SHALL re-render the layout to the target breakpoint configuration within 100 milliseconds without requiring a page reload

### Requirement 15: Accessibility Compliance

**User Story:** As a user with assistive technology, I want the application to follow accessibility standards, so that I can navigate and interact with all features.

#### Acceptance Criteria

1. THE Frontend_App SHALL use semantic HTML elements (nav, main, header, button, label, form) for structural markup throughout all pages
2. THE Frontend_App SHALL associate every form input with a visible label element using the htmlFor attribute
3. THE Frontend_App SHALL maintain visible focus indicators with a minimum contrast ratio of 3:1 against adjacent colors on all interactive elements, and all interactive elements SHALL be operable using keyboard alone without requiring a mouse
4. WHEN a new AI message arrives in the chat, THE Chat_Engine SHALL announce the arrival of a new message to screen readers using an aria-live region with polite priority (announcing only the message arrival notification, not the full message body)
5. THE Frontend_App SHALL provide alt text for all character avatar images using the character name
6. THE Frontend_App SHALL maintain a minimum text contrast ratio of 4.5:1 for normal text and 3:1 for large text (18px or above) against background colors
7. WHEN an error message, credit depletion warning, or form validation failure occurs, THE Frontend_App SHALL announce the status message to screen readers using an appropriate aria-live region or role="alert" attribute
8. WHEN a modal dialog, chat page, or dynamically loaded content panel opens, THE Frontend_App SHALL move keyboard focus to the first interactive element within the new content

### Requirement 16: Global Loading State

**User Story:** As a user, I want to see a loading indicator during route transitions, so that I know the application is responding to my navigation action.

#### Acceptance Criteria

1. WHEN the user navigates between routes, THE Frontend_App SHALL display a global loading indicator (e.g. a top progress bar or spinner overlay) until the target page content is ready to render
2. THE global loading indicator SHALL appear within 200 milliseconds of a route transition starting and SHALL disappear within 100 milliseconds of the target page becoming ready
3. IF a route transition takes longer than 10 seconds, THEN THE Frontend_App SHALL display a timeout message offering the user a link to return to the previous page or retry

### Requirement 17: Error Handling and User Feedback

**User Story:** As a user, I want clear and actionable error messages when something goes wrong, so that I understand what happened and what I can do.

#### Acceptance Criteria

1. WHEN the API_Client receives an HTTP 500 response, THE Frontend_App SHALL display a toast notification with the message "Something went wrong. Please try again later." that auto-dismisses after 5 seconds and provides a manual close button
2. WHEN the API_Client experiences a network connectivity failure, THE Frontend_App SHALL display a persistent banner indicating the network is unavailable, and WHEN network connectivity is restored, THE Frontend_App SHALL automatically dismiss the banner within 3 seconds
3. WHEN a page-level data fetch fails, THE Frontend_App SHALL display an inline error state containing the failed operation name and a "Retry" button that re-invokes the failed request when clicked
4. WHEN form validation fails on field blur or form submission, THE Frontend_App SHALL display the validation error message inline adjacent to the relevant input field within 200 milliseconds of the triggering event
5. IF an unexpected error occurs during rendering, THEN THE Frontend_App SHALL display a fallback error boundary UI that includes an error indication message and a "Return to Home" navigation link, rather than a blank screen
6. WHEN the user clicks the "Retry" button on an inline error state, IF the retry request also fails, THEN THE Frontend_App SHALL update the error message to indicate persistent failure and retain the "Retry" button for subsequent attempts

### Requirement 18: Performance Targets

**User Story:** As a user, I want the application to load and respond quickly, so that I have a smooth and responsive experience on any device or connection.

#### Acceptance Criteria

1. WHEN a page is loaded, THE Frontend_App SHALL achieve a Largest Contentful Paint (LCP) of less than 2.5 seconds as measured by Lighthouse or Web Vitals
2. THE Frontend_App SHALL achieve an Interaction to Next Paint (INP) of less than 200 milliseconds for all interactive elements
3. THE Frontend_App SHALL achieve a Cumulative Layout Shift (CLS) score of less than 0.1 across all pages
4. THE Frontend_App SHALL implement image optimization (lazy loading, responsive sizes, and modern formats like WebP) for all character avatar images to minimize LCP impact
5. THE Frontend_App SHALL use Next.js static generation or incremental static regeneration for pages that do not require per-request dynamic data (e.g. the Characters page can be statically regenerated)

### Requirement 19: Client-Side Caching

**User Story:** As a user, I want previously loaded data to be available instantly on revisit, so that the application feels fast and reduces unnecessary network requests.

#### Acceptance Criteria

1. THE API_Client SHALL cache all successful GET request responses on the client side using a request deduplication and caching layer (e.g. SWR, React Query, or a custom cache)
2. WHEN a cached GET response exists for a request, THE API_Client SHALL return the cached data immediately to the component and revalidate in the background (stale-while-revalidate pattern)
3. THE API_Client SHALL cache GET /api/characters responses for a minimum of 5 minutes before triggering a background revalidation
4. THE API_Client SHALL cache GET /api/chat/sessions responses for a maximum of 60 seconds to ensure chat list stays reasonably fresh
5. THE API_Client SHALL invalidate the cached GET /api/chat/sessions response when a new chat session is created via POST /api/chat/sessions
6. THE API_Client SHALL NOT cache POST, PUT, or DELETE request responses
7. THE Frontend_App SHALL set appropriate Cache-Control headers for static assets (JS, CSS, images) to enable browser-level caching with a minimum max-age of 1 hour for hashed assets
