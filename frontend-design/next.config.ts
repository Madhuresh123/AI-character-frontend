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

  // Image optimization for character avatars
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },

  // Strict mode for catching issues early
  reactStrictMode: true,
};

export default nextConfig;
