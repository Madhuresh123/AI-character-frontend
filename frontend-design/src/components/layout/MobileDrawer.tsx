'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Users, History, UserCircle } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { toggleSidebar } from '@/store/slices/uiSlice';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/components/ui/utils';

const navItems = [
  { href: '/characters', label: 'Characters', icon: Users },
  { href: '/history', label: 'History', icon: History },
  { href: '/profile', label: 'Profile', icon: UserCircle },
] as const;

/**
 * MobileDrawer renders the sidebar navigation inside a Sheet (Radix Dialog)
 * for viewports below 768px. It opens from the left side and is dismissible by:
 * - Tapping outside the drawer (overlay click)
 * - Tapping the close (X) icon inside the Sheet
 * - Tapping the hamburger icon again (via toggling sidebarOpen in uiSlice)
 *
 * Swipe-to-close is handled natively by the Sheet's slide animation + overlay dismiss.
 *
 * Requirements: 14.1, 14.2
 */
export function MobileDrawer() {
  const dispatch = useAppDispatch();
  const sidebarOpen = useAppSelector((state) => state.ui.sidebarOpen);
  const pathname = usePathname();

  const handleOpenChange = (open: boolean) => {
    // Only dispatch when closing (Sheet calls this with false on overlay/X click)
    if (!open && sidebarOpen) {
      dispatch(toggleSidebar());
    }
    // When opening, the hamburger button dispatches toggleSidebar, so sidebarOpen
    // will be true — the Sheet opens reactively.
  };

  return (
    <Sheet open={sidebarOpen} onOpenChange={handleOpenChange}>
      <SheetContent
        side="left"
        className="w-[280px] max-w-[80vw] bg-card p-0 md:hidden"
        id="mobile-drawer"
        aria-label="Mobile navigation"
      >
        <SheetHeader className="border-b border-border px-5 py-4">
          <SheetTitle className="text-lg font-bold text-primary">
            Aether AI
          </SheetTitle>
        </SheetHeader>

        <nav className="flex flex-col gap-1 px-3 py-4" aria-label="Main navigation">
          {navItems.map(({ href, label, icon: Icon }) => {
            const isActive = pathname?.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => {
                  // Close drawer on navigation
                  if (sidebarOpen) {
                    dispatch(toggleSidebar());
                  }
                }}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium transition-colors',
                  'min-h-[44px] min-w-[44px]',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
                )}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </SheetContent>
    </Sheet>
  );
}

export default MobileDrawer;
