import { Suspense } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { MobileDrawer } from '@/components/layout/MobileDrawer';
import { LoadingBar } from '@/components/layout/LoadingBar';

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen overflow-x-hidden">
      {/* Global loading indicator for route transitions */}
      <Suspense fallback={null}>
        <LoadingBar />
      </Suspense>

      {/* Desktop sidebar — hidden below 768px */}
      <Sidebar />

      {/* Mobile drawer — only renders at <768px */}
      <MobileDrawer />

      {/* Main content area */}
      <div className="flex flex-1 flex-col transition-all duration-100">
        <Navbar />
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6 transition-all duration-100">
          {children}
        </main>
      </div>
    </div>
  );
}
