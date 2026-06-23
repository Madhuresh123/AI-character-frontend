# Tech Stack

## Core Framework

- React 18 (functional components with hooks)
- TypeScript/TSX
- Vite 6 (build tool and dev server)

## Styling

- Tailwind CSS v4 (via `@tailwindcss/vite` plugin, not PostCSS)
- CSS custom properties for design tokens (defined in `src/styles/theme.css`)
- `tw-animate-css` for animation utilities
- `class-variance-authority` + `clsx` + `tailwind-merge` for conditional class composition
- Inline styles used alongside Tailwind for dynamic color values

## UI Libraries

- Radix UI primitives (accordion, dialog, dropdown, tabs, tooltip, etc.)
- shadcn/ui pattern — components in `src/app/components/ui/`
- Lucide React for icons
- MUI (Material UI) for some icons/components
- Motion (Framer Motion) for animations
- Vaul for drawer components
- Sonner for toast notifications
- cmdk for command palette
- Embla Carousel for carousels
- Recharts for charts
- React Day Picker + date-fns for date handling

## Routing

- React Router v7

## State Management

- Currently using React `useState`/`useRef`/`useEffect` (local state)
- Redux Toolkit planned for global state (auth, characters, chats, credits)

## Package Manager

- pnpm (workspace configured via `pnpm-workspace.yaml`)

## Common Commands

```bash
# Install dependencies
pnpm install

# Start dev server
pnpm run dev

# Production build
pnpm run build
```

## Deployment Target

- Docker container, Cloudflare-deploy friendly
- Static assets served via CDN

## Testing (Planned)

- Jest / Vitest for unit tests
- React Testing Library for component tests
- Cypress or Playwright for E2E tests
