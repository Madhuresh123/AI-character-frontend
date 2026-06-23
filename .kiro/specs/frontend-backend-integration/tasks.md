# Implementation Plan: Frontend-Backend Integration

## Overview

This plan migrates the Aether AI Character Chat Platform from React+Vite to Next.js with App Router, implements Redux Toolkit + React Query for state management, establishes an Axios-based API client with interceptors, and builds out the complete authentication, chat, and credit lifecycle. Tasks are ordered so each step builds on previous work, ending with integration wiring and E2E verification.

## Tasks

- [x] 1. Project setup and Next.js migration
  - [x] 1.1 Initialize Next.js project with TypeScript strict mode and App Router
    - Create Next.js project in `frontend-design/` (or new root) with TypeScript strict, App Router enabled
    - Configure `next.config.ts` with environment variables (`NEXT_PUBLIC_API_URL`, etc.)
    - Set up `src/` directory structure per design: `app/`, `components/`, `services/`, `store/`, `queries/`, `hooks/`, `types/`, `utils/`, `styles/`
    - Add `.env.local` with `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_GUEST_CREDIT_LIMIT`, `NEXT_PUBLIC_FREE_CREDIT_LIMIT`
    - _Requirements: 1.1, 1.3_

  - [x] 1.2 Migrate styling and UI dependencies
    - Install and configure Tailwind CSS v4, Radix UI, shadcn/ui, Lucide icons, Framer Motion
    - Migrate `theme.css`, `fonts.css`, `globals.css` into `src/styles/`
    - Migrate existing shadcn/ui components from `src/app/components/ui/` to new `src/components/ui/`
    - Verify design tokens and dark theme CSS variables carry over
    - _Requirements: 1.2_

  - [x] 1.3 Configure testing infrastructure
    - Install Vitest, React Testing Library, fast-check, MSW, Playwright, axe-core
    - Configure `vitest.config.ts` with path aliases and jsdom environment
    - Create `__tests__/` directory structure: `unit/`, `property/`, `integration/`, `e2e/`
    - Set up MSW with initial mock handlers in `__tests__/integration/mocks/handlers.ts`
    - _Requirements: 1.5_

  - [x] 1.4 Create TypeScript type definitions
    - Create `src/types/api.types.ts` with `ApiResponse<T>`, `ApiError`, `PaginatedResponse<T>`
    - Create `src/types/auth.types.ts` with `UserProfile`, `LoginRequest`, `RegisterRequest`, `LoginResponse`, `RegisterResponse`, `AuthState`, `SliceStatus`
    - Create `src/types/character.types.ts` with `Character`
    - Create `src/types/chat.types.ts` with `ChatSession`, `Message`, `CreateChatResponse`, `SendMessageResponse`
    - Create `src/types/credit.types.ts` with `CreditInfo`, `PaginationMeta`
    - _Requirements: 2.1_

- [x] 2. State management layer (Redux Toolkit + React Query)
  - [x] 2.1 Configure Redux Toolkit store
    - Create `src/store/index.ts` with `configureStore` combining auth and ui slices
    - Create `src/store/hooks.ts` with typed `useAppSelector` and `useAppDispatch` hooks
    - Create `src/store/provider.tsx` with Redux Provider wrapper component
    - _Requirements: 2.3, 2.4_

  - [x] 2.2 Implement authSlice
    - Create `src/store/slices/authSlice.ts` with state: `user`, `isGuest`, `status`, `error`
    - Initialize with `status: 'idle'`, `error: null`, `user: null`, `isGuest: false`
    - Add reducers: `setUser`, `setGuest`, `clearAuth`, `setAuthStatus`, `setAuthError`
    - Add `resetOnLogout` logic to clear auth state while preserving structure
    - _Requirements: 2.1, 2.2, 2.7_

  - [x] 2.3 Implement uiSlice
    - Create `src/store/slices/uiSlice.ts` with state: `sidebarOpen`, `globalLoading`, `networkOnline`, `theme`
    - Initialize with defaults: `sidebarOpen: true`, `globalLoading: false`, `networkOnline: true`, `theme: 'dark'`
    - Add reducers: `toggleSidebar`, `setGlobalLoading`, `setNetworkStatus`, `setTheme`
    - _Requirements: 2.1, 2.2_

  - [x] 2.4 Write property test for Redux state immutability
    - **Property 1: Redux state immutability**
    - Verify dispatching any action to authSlice/uiSlice produces a new state reference without mutating original
    - Use fast-check to generate random action sequences
    - **Validates: Requirements 2.3**

  - [x] 2.5 Configure React Query client
    - Create `src/queries/queryKeys.ts` with centralized query key factory
    - Create React Query provider wrapper with default options (staleTime, gcTime, retry config)
    - Configure staleTime: 5 minutes for characters, 60 seconds for chats
    - _Requirements: 19.1, 19.2, 19.3, 19.4_

- [x] 3. API client and interceptors
  - [x] 3.1 Create Axios API client with base configuration
    - Create `src/services/api-client.ts` with Axios instance
    - Configure baseURL from `NEXT_PUBLIC_API_URL`, timeout 30000ms, `withCredentials: true`
    - Install and configure axios-retry: 3 retries, exponential backoff from 1000ms, retry on 502/503/network errors
    - _Requirements: 3.1, 3.2, 3.6, 3.8_

  - [x] 3.2 Implement token refresh interceptor with request queue
    - Add response interceptor: on 401, trigger refresh flow
    - Implement refresh-in-progress flag and request queue (max 10 queued requests)
    - On refresh success: retry original + all queued requests
    - On refresh failure: reject all queued requests, clear auth state, redirect to login
    - Ensure exactly one refresh request regardless of concurrent 401s
    - _Requirements: 3.3, 3.4, 3.5, 6.3, 6.4, 6.5, 6.6_

  - [x] 3.3 Write property test for token refresh deduplication
    - **Property 2: Token refresh request deduplication**
    - Verify N concurrent 401 responses result in exactly 1 refresh call and N retried requests
    - Use fast-check to generate random N (1-10) concurrent requests
    - **Validates: Requirements 3.5, 6.6**

  - [x] 3.4 Implement error response parsing interceptor
    - Add response interceptor for structured error extraction
    - Parse success responses: extract `data` from `{ success: true, data: {} }`
    - Parse error responses: extract `code` + `message` from `{ success: false, error: {} }`
    - On final failure: reject with structured error containing status, code, message, requestURL
    - _Requirements: 3.7, 3.9_

  - [x] 3.5 Write property tests for error object completeness and response parsing
    - **Property 3: Structured error object completeness**
    - **Property 4: API response parsing correctness**
    - Verify all failed requests produce error objects with status, code, message, requestURL
    - Verify success/error responses are correctly parsed without data loss
    - **Validates: Requirements 3.7, 3.9**

- [x] 4. Authentication services and forms
  - [x] 4.1 Implement auth service module
    - Create `src/services/auth.service.ts` with methods: `login`, `register`, `logout`, `refresh`, `getMe`, `createGuestSession`
    - Each method calls the correct backend endpoint with appropriate HTTP method and payload
    - `logout` sends POST with 5-second timeout, clears state regardless of response
    - `createGuestSession` sends POST to `/api/v1/guest/session`
    - _Requirements: 4.2, 5.2, 7.1, 8.1_

  - [x] 4.2 Implement form validation utilities
    - Create `src/utils/validation.ts` with `validateRegistrationForm` and `validateLoginForm` and `validateMessageContent`
    - Registration: name 1-100 chars, email valid format ≤254 chars, password 8-128 chars
    - Login: email valid format ≤254 chars, password 1-128 chars
    - Message: trimmed content 1-2000 chars
    - _Requirements: 4.1, 5.1, 11.1, 11.2_

  - [x] 4.3 Write property tests for registration and login validation
    - **Property 5: Registration form validation rules**
    - **Property 6: Login form validation rules**
    - Use fast-check to generate random name/email/password strings
    - Verify validation accepts iff all constraints satisfied
    - **Validates: Requirements 4.1, 5.1**

  - [x] 4.4 Build RegisterForm component
    - Create `src/components/auth/RegisterForm.tsx` with name, email, password fields
    - Integrate `validateRegistrationForm` for client-side validation
    - Disable submit until all fields valid; show loading indicator on submit
    - Handle 201 → redirect to login with success toast (5s)
    - Handle 400 → inline field error; 409 → "email already registered" inline
    - Handle network error → connection error message, preserve form data
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [x] 4.5 Build LoginForm component
    - Create `src/components/auth/LoginForm.tsx` with email, password fields
    - Integrate `validateLoginForm` for client-side validation
    - Disable submit until valid; show loading indicator on submit
    - On 200 → fetch `/api/v1/auth/me`, update authSlice, redirect to characters (or preserved URL)
    - Handle 401 → "Invalid email or password" inline; 5xx/network → connection error
    - Handle profile fetch failure → error message, no redirect
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

  - [x] 4.6 Implement logout functionality
    - Create logout action in `useAuth` hook
    - POST to `/api/v1/auth/logout` with 5s timeout
    - Clear auth state regardless of response status (success, error, timeout)
    - Clear localStorage/sessionStorage cached data
    - Disable logout button while in progress
    - Redirect to login page after state clear
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

  - [x] 4.7 Write property test for logout always clears auth state
    - **Property 7: Logout always clears auth state**
    - Generate random response statuses (200, 4xx, 5xx, network error, timeout)
    - Verify auth state is cleared in all cases
    - **Validates: Requirements 7.2, 7.3**

- [~] 5. Checkpoint - Core infrastructure verification
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Session management and route protection
  - [x] 6.1 Implement GuestSessionProvider component
    - Create `src/components/auth/GuestSessionProvider.tsx`
    - Check for guest cookie on mount; if absent, POST to `/api/v1/guest/session`
    - Retry up to 3 times with 1s delay on failure
    - Set `isGuest: true` in authSlice on success
    - Display error if all retries fail
    - _Requirements: 8.1, 8.2, 8.3_

  - [x] 6.2 Implement AuthGuard component and Next.js middleware
    - Create `src/components/auth/AuthGuard.tsx` wrapping protected routes
    - Show loading state while verifying auth (GET `/api/v1/auth/me`)
    - Redirect unauthenticated users to login with `?redirect=` query parameter
    - Create `src/middleware.ts` for server-side route protection
    - _Requirements: 13.1, 13.2, 13.3, 13.5_

  - [x] 6.3 Implement session rehydration on app load
    - In root layout, attempt GET `/api/v1/auth/me` within 5 seconds
    - On success: populate authSlice with user data
    - On 401: set auth idle state, allow unauthenticated browsing
    - On other failure: treat as unauthenticated
    - _Requirements: 2.5, 2.6, 6.1, 6.2_

  - [x] 6.4 Write property test for protected route redirect
    - **Property 14: Protected route redirect preserves destination**
    - Generate random valid route paths
    - Verify redirect includes original path as query parameter
    - **Validates: Requirements 13.3, 13.4**

- [x] 7. Character catalog
  - [x] 7.1 Implement character service and React Query hook
    - Create `src/services/character.service.ts` with `getCharacters(page, limit)` and `getCharacter(id)`
    - Create `src/queries/useCharactersQuery.ts` with staleTime 5 minutes, pagination support
    - Invalidate character cache appropriately
    - _Requirements: 9.1, 19.3_

  - [x] 7.2 Build CharacterGrid and CharacterCard components
    - Create `src/components/characters/CharacterGrid.tsx` with loading skeleton, error state, empty state, pagination
    - Create `src/components/characters/CharacterCard.tsx` displaying name, avatar, truncated description (120 chars + ellipsis), metadata
    - Create `src/components/characters/CharacterSkeleton.tsx` for loading state
    - Handle avatar image load failure with fallback placeholder
    - On card click: navigate to chat page with character_id
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8_

  - [x] 7.3 Write property test for character description truncation
    - **Property 9: Character description truncation**
    - Generate random strings of varying length
    - Verify: ≤120 chars shown in full, >120 chars truncated to 120 + "…"
    - **Validates: Requirements 9.2**

  - [x] 7.4 Create Characters page with Next.js App Router
    - Create `src/app/(main)/characters/page.tsx`
    - Integrate CharacterGrid with useCharactersQuery hook
    - Add `loading.tsx` and `error.tsx` for the route
    - Support pagination via query parameters
    - _Requirements: 9.1, 9.8, 16.1_

- [x] 8. Chat engine
  - [x] 8.1 Implement chat service and React Query hooks
    - Create `src/services/chat.service.ts` with `createChat`, `getChats`, `getMessages`, `sendMessage`, `getCreditsFallback`
    - Create `src/queries/useChatsQuery.ts` with staleTime 60 seconds
    - Create `src/queries/useMessagesQuery.ts` with pagination (infinite query for older messages)
    - Create `src/queries/useSendMessageMutation.ts` with optimistic update for user message
    - Invalidate chats cache on new chat creation
    - _Requirements: 10.1, 10.4, 11.1, 19.4, 19.5_

  - [x] 8.2 Build ChatView and MessageList components
    - Create `src/components/chat/ChatView.tsx` orchestrating message list, input, and typing indicator
    - Create `src/components/chat/MessageList.tsx` rendering messages in chronological order (oldest first)
    - Create `src/components/chat/MessageItem.tsx` with role-based styling (user/assistant)
    - Create `src/components/chat/TypingIndicator.tsx` shown while awaiting AI response
    - Implement scroll-to-bottom on new messages, preserve scroll on loading older messages
    - _Requirements: 10.4, 11.3, 11.4_

  - [x] 8.3 Write property test for message chronological ordering
    - **Property 10: Message chronological ordering**
    - Generate random arrays of messages with created_at timestamps
    - Verify rendered order is ascending by created_at
    - **Validates: Requirements 10.4**

  - [x] 8.4 Build MessageInput component with validation
    - Create `src/components/chat/MessageInput.tsx`
    - Integrate `validateMessageContent`: reject empty/whitespace-only or >2000 chars
    - Show character count, disable send when invalid or disabled prop is true
    - Disable input while message in flight; re-enable on response or timeout
    - Handle rate limit (429): disable for 10 seconds with countdown
    - _Requirements: 11.1, 11.2, 11.3, 11.8_

  - [x] 8.5 Write property test for message content validation
    - **Property 11: Message content validation**
    - Generate random input strings (including whitespace-only, empty, very long)
    - Verify: accepts iff trimmed length 1-2000 chars
    - **Validates: Requirements 11.1, 11.2**

  - [x] 8.6 Implement message send error handling
    - Handle timeout (30s): remove typing indicator, show error on message, re-enable input
    - Handle network error: show error indicator with retry (up to 3 attempts)
    - Handle 403 INSUFFICIENT_CREDITS: disable input, show credit depletion notice
    - Handle 503: show "AI service temporarily unavailable" message
    - _Requirements: 11.5, 11.6, 11.7, 11.9_

  - [x] 8.7 Create chat pages with App Router
    - Create `src/app/(main)/chat/[chatId]/page.tsx` for active chat
    - Create `src/app/(main)/chat/new/[characterId]/page.tsx` for starting new chat
    - On new chat: POST to `/api/v1/chats`, on 201 navigate to chat view
    - Handle 401/404/timeout on chat creation with error + retry
    - Add `loading.tsx` and `error.tsx` for chat routes
    - _Requirements: 10.1, 10.2, 10.3_

  - [x] 8.8 Build ChatHistoryList and history page
    - Create `src/components/chat/ChatHistoryList.tsx` showing past sessions
    - Display character_name, last_message (truncated 100 chars), last_message_at
    - Create `src/app/(main)/history/page.tsx` (protected route)
    - On session select: navigate to chat page, load message history
    - Implement infinite scroll for loading older messages in chat
    - _Requirements: 10.6, 10.7, 10.5_

- [x] 9. Credit system
  - [x] 9.1 Implement credit display components and hooks
    - Create `src/queries/useCreditsQuery.ts` for fallback GET `/api/v1/credits`
    - Create `src/hooks/useCredits.ts` combining auth plan_type + message response remaining_credits + fallback query
    - Create `src/components/credits/CreditBadge.tsx` displaying "{remaining} / {daily_limit}"
    - Create `src/components/credits/CreditWarning.tsx` for low-credit visual warning (0 < remaining ≤ 2)
    - Distinguish guest (limit: 5) vs free-tier (limit: 20) based on plan_type
    - _Requirements: 12.1, 12.2, 12.5, 12.6, 12.8_

  - [x] 9.2 Implement credit enforcement in chat
    - Update credit display on each message response (server-authoritative)
    - When remaining_credits = 0 or 403 INSUFFICIENT_CREDITS: disable message input, show depletion notice
    - Guest depletion: show registration prompt CTA
    - Registered depletion: show "resets at start of next day" message
    - Handle GET `/api/v1/credits` failure: show last known + "may be outdated" indicator
    - _Requirements: 12.3, 12.4, 12.7, 8.4, 8.5, 8.7_

  - [x] 9.3 Write property tests for credit display and enforcement
    - **Property 8: Message input blocked when credits exhausted**
    - **Property 12: Credit display format consistency**
    - **Property 13: Low credit warning threshold**
    - Verify: input blocked when remaining=0; display always "{remaining} / {daily_limit}"; warning iff 0 < remaining ≤ 2
    - **Validates: Requirements 8.7, 12.2, 12.4, 12.5**

- [~] 10. Checkpoint - Feature modules verification
  - Ensure all tests pass, ask the user if questions arise.

- [x] 11. Layout, navigation, and responsive design
  - [x] 11.1 Build root layout and app shell
    - Create `src/app/layout.tsx` with Redux Provider, React Query Provider, GuestSessionProvider
    - Create `src/app/loading.tsx` global loading indicator
    - Create `src/app/error.tsx` global error boundary with "Return to Home" link
    - Wire providers in correct nesting order
    - _Requirements: 1.3, 17.5_

  - [x] 11.2 Build Navbar, Sidebar, and MobileDrawer
    - Create `src/components/layout/Navbar.tsx` with CreditBadge, user menu, logout
    - Create `src/components/layout/Sidebar.tsx` with navigation links (Characters, History, Profile)
    - Create `src/components/layout/MobileDrawer.tsx` — hamburger menu at <768px viewport
    - Collapse sidebar to hamburger below 768px; drawer dismissible by tap outside/swipe/icon
    - _Requirements: 14.1, 14.2_

  - [x] 11.3 Implement responsive layouts
    - Character catalog: single-column below 768px, multi-column grid (≥2 cols) at ≥768px
    - Minimum touch targets 44x44px on mobile for all interactive elements
    - No horizontal scrollbar from 320px to 1920px
    - Layout transitions within 100ms on viewport changes
    - Breakpoints: 576px, 768px, 992px, 1200px
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6_

  - [x] 11.4 Implement global loading indicator for route transitions
    - Create `src/components/layout/LoadingBar.tsx` (top progress bar)
    - Appear within 200ms of route transition start, disappear within 100ms of page ready
    - Show timeout message with "Return to previous" link after 10 seconds
    - _Requirements: 16.1, 16.2, 16.3_

- [-] 12. Error handling and user feedback
  - [x] 12.1 Implement toast notification system
    - Create `src/components/feedback/ToastProvider.tsx` using Sonner
    - 500 errors → toast "Something went wrong..." auto-dismiss 5s + manual close
    - Success notifications (registration) → 5s auto-dismiss
    - _Requirements: 17.1_

  - [x] 12.2 Implement network status banner
    - Create `src/components/feedback/NetworkBanner.tsx`
    - Create `src/hooks/useNetworkStatus.ts` monitoring `navigator.onLine` and online/offline events
    - Show persistent banner on network loss; auto-dismiss within 3s of reconnection
    - Update `networkOnline` in uiSlice
    - _Requirements: 17.2_

  - [-] 12.3 Implement error boundaries and retry patterns
    - Create `src/components/feedback/ErrorBoundaryFallback.tsx` with error message + "Return to Home"
    - Create `src/components/feedback/RetryButton.tsx` for inline retry on fetch failures
    - Page-level `error.tsx` files for each route group
    - On retry failure: update message to indicate persistent failure, keep retry button
    - _Requirements: 17.3, 17.5, 17.6_

  - [-] 12.4 Implement form validation inline error display
    - Display validation errors inline adjacent to fields within 200ms of blur/submit
    - Registration: field-specific errors from 400/409 responses
    - Login: generic "Invalid email or password" for 401
    - _Requirements: 17.4, 4.4, 4.5, 5.5_

- [ ] 13. Accessibility compliance
  - [~] 13.1 Implement accessibility requirements across components
    - Use semantic HTML (nav, main, header, button, label, form) throughout all pages
    - Associate every form input with visible label via htmlFor
    - Add visible focus indicators (3:1 contrast) on all interactive elements
    - Ensure full keyboard operability without mouse
    - Add alt text for character avatars using character name
    - Maintain text contrast: 4.5:1 normal text, 3:1 large text
    - _Requirements: 15.1, 15.2, 15.3, 15.5, 15.6_

  - [~] 13.2 Implement ARIA live regions and focus management
    - Add `aria-live="polite"` region for new chat message announcements
    - Add `role="alert"` for error messages, credit warnings, validation failures
    - Move focus to first interactive element when modal/chat/dynamic content opens
    - _Requirements: 15.4, 15.7, 15.8_

- [ ] 14. Performance optimization
  - [~] 14.1 Implement image optimization and caching
    - Use Next.js `<Image>` component for character avatars with lazy loading, responsive sizes, WebP
    - Configure static asset Cache-Control headers (min 1hr max-age for hashed assets)
    - Implement ISR for Characters page (can be statically regenerated)
    - _Requirements: 18.4, 18.5, 19.7_

  - [~] 14.2 Optimize for Core Web Vitals
    - Ensure LCP < 2.5s: optimize critical rendering path, preload key assets
    - Ensure INP < 200ms: avoid long tasks, defer non-critical JS
    - Ensure CLS < 0.1: set explicit dimensions on images/skeletons, avoid layout shifts
    - _Requirements: 18.1, 18.2, 18.3_

- [ ] 15. Docker and deployment configuration
  - [~] 15.1 Create multi-stage Dockerfile
    - Create Dockerfile with multi-stage build (install → build → production)
    - Final image ≤500 MB uncompressed, exposes single HTTP port
    - Start Next.js production server on container launch
    - Health-check responds at root path within 30s of start
    - _Requirements: 1.4, 1.6_

- [ ] 16. Integration wiring and final verification
  - [~] 16.1 Wire all pages, providers, and navigation together
    - Ensure root layout nests: Redux Provider → React Query Provider → GuestSessionProvider → Auth rehydration
    - Wire all route groups: (auth)/login, (auth)/register, (main)/characters, (main)/chat/*, (main)/history, (main)/profile
    - Verify login redirect flow preserves destination URL
    - Verify logout clears state and redirects
    - Verify guest session creates on first visit and enables chat
    - _Requirements: 13.4, 13.6, 5.4, 7.4, 8.3_

  - [~] 16.2 Write integration tests for critical flows
    - Auth flow: login → profile fetch → state update → redirect (MSW)
    - Token refresh: 401 → refresh → retry → success (MSW)
    - Chat lifecycle: create session → send message → credit update (MSW)
    - Guest session: no cookie → create → browse → chat → credit depletion (MSW)
    - _Requirements: 5.3, 6.3, 10.1, 8.1_

  - [~] 16.3 Write E2E tests with Playwright
    - Happy path: register → login → browse characters → start chat → send messages → logout
    - Error scenario: invalid login → error display → retry → success
    - Credit depletion: send messages until exhausted → verify UI lockout
    - Run at mobile (375px) and desktop (1280px) viewports
    - Include axe-core accessibility audit on each page
    - _Requirements: 15.1–15.8, 14.1–14.6_

- [~] 17. Final checkpoint - Full integration verification
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation of each major layer
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The project uses TypeScript throughout — all code examples and implementations use TypeScript
- React Query manages server state (characters, chats, credits); Redux Toolkit manages client state (auth flags, UI)
- Token refresh interceptor is the most complex piece — ensure thorough testing of the queue mechanism

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3", "1.4"] },
    { "id": 2, "tasks": ["2.1", "2.5"] },
    { "id": 3, "tasks": ["2.2", "2.3"] },
    { "id": 4, "tasks": ["2.4", "3.1"] },
    { "id": 5, "tasks": ["3.2", "3.4"] },
    { "id": 6, "tasks": ["3.3", "3.5", "4.1", "4.2"] },
    { "id": 7, "tasks": ["4.3", "4.4", "4.5", "4.6"] },
    { "id": 8, "tasks": ["4.7", "6.1", "6.2", "6.3"] },
    { "id": 9, "tasks": ["6.4", "7.1"] },
    { "id": 10, "tasks": ["7.2", "7.3", "7.4"] },
    { "id": 11, "tasks": ["8.1"] },
    { "id": 12, "tasks": ["8.2", "8.4", "8.7", "8.8"] },
    { "id": 13, "tasks": ["8.3", "8.5", "8.6"] },
    { "id": 14, "tasks": ["9.1"] },
    { "id": 15, "tasks": ["9.2", "9.3"] },
    { "id": 16, "tasks": ["11.1", "11.2"] },
    { "id": 17, "tasks": ["11.3", "11.4", "12.1", "12.2"] },
    { "id": 18, "tasks": ["12.3", "12.4", "13.1"] },
    { "id": 19, "tasks": ["13.2", "14.1", "14.2"] },
    { "id": 20, "tasks": ["15.1"] },
    { "id": 21, "tasks": ["16.1"] },
    { "id": 22, "tasks": ["16.2", "16.3"] }
  ]
}
```
