# Aether AI - Character Chat Platform

A modern web application where users browse virtual AI characters and engage in real-time chat conversations. Built with Next.js, TypeScript, and Tailwind CSS.

![Next.js](https://img.shields.io/badge/Next.js-15.5-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0-38B2AC?logo=tailwind-css)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2.5-764ABC?logo=redux)
![React Query](https://img.shields.io/badge/React_Query-5.0-FF4154?logo=reactquery)

## Features

- **Character Browsing** — Explore a catalog of AI characters with unique personalities
- **Real-time Chat** — Send messages and receive AI-generated responses
- **Authentication** — Register/login with email & password (JWT-based)
- **Chat History** — View past conversations in a sidebar panel
- **Credit System** — Server-enforced daily message limits (free tier: 20/day)
- **Responsive Design** — Mobile-first with collapsible sidebar
- **Dark Theme** — Figma-matching dark UI with gradient accents

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router + Turbopack) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS v4 + CSS custom properties |
| State Management | Redux Toolkit (client state) + React Query (server state) |
| HTTP Client | Axios + axios-retry (interceptors, token refresh queue) |
| UI Components | Radix UI + shadcn/ui + Lucide icons |
| Animations | Framer Motion |
| Testing | Vitest + React Testing Library + fast-check + Playwright |
| Deployment | Docker / Vercel / Cloudflare Pages |

## Project Structure

```
frontend-design/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── (auth)/             # Login & Register pages
│   │   ├── (main)/             # Main app (characters, chat, profile)
│   │   └── layout.tsx          # Root layout with providers
│   ├── components/
│   │   ├── auth/               # Auth forms, guards, session providers
│   │   ├── chat/               # ChatView, MessageItem, TypingIndicator
│   │   ├── characters/         # CharacterCard, CharacterGrid
│   │   ├── credits/            # Credit display components
│   │   ├── layout/             # Sidebar, Navbar, MobileDrawer
│   │   └── ui/                 # shadcn/ui primitives
│   ├── services/               # API client, auth, chat, character services
│   ├── store/                  # Redux Toolkit (auth + UI slices)
│   ├── queries/                # React Query hooks
│   ├── hooks/                  # Custom hooks (useAuth, useCredits, etc.)
│   ├── types/                  # TypeScript interfaces
│   └── styles/                 # Global CSS, theme tokens
├── public/
│   ├── AI characters profile picture/  # Character avatar images
│   └── logo/                   # App logo/favicon
├── __tests__/                  # Unit, property, integration, e2e tests
├── Dockerfile                  # Multi-stage production build
├── next.config.ts              # Next.js configuration
└── package.json
```

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm (package manager)
- Backend API running (FastAPI)

### Installation

```bash
cd frontend-design
pnpm install
```

### Environment Variables

Create `.env.local`:

```env
NEXT_PUBLIC_API_URL=https://ai-character-chat-36kh.onrender.com/api
NEXT_PUBLIC_APP_NAME=Aether AI
NEXT_PUBLIC_GUEST_CREDIT_LIMIT=5
NEXT_PUBLIC_FREE_CREDIT_LIMIT=20
BACKEND_URL=https://ai-character-chat-36kh.onrender.com
```

For local development with a local backend:

```env
NEXT_PUBLIC_API_URL=/api
BACKEND_URL=http://localhost:8000
```

### Development

```bash
pnpm run dev
```

Opens at http://localhost:3000 with Turbopack (fast refresh).

### Production Build

```bash
pnpm run build
pnpm start
```

### Docker

```bash
# Build
docker build -t aether-frontend .

# Run
docker run -d --name aether-frontend -p 3000:3000 aether-frontend

# Update (after code changes)
docker rm -f aether-frontend
docker build -t aether-frontend .
docker run -d --name aether-frontend -p 3000:3000 aether-frontend
```

### Testing

```bash
pnpm run test              # All tests
pnpm run test:unit         # Unit tests only
pnpm run test:property     # Property-based tests
pnpm run test:integration  # Integration tests (MSW)
pnpm run test:e2e          # End-to-end (Playwright)
```

## API Endpoints

The frontend communicates with the backend at these endpoints:

| Method | Path | Description |
|--------|------|-------------|
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Login (returns access_token) |
| POST | /api/auth/refresh | Refresh token (cookie) |
| POST | /api/auth/logout | Logout |
| POST | /api/auth/guest | Create guest session |
| GET | /api/characters | List characters (paginated) |
| GET | /api/characters/{id} | Get character details |
| POST | /api/chat/sessions | Create chat session |
| GET | /api/chat/sessions | List user's chat sessions |
| POST | /api/chat/sessions/{id}/messages | Send message |
| GET | /api/chat/sessions/{id}/messages | Get message history |

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import project at [vercel.com](https://vercel.com)
3. Set root directory to `frontend-design`
4. Framework preset: **Next.js**
5. Add environment variables
6. Deploy

### Cloudflare Pages

1. Install adapter: `pnpm add @cloudflare/next-on-pages`
2. Build: `npx @cloudflare/next-on-pages`
3. Deploy: `wrangler pages deploy .vercel/output/static`

## Design

The UI follows a custom Figma design with:
- Dark theme (`#131313` background)
- Pink/purple gradient accents (`#ec4899` → `#c084fc`)
- Character cards with radial gradient covers and profile pictures
- Chat bubbles: gradient pink (user) + dark (AI) with reaction icons
- Collapsible sidebar with navigation and premium tier card

## License

Private project.
