import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  // Enable standalone output for Docker deployments
  output: 'standalone',

  // Set explicit workspace root to avoid lockfile detection warning
  outputFileTracingRoot: path.join(__dirname),

  // Environment variables accessible in the browser
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_GUEST_CREDIT_LIMIT: process.env.NEXT_PUBLIC_GUEST_CREDIT_LIMIT,
    NEXT_PUBLIC_FREE_CREDIT_LIMIT: process.env.NEXT_PUBLIC_FREE_CREDIT_LIMIT,
  },

  // Experimental optimizations for Core Web Vitals
  experimental: {
    // Tree-shake large icon/component libraries to reduce JS bundle size (INP)
    optimizePackageImports: ['lucide-react', 'recharts', 'date-fns', 'motion'],
  },

  // Image optimization for character avatars
  // Serves WebP/AVIF automatically via Accept header negotiation
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
      },
    ],
    // Prefer modern formats: AVIF (smaller) with WebP fallback
    formats: ['image/avif', 'image/webp'],
    // Device sizes for responsive srcset generation (matches app breakpoints)
    deviceSizes: [320, 576, 640, 750, 768, 828, 992, 1080, 1200, 1920],
    // Image sizes for the sizes attribute breakpoints
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // Cache-Control headers for static assets
  // Hashed assets (_next/static) get long-lived cache (1 year immutable)
  // Other static assets get minimum 1 hour cache
  headers: async () => [
    {
      // Hashed static assets (JS, CSS chunks) — immutable, cache for 1 year
      source: '/_next/static/:path*',
      headers: [
        {
          key: 'Cache-Control',
          value: 'public, max-age=31536000, immutable',
        },
      ],
    },
    {
      // Optimized images served by Next.js image optimizer
      source: '/_next/image/:path*',
      headers: [
        {
          key: 'Cache-Control',
          value: 'public, max-age=3600, stale-while-revalidate=86400',
        },
      ],
    },
    {
      // Static files in the public directory
      source: '/static/:path*',
      headers: [
        {
          key: 'Cache-Control',
          value: 'public, max-age=3600, stale-while-revalidate=86400',
        },
      ],
    },
  ],

  // Strict mode for catching issues early
  reactStrictMode: true,

  // Proxy API requests through Next.js to avoid CORS issues
  // Browser calls /api/* on same origin, Next.js forwards to backend
  rewrites: async () => [
    {
      source: '/api/:path*',
      destination: `${process.env.BACKEND_URL || 'https://ai-character-chat-36kh.onrender.com'}/api/:path*`,
    },
  ],

  // Remove X-Powered-By header (reduces response size slightly)
  poweredByHeader: false,

  // Enable gzip compression for faster TTFB (improves LCP)
  compress: true,
};

export default nextConfig;
