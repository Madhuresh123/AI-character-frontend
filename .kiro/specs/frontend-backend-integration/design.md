# Design Document: Frontend-Backend Integration

## Overview

This design document describes the technical architecture for integrating the Aether AI Character Chat Platform's static frontend prototype with its FastAPI backend. The integration involves migrating from the current React+Vite setup to Next.js with App Router, implementing Redux Toolkit for state management, establishing an Axios-based API client with interceptors for authentication and retries, and building the complete authentication, chat, and credit lifecycle.

The system follows a client-server architecture where the Next.js frontend communicates with the FastAPI backend via RESTful HTTP endpoints at the `/api` base path. Authentication uses a dual-token approach: short-lived access tokens returned in response bodies (stored in memory/Redux) sent as Bearer headers, and long-lived refresh tokens managed as HttpOnly Secure SameSite=Lax cookies with rotation on each refresh. The credit system is entirely server-authoritative — the backend returns HTTP 403 when quota is exceeded, and no dedicated credit-checking endpoint exists.

### Key Design Decisions

1. **Next.js App Router over Pages Router**: Chosen for its built-in support for layouts, loading states, error boundaries, server components, and streaming — all aligned with the requirements for loading indicators, error handling, and performance optimization.

2. **Redux Toolkit for client state, React Query for server state**: Redux Toolkit manages purely client-side state (auth session, access token, UI preferences, network status). React Query (TanStack Query) owns all server-derived data (characters, chats, messages) with built-in caching, deduplication, background revalidation, and stale-while-revalidate semantics.

3. **Axios over fetch**: Axios provides interceptors (critical for the token refresh queue pattern), automatic retry via axios-retry, and consistent error handling across the application.

4. **Access token in memory, refresh token in cookie**: The access token is returned in the response body from login/refresh and stored in Redux (memory). The refresh token is an HttpOnly Secure SameSite=Lax cookie managed entirely by the browser. This gives the frontend control over Bearer header attachment while keeping the refresh token safe from XSS.

5. **No dedicated credit endpoint or CreditService**: Credit enforcement is purely server-side. The backend returns HTTP 403 when quota is exceeded. The frontend only knows the user's tier and daily limit (from login context), not remaining credits.

6. **No success wrapper in API responses**: The backend returns direct objects on success (no `{ "success": true, "data": {} }` wrapper). Errors use `{ "error": { "code": "string", "message": "string", "details": {} } }`.

## Architecture

### High-Level System Architecture

```mermaid
graph TB
    subgraph "Browser (Client)"
        UI[React Components / Pages]
        RTK[Redux Toolkit Store<br/>auth slice: access_token in memory]
        RQ[React Query Cache]
        AX[Axios API Client]
        INT[Interceptors Layer<br/>Request: attach Bearer token<br/>Response: 401 → refresh → retry]
    end

    subgraph "Next.js Server"
        SSR[Server-Side Rendering]
        ISR[Incremental Static Regeneration]
        MW[Middleware - Route Guards]
    end

    subgraph "Backend (FastAPI)"
        AUTH[/api/auth/*<br/>login, register, refresh, logout, guest, upgrade]
        CHAR[/api/characters]
        CHAT[/api/chat/sessions/*]
        HEALTH[/api/health]
    end

    UI --> RTK
    UI --> RQ
    RQ --> AX
    AX --> INT
    INT --> AUTH
    INT --> CHAR
    INT --> CHAT
    INT --> HEALTH
    MW --> AUTH
    SSR --> CHAR
```

Note: Access token is stored in Redux (memory) and attached via Authorization header. Refresh token is an HttpOnly Secure SameSite=Lax cookie — never accessible to JavaScript.

### Application Layer Architecture

```mermaid
graph LR
    subgraph "Presentation Layer"
        Pages[Next.js Pages & Layouts]
        Components[UI Components]
    end

    subgraph "State Layer"
        Redux[Redux Toolkit Store<br/>auth slice: access_token + user + isGuest<br/>ui slice: sidebar, theme, network]
        Query[React Query Cache<br/>characters + chat sessions + messages]
    end

    subgraph "Service Layer"
        ApiClient[Axios API Client<br/>withCredentials: true<br/>Bearer token from Redux]
        AuthService[Auth Service]
        ChatService[Chat Service]
        CharacterService[Character Service]
    end

    Pages --> Components
    Components --> Redux
    Components --> Query
    Query --> ApiClient
    Redux --> AuthService
    AuthService --> ApiClient
    ChatService --> ApiClient
    CharacterService --> ApiClient
```

### Token Refresh Flow

```mermaid
sequenceDiagram
    participant C as Component
    participant AX as Axios Client
    participant Store as Redux Store
    participant Q as Request Queue
    participant API as Backend API

    C->>AX: API Request
    AX->>AX: Attach Bearer token from Store
    AX->>API: GET /api/chat/sessions (Authorization: Bearer {token})
    API-->>AX: 401 Unauthorized (token expired)
    AX->>AX: Check if refresh in progress
    alt Refresh NOT in progress
        AX->>AX: Set refreshing = true
        AX->>API: POST /api/auth/refresh (cookie sent automatically)
        alt Refresh succeeds
            API-->>AX: 200 { access_token, token_type } + new refresh cookie
            AX->>Store: Update access_token in auth slice
            AX->>AX: Set refreshing = false
            AX->>API: Retry original request with new Bearer token
            API-->>AX: 200 OK
            AX-->>C: Response data
            AX->>Q: Resolve all queued requests (retry with new token)
        else Refresh fails (401)
            API-->>AX: 401
            AX->>Store: Clear auth state (access_token=null, user=null)
            AX->>Q: Reject all queued requests
            AX-->>C: Redirect to login
        end
    else Refresh IS in progress
        AX->>Q: Queue this request
        Note over Q: Wait for refresh to complete
        Q-->>AX: Dequeue after refresh
        AX->>API: Retry queued request with new token
        API-->>AX: Response
        AX-->>C: Response data
    end
```

### Guest Session Flow

```mermaid
sequenceDiagram
    participant U as User
    participant App as Frontend App
    participant Store as Redux Store
    participant API as Backend API

    U->>App: Visit site (no session)
    App->>App: Check for guest_id cookie
    alt No guest cookie
        App->>API: POST /api/auth/guest
        API-->>App: { guest_id: "..." } + sets guest_id HttpOnly cookie
        App->>Store: Set isGuest = true
    end
    App->>App: Render character catalog
    U->>App: Start chat
    App->>API: POST /api/chat/sessions { character_id, guest_id }
    API-->>App: 201 Chat session object
    U->>App: Send message
    App->>API: POST /api/chat/sessions/{id}/messages { content, user_id }
    API-->>App: 201 { message_id, content, created_at }
    App->>App: Display AI response
    alt Credits exhausted (HTTP 403)
        App->>App: Disable input, show registration prompt
        U->>App: Register (upgrade)
        App->>API: POST /api/auth/upgrade { name, email, password }
        API-->>App: { access_token, token_type, user: {...} }
        App->>Store: Store access_token + user, set isGuest = false
    end
```

## Components and Interfaces

### Directory Structure (Next.js App Router)

```
src/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root layout (providers, navbar)
│   ├── loading.tsx               # Global loading indicator
│   ├── error.tsx                 # Global error boundary
│   ├── page.tsx                  # Home/redirect to characters
│   ├── (auth)/                   # Auth route group (no layout nesting)
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (main)/                   # Main app route group
│   │   ├── layout.tsx            # Main layout with nav sidebar
│   │   ├── characters/page.tsx   # Character catalog
│   │   ├── chat/
│   │   │   ├── [sessionId]/page.tsx       # Active chat session
│   │   │   └── new/[characterId]/page.tsx # New chat with character
│   │   ├── history/page.tsx      # Chat history (protected)
│   │   └── profile/page.tsx      # User profile (protected)
│   └── api/                      # (Optional) BFF routes if needed
├── components/
│   ├── ui/                       # shadcn/ui primitives (migrated)
│   ├── auth/                     # Auth forms, guards
│   │   ├── LoginForm.tsx
│   │   ├── RegisterForm.tsx
│   │   ├── AuthGuard.tsx
│   │   └── GuestSessionProvider.tsx
│   ├── chat/                     # Chat UI components
│   │   ├── ChatView.tsx
│   │   ├── MessageList.tsx
│   │   ├── MessageItem.tsx
│   │   ├── MessageInput.tsx
│   │   ├── TypingIndicator.tsx
│   │   └── ChatHistoryList.tsx
│   ├── characters/               # Character catalog components
│   │   ├── CharacterGrid.tsx
│   │   ├── CharacterCard.tsx
│   │   └── CharacterSkeleton.tsx
│   ├── credits/                  # Credit display components
│   │   ├── TierBadge.tsx         # Shows user tier + daily limit
│   │   └── CreditWarning.tsx     # Shows when 403 received
│   ├── layout/                   # Layout components
│   │   ├── Navbar.tsx
│   │   ├── Sidebar.tsx
│   │   ├── MobileDrawer.tsx
│   │   └── LoadingBar.tsx
│   └── feedback/                 # Error/loading/toast components
│       ├── ErrorBoundaryFallback.tsx
│       ├── NetworkBanner.tsx
│       ├── RetryButton.tsx
│       └── ToastProvider.tsx
├── services/                     # API service modules
│   ├── api-client.ts             # Axios instance + interceptors
│   ├── auth.service.ts           # Auth API calls
│   ├── character.service.ts      # Character API calls
│   └── chat.service.ts           # Chat API calls
├── store/                        # Redux Toolkit store
│   ├── index.ts                  # Store configuration
│   ├── hooks.ts                  # Typed hooks (useAppSelector, useAppDispatch)
│   ├── slices/
│   │   ├── authSlice.ts          # access_token, user, isGuest, status
│   │   ├── chatSlice.ts          # active session, messages
│   │   ├── characterSlice.ts     # character list + pagination
│   │   └── uiSlice.ts            # Sidebar, theme, network status, global loading
│   └── provider.tsx              # Redux Provider wrapper
├── queries/                      # React Query hooks (server state)
│   ├── useCharactersQuery.ts     # Character list + pagination
│   ├── useSessionsQuery.ts       # Chat sessions list
│   ├── useMessagesQuery.ts       # Messages for a chat session
│   ├── useSendMessageMutation.ts # Send message mutation
│   └── queryKeys.ts              # Centralized query key factory
├── hooks/                        # Custom React hooks
│   ├── useAuth.ts
│   ├── useChat.ts
│   ├── useNetworkStatus.ts
│   └── useDebounce.ts
├── types/                        # TypeScript interfaces
│   ├── auth.types.ts
│   ├── character.types.ts
│   ├── chat.types.ts
│   └── api.types.ts
├── utils/                        # Utility functions
│   ├── validation.ts             # Form validation helpers
│   ├── format.ts                 # Date/text formatting
│   └── constants.ts              # App constants
├── styles/                       # Global styles (migrated)
│   ├── globals.css               # Tailwind directives + theme
│   ├── theme.css                 # Design tokens
│   └── fonts.css                 # Font imports
└── middleware.ts                 # Next.js middleware for route protection
```

### Key Component Interfaces

```typescript
// AuthGuard - wraps protected routes
interface AuthGuardProps {
  children: React.ReactNode;
  fallback?: React.ReactNode; // Loading state while checking auth
}

// LoginForm
interface LoginFormProps {
  redirectUrl?: string; // URL to redirect after login
}

// RegisterForm
interface RegisterFormProps {
  onSuccess?: () => void;
}

// CharacterGrid
interface CharacterGridProps {
  characters: Character[];
  isLoading: boolean;
  error: ErrorResponse | null;
  onRetry: () => void;
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
}

// CharacterCard
interface CharacterCardProps {
  character: Character;
  onClick: (characterId: string) => void;
}

// ChatView - main chat interface
interface ChatViewProps {
  sessionId: string;
  characterId: string;
}

// MessageList
interface MessageListProps {
  messages: Message[];
  isLoadingMore: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
}

// MessageInput
interface MessageInputProps {
  onSend: (content: string) => void;
  disabled: boolean;
  maxLength: number; // 2000
  placeholder?: string;
}

// TierBadge - shows user tier and daily limit
interface TierBadgeProps {
  tier: 'guest' | 'free';
  dailyLimit: number; // 5 for guest, 20 for free
}
```

### Service Layer Interfaces

```typescript
// API Client Configuration
interface ApiClientConfig {
  baseURL: string;           // From NEXT_PUBLIC_API_URL env var (http://localhost:8000/api)
  timeout: number;           // 30000ms
  withCredentials: boolean;  // true (sends cookies automatically)
  retryConfig: {
    retries: number;         // 3
    retryDelay: (retryCount: number) => number; // exponential backoff from 1000ms
    retryCondition: (error: AxiosError) => boolean; // 502, 503, network errors
  };
}

// Request Interceptor: attaches access_token from Redux store
// - Reads store.getState().auth.accessToken
// - Sets Authorization: Bearer {accessToken} header

// Response Interceptor: handles 401 → refresh → retry
// - On 401: call POST /api/auth/refresh (cookie sent auto via withCredentials)
// - On success: update store with new access_token, retry original request
// - On failure: clear auth state, redirect to login
// - Queue concurrent 401s, resolve after single refresh

// Auth Service
interface AuthService {
  login(email: string, password: string): Promise<LoginResponse>;
  register(name: string, email: string, password: string): Promise<RegisterResponse>;
  logout(): Promise<void>;
  refresh(): Promise<LoginResponse>;
  createGuestSession(): Promise<GuestResponse>;
  upgrade(name: string, email: string, password: string): Promise<UpgradeResponse>;
}

// Character Service
interface CharacterService {
  getCharacters(page: number, pageSize: number): Promise<PaginatedResponse<Character>>;
  getCharacter(characterId: string): Promise<Character>;
}

// Chat Service
interface ChatService {
  createSession(request: CreateSessionRequest): Promise<ChatSession>;
  getSessions(page: number, pageSize: number): Promise<PaginatedResponse<ChatSession>>;
  getMessages(sessionId: string, userId: string, page: number, pageSize: number): Promise<PaginatedResponse<Message>>;
  sendMessage(sessionId: string, content: string, userId: string): Promise<AIMessageResponse>;
}
```

## Data Models

### Core TypeScript Types

```typescript
// === API Response Format ===
// Success responses return DIRECT objects (no wrapper)
// Error responses use:
interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details: Record<string, unknown>;
  };
}

// Paginated responses
interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

// === Auth Types ===

interface LoginRequest {
  email: string;
  password: string;
}

// POST /api/auth/login → 200
interface LoginResponse {
  access_token: string;
  token_type: 'bearer';
}

interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

// POST /api/auth/register → 201
interface RegisterResponse {
  id: string;
  name: string;
  email: string;
  tier: string;
  created_at: string;
}

// POST /api/auth/guest → 200
interface GuestResponse {
  guest_id: string;
}

// POST /api/auth/upgrade → 200
interface UpgradeResponse {
  access_token: string;
  token_type: 'bearer';
  user: {
    id: string;
    name: string;
    email: string;
    tier: string;
    created_at: string;
  };
}

// POST /api/auth/refresh → 200 (also sets new refresh_token cookie)
// Returns same shape as LoginResponse:
// { access_token: string, token_type: 'bearer' }

// POST /api/auth/logout → 200
// Returns: { message: "Successfully logged out" }

// === Character Types ===

// GET /api/characters → PaginatedResponse<Character>
interface Character {
  id: string;
  name: string;
  description: string;
  avatar_url: string;
}

// === Chat Types ===

// POST /api/chat/sessions request body
interface CreateSessionRequest {
  character_id: string;
  user_id?: string;   // For authenticated users
  guest_id?: string;  // For guest users
}

// POST /api/chat/sessions → 201
interface ChatSession {
  id: string;
  user_id: string;
  guest_id: string;
  character_id: string;
  last_message_preview: string;
  last_message_at: string;
  created_at: string;
  updated_at: string;
}

// POST /api/chat/sessions/{session_id}/messages request body
interface SendMessageRequest {
  content: string;
  user_id: string;
}

// POST /api/chat/sessions/{session_id}/messages → 201
interface AIMessageResponse {
  message_id: string;
  content: string;
  created_at: string;
}

// GET /api/chat/sessions/{session_id}/messages → PaginatedResponse<Message>
// Query params: user_id (required), page, page_size
interface Message {
  id: string;
  session_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

// === Redux State Types ===

type SliceStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

interface AuthState {
  accessToken: string | null;  // Stored in memory (Redux), from response body
  user: {
    id: string;
    name: string;
    email: string;
    tier: string;
  } | null;
  isGuest: boolean;
  guestId: string | null;
  creditExhausted: boolean;    // Set to true when HTTP 403 received
  status: SliceStatus;
  error: string | null;
}

interface ChatState {
  currentSessionId: string | null;
  currentCharacterId: string | null;
  messages: Message[];
  status: SliceStatus;
  error: string | null;
}

interface CharacterState {
  characters: Character[];
  pagination: PaginationMeta | null;
  status: SliceStatus;
  error: string | null;
}

interface UiState {
  sidebarOpen: boolean;
  globalLoading: boolean;
  networkOnline: boolean;
  theme: 'dark' | 'light';
}

interface PaginationMeta {
  page: number;
  page_size: number;
  total: number;
  pages: number;
}
```

### Environment Variables

```typescript
// .env.local
NEXT_PUBLIC_API_URL=http://localhost:8000/api  // Backend API base URL (includes /api)
NEXT_PUBLIC_APP_NAME=Aether AI
NEXT_PUBLIC_GUEST_CREDIT_LIMIT=5
NEXT_PUBLIC_FREE_CREDIT_LIMIT=20
```

### API Endpoints Summary

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | None | Create new account |
| POST | /api/auth/login | None | Login, get access_token |
| POST | /api/auth/refresh | Cookie | Rotate refresh token, get new access_token |
| POST | /api/auth/logout | Cookie | Invalidate refresh token |
| POST | /api/auth/guest | None | Create guest session |
| POST | /api/auth/upgrade | Cookie | Upgrade guest to registered |
| GET | /api/characters | None | List characters (paginated) |
| GET | /api/characters/{id} | None | Get single character |
| POST | /api/chat/sessions | Bearer | Create chat session |
| GET | /api/chat/sessions/{id}/messages | Bearer | Get message history |
| POST | /api/chat/sessions/{id}/messages | Bearer | Send message, get AI reply |
| GET | /api/health | None | Health check |

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Redux state immutability

*For any* Redux action dispatched to any slice in the State_Store, the original state object reference SHALL NOT be mutated — the new state must be a distinct object from the previous state when the action produces a state change.

**Validates: Requirements 2.3**

### Property 2: Token refresh request deduplication

*For any* number N of concurrent API requests that receive HTTP 401 responses while a token refresh is in progress, the API_Client SHALL issue exactly one POST /api/auth/refresh request and SHALL retry all N original requests with the new access_token after the refresh completes.

**Validates: Requirements 3.4, 3.6, 6.4, 6.5**

### Property 3: Structured error extraction

*For any* Backend_API error response conforming to `{ "error": { "code": "string", "message": "string", "details": {} } }`, the API_Client SHALL correctly extract the error code, error message, and details without data loss. When a request fails after all retry attempts, the rejected error object SHALL contain the HTTP status code, the extracted error code, the error message, and the original request URL.

**Validates: Requirements 3.8, 3.10**

### Property 4: Registration form validation rules

*For any* combination of name, email, and password input strings, the registration form validation SHALL accept the input if and only if: name is between 1 and 100 characters, email matches a standard email format and is at most 254 characters, and password is between 8 and 128 characters.

**Validates: Requirements 4.1**

### Property 5: Login form validation rules

*For any* combination of email and password input strings, the login form validation SHALL accept the input if and only if: email matches a standard email format and is at most 254 characters, and password is between 1 and 128 characters.

**Validates: Requirements 5.1**

### Property 6: Logout always clears auth state

*For any* response status returned by the POST /api/auth/logout request (including 200, 4xx, 5xx, network error, or timeout), the Auth_Module SHALL clear all authentication state (access_token, user, session flags) from the State_Store and proceed with local logout.

**Validates: Requirements 7.2, 7.3**

### Property 7: Message input blocked when credits exhausted

*For any* message content string, when the Backend_API has returned HTTP 403 (indicating credit quota exceeded) on a previous message send attempt, the Chat_Engine SHALL prevent the message from being sent and SHALL NOT issue a POST request to the messages endpoint.

**Validates: Requirements 8.7, 11.7, 12.3**

### Property 8: Character description truncation

*For any* character description string, the Character_Catalog rendering SHALL display the full string if its length is 120 characters or fewer, or truncate it to exactly 120 characters followed by an ellipsis ("…") if longer.

**Validates: Requirements 9.2**

### Property 9: Message chronological ordering

*For any* set of messages returned by GET /api/chat/sessions/{session_id}/messages, the Chat_Engine SHALL render them in ascending chronological order based on the created_at timestamp (oldest message first, newest last).

**Validates: Requirements 10.4**

### Property 10: Message content validation

*For any* input string submitted via the chat message input, the Chat_Engine SHALL accept the message if and only if the trimmed content length is between 1 and 2000 characters (inclusive). Empty strings, whitespace-only strings, and strings exceeding 2000 characters after trimming SHALL be rejected without issuing an API request.

**Validates: Requirements 11.1, 11.2**

### Property 11: Protected route redirect preserves destination

*For any* valid protected route path that an unauthenticated user attempts to access, the Router SHALL redirect to the login page with the original path encoded as a query parameter, such that after successful login the user can be navigated to the originally requested destination.

**Validates: Requirements 13.3, 13.4**

## Error Handling

### Error Hierarchy

The application handles errors at multiple layers:

```mermaid
graph TD
    subgraph "Layer 1: Network/Transport"
        NET[Network Errors]
        TO[Timeouts - 30s]
        RETRY[Axios-Retry: 3 attempts, exponential backoff]
    end

    subgraph "Layer 2: API Client Interceptors"
        E401[401 → Token Refresh Queue]
        E4XX[4xx → Structured Error Extraction]
        E5XX[5xx → Toast Notification]
    end

    subgraph "Layer 3: Service Layer"
        PARSE[Error Response Parsing<br/>Extract error.code + error.message]
        VALIDATE[Business Rule Validation]
    end

    subgraph "Layer 4: Component/UI"
        INLINE[Inline Error States]
        TOAST[Toast Notifications]
        BANNER[Network Status Banner]
        BOUNDARY[Error Boundaries]
    end

    NET --> RETRY
    TO --> RETRY
    RETRY -->|exhausted| E5XX
    E401 -->|refresh fails| BANNER
    E4XX --> PARSE
    E5XX --> TOAST
    PARSE --> VALIDATE
    VALIDATE --> INLINE
```

### Error Categories and Handling Strategy

| Error Type | HTTP Status | User-Facing Behavior | Technical Action |
|---|---|---|---|
| Network failure | N/A | Persistent banner: "No internet connection" | Auto-dismiss on reconnection within 3s |
| Request timeout | N/A (30s) | Context-specific error + retry option | axios-retry handles transient, then reject |
| Unauthorized | 401 | Silent (refresh) or redirect to login | Interceptor: refresh → update store → retry → redirect |
| Bad Request | 400 | Inline field-level error messages | Extract `error.message`, display adjacent to field |
| Conflict | 409 | "Email already registered" inline | Display adjacent to email field |
| Forbidden (credits) | 403 | "Daily limit reached" + disable input | Set creditExhausted=true in store, show registration/wait prompt |
| Rate Limited | 429 | "Too many requests" + 10s cooldown | Disable send for 10 seconds |
| Service Unavailable | 503 | "AI service temporarily unavailable" | Suggest retry shortly |
| Server Error | 500 | Toast: "Something went wrong" (5s auto-dismiss) | Log error, offer manual close |
| Render Error | N/A | Error boundary fallback + "Return to Home" | Catch with React Error Boundary |

### Error Response Format

All backend errors follow this structure:
```json
{
  "error": {
    "code": "INSUFFICIENT_CREDITS",
    "message": "Daily credit limit reached. Credits reset at midnight.",
    "details": {}
  }
}
```

The API client extracts `error.code` and `error.message` from every error response for display and programmatic handling.

### Error Boundary Strategy

- **Root-level boundary**: Catches any unhandled render error across the entire app, displays fallback with "Return to Home" link.
- **Page-level boundaries**: Each route has its own `error.tsx` file (Next.js convention), catching page-specific failures without crashing the entire app.
- **Component-level boundaries**: Chat message list and character grid have individual boundaries to isolate failures.

### Retry Strategy

- **API Client level**: axios-retry with 3 attempts, exponential backoff (1s, 2s, 4s) for 502/503/network errors.
- **User-initiated retry**: Inline "Retry" button on page-level and component-level fetch failures.
- **Message send retry**: Up to 3 user-initiated retry attempts on failed messages.
- **Guest session retry**: 3 automatic retries with 1s delay on session creation failure.

## Testing Strategy

### Testing Stack

| Tool | Purpose |
|---|---|
| **Vitest** | Unit test runner (fast, Vite-native, ESM-first) |
| **React Testing Library** | Component testing (user-centric queries) |
| **fast-check** | Property-based testing library |
| **MSW (Mock Service Worker)** | API mocking for integration tests |
| **Playwright** | End-to-end browser testing |
| **axe-core** | Automated accessibility auditing |

### Testing Layers

#### 1. Unit Tests (Vitest + React Testing Library)

- **Validation functions**: Test `validateRegistrationForm`, `validateLoginForm`, `validateMessageContent` with diverse inputs.
- **Utility functions**: Description truncation, date formatting.
- **Redux slices**: Verify authSlice, chatSlice, characterSlice, and uiSlice reducers produce correct state transitions for all action types.
- **React Query hooks**: Test `useCharactersQuery`, `useSessionsQuery`, `useMessagesQuery`, `useSendMessageMutation` with mocked API responses.
- **Custom hooks**: Test `useAuth`, `useChat`, `useNetworkStatus` with mocked stores and query clients.

#### 2. Property-Based Tests (Vitest + fast-check)

Each correctness property from the design document maps to a property-based test:

- **Minimum 100 iterations** per property test to ensure adequate coverage.
- **Tag format**: `Feature: frontend-backend-integration, Property {N}: {title}`
- **Generator focus**: Random strings for validation, random message arrays for ordering, random HTTP status codes for error handling.

Property test configuration:
```typescript
import { fc } from 'fast-check';

// Example: Property 4 - Registration validation
fc.assert(
  fc.property(
    fc.tuple(fc.string(), fc.string(), fc.string()),
    ([name, email, password]) => {
      const result = validateRegistrationForm({ name, email, password });
      const expectedValid = name.length >= 1 && name.length <= 100
        && isValidEmail(email) && email.length <= 254
        && password.length >= 8 && password.length <= 128;
      return result.isValid === expectedValid;
    }
  ),
  { numRuns: 100 }
);
```

#### 3. Integration Tests (Vitest + MSW)

- **Auth flows**: Login → store access_token → state update → redirect.
- **Token refresh**: 401 → refresh → get new access_token from body → update store → retry → success or failure → redirect.
- **Chat lifecycle**: Create session → send message (with user_id) → receive AI response → handle 403.
- **Guest session**: No cookie → POST /api/auth/guest → browse → chat → credit depletion (403) → upgrade.

#### 4. End-to-End Tests (Playwright)

- **Happy paths**: Register → login → browse characters → start chat → send messages → logout.
- **Error scenarios**: Invalid login → error display → retry → success.
- **Credit depletion**: Send messages until 403 → verify UI lockout → show registration prompt.
- **Responsive**: Run critical flows at mobile (375px) and desktop (1280px) viewports.

#### 5. Accessibility Tests (axe-core + Playwright)

- Run axe-core audit on every page in the E2E suite.
- Verify keyboard navigation through all interactive flows.
- Check ARIA live regions announce new messages and errors.

### Test Organization

```
__tests__/
├── unit/
│   ├── validation.test.ts
│   ├── format.test.ts
│   ├── slices/
│   │   ├── authSlice.test.ts
│   │   ├── chatSlice.test.ts
│   │   ├── characterSlice.test.ts
│   │   └── uiSlice.test.ts
│   ├── queries/
│   │   ├── useCharactersQuery.test.ts
│   │   ├── useSessionsQuery.test.ts
│   │   └── useMessagesQuery.test.ts
│   └── hooks/
│       ├── useAuth.test.ts
│       └── useChat.test.ts
├── property/
│   ├── validation.property.test.ts
│   ├── api-client.property.test.ts
│   ├── message-ordering.property.test.ts
│   ├── truncation.property.test.ts
│   └── auth-state.property.test.ts
├── integration/
│   ├── auth-flow.test.tsx
│   ├── chat-flow.test.tsx
│   ├── guest-flow.test.tsx
│   └── mocks/
│       └── handlers.ts          # MSW request handlers
└── e2e/
    ├── auth.spec.ts
    ├── chat.spec.ts
    ├── characters.spec.ts
    └── accessibility.spec.ts
```

### Coverage Targets

- **Unit + Property tests**: ≥ 80% line coverage on services/, store/, queries/, utils/, and validation modules.
- **Integration tests**: Cover all critical user flows (auth, chat, guest upgrade).
- **E2E tests**: Cover the top 5 user journeys end-to-end.
- **Accessibility**: Zero critical/serious axe violations on all pages.
