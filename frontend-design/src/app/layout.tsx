import type { Metadata } from 'next';
import { StoreProvider } from '@/store/provider';
import { QueryProvider } from '@/queries/QueryProvider';
import SessionRehydrator from '@/components/auth/SessionRehydrator';
import GuestSessionProvider from '@/components/auth/GuestSessionProvider';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: process.env.NEXT_PUBLIC_APP_NAME || 'Aether AI',
  description: 'AI Character Chat Platform — browse virtual AI characters and engage in conversations.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen overflow-x-hidden bg-background text-foreground antialiased">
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
