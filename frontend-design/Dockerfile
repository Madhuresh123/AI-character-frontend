# =============================================================================
# Stage 1: Install dependencies
# =============================================================================
FROM node:22-alpine AS install

RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

WORKDIR /app

# Copy only dependency manifests for cache-efficient installs
COPY package.json pnpm-lock.yaml ./

RUN pnpm install --frozen-lockfile

# =============================================================================
# Stage 2: Build the Next.js application
# =============================================================================
FROM node:22-alpine AS build

RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

WORKDIR /app

# Copy installed node_modules from install stage
COPY --from=install /app/node_modules ./node_modules

# Copy source code
COPY . .

# Build-time environment variables (defaults can be overridden at build)
ARG NEXT_PUBLIC_API_URL=http://localhost:8000/api
ARG NEXT_PUBLIC_APP_NAME="Aether AI"
ARG NEXT_PUBLIC_GUEST_CREDIT_LIMIT=5
ARG NEXT_PUBLIC_FREE_CREDIT_LIMIT=20

ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_APP_NAME=$NEXT_PUBLIC_APP_NAME
ENV NEXT_PUBLIC_GUEST_CREDIT_LIMIT=$NEXT_PUBLIC_GUEST_CREDIT_LIMIT
ENV NEXT_PUBLIC_FREE_CREDIT_LIMIT=$NEXT_PUBLIC_FREE_CREDIT_LIMIT

# Build the Next.js standalone output
RUN npx next build

# =============================================================================
# Stage 3: Production image
# =============================================================================
FROM node:22-alpine AS production

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Create non-root user for security
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copy standalone server output
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./

# Copy static assets
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static

# Copy public assets (if they exist)
COPY --from=build --chown=nextjs:nodejs /app/public ./public

USER nextjs

EXPOSE 3000

# Health check: verify the app responds at root path within 30s of start
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/ || exit 1

CMD ["node", "server.js"]
