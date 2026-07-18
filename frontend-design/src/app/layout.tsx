import type { Metadata, Viewport } from 'next';
import { StoreProvider } from '@/store/provider';
import { QueryProvider } from '@/queries/QueryProvider';
import SessionRehydrator from '@/components/auth/SessionRehydrator';
import GuestSessionProvider from '@/components/auth/GuestSessionProvider';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: process.env.NEXT_PUBLIC_APP_NAME || 'Aether AI',
  description: 'AI Character Chat Platform — browse virtual AI characters and engage in conversations.',
  icons: {
    icon: [
      { url: '/logo/logo.png', sizes: 'any' },
    ],
    apple: { url: '/logo/logo.png', sizes: '180x180' },
    shortcut: '/logo/logo.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        {/* DNS-prefetch and preconnect to API server for faster first request (LCP) */}
        <link rel="dns-prefetch" href={process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'} />
        <link rel="preconnect" href={process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'} />

        {/* Preconnect to Google Fonts for faster font loading (LCP optimization) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />

        {/*
         * Preload critical font CSS — Geist is the primary body font.
         * Using fetchPriority="high" ensures the browser prioritizes this resource
         * during the critical rendering path, reducing LCP.
         */}
        <link
          rel="preload"
          href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600&display=swap"
          as="style"
          fetchPriority="high"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Geist:wght@300;400;500;600&family=Geist+Mono:wght@400;500&family=Pacifico&display=swap"
        />
      </head>
      <body suppressHydrationWarning className="min-h-screen overflow-x-hidden bg-background text-foreground antialiased">
        <StoreProvider>
          <QueryProvider>
            <SessionRehydrator>
              <GuestSessionProvider>
                {children}
              </GuestSessionProvider>
            </SessionRehydrator>
          </QueryProvider>
          <ToastProvider />
        </StoreProvider>
      </body>
    </html>
  );
}
