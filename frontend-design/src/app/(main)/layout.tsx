import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { Sidebar } from '@/components/layout/Sidebar';
import { Navbar } from '@/components/layout/Navbar';

/**
 * Dynamically import non-critical components to reduce initial JS bundle size.
 * MobileDrawer: only needed on mobile viewports (<768px) — code-split for INP.
 * LoadingBar: enhances UX but not critical for first render.
 * Using dynamic() creates separate chunks that load asynchronously,
 * keeping the main bundle smaller and reducing time to interactive.
 */
const MobileDrawer = dynamic(
  () => import('@/components/layout/MobileDrawer').then((mod) => mod.MobileDrawer),
  { loading: () => null }
);

const LoadingBar = dynamic(
  () => import('@/components/layout/LoadingBar').then((mod) => mod.LoadingBar),
  { loading: () => null }
);

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen overflow-hidden">
      {/* Global loading indicator for route transitions (deferred) */}
      <Suspense fallback={null}>
        <LoadingBar />
      </Suspense>

      {/* Desktop sidebar — fixed, never scrolls */}
      <Sidebar />

      {/* Mobile drawer — only renders at <768px (code-split) */}
      <MobileDrawer />

      {/* Main content area — this is the only scrollable section */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <Navbar />
        <main className="flex-1 overflow-y-auto overflow-x-hidden" style={{ backgroundColor: '#131313' }}>
          {children}
        </main>
      </div>
    </div>
  );
}
