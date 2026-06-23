'use client';

import { LogOut, User, Menu } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { toggleSidebar } from '@/store/slices/uiSlice';
import { CreditBadge } from '@/components/credits/CreditBadge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/components/ui/utils';

export interface NavbarProps {
  className?: string;
}

/**
 * Top navigation bar displaying:
 * - Hamburger menu (mobile only, <768px)
 * - App name "Aether AI"
 * - CreditBadge
 * - User dropdown menu with logout
 *
 * Requirements: 14.1, 14.2
 */
export function Navbar({ className }: NavbarProps) {
  const dispatch = useAppDispatch();
  const { user, isGuest, isAuthenticated, isLoggingOut, logout } = useAuth();
  const sidebarOpen = useAppSelector((state) => state.ui.sidebarOpen);

  const displayName = user?.name ?? (isGuest ? 'Guest' : 'User');

  return (
    <header
      className={cn(
        'sticky top-0 z-40 flex items-center justify-between',
        'h-14 border-b border-border bg-background/95 backdrop-blur-sm px-4',
        className
      )}
      role="banner"
    >
      {/* Left section: hamburger + app name */}
      <div className="flex items-center gap-3">
        {/* Hamburger toggle — visible only on mobile (<768px) */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden min-h-[44px] min-w-[44px]"
          onClick={() => dispatch(toggleSidebar())}
          aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={sidebarOpen}
          aria-controls="mobile-drawer"
        >
          <Menu className="size-5" aria-hidden="true" />
        </Button>

        {/* App name — hidden on very small screens to save space */}
        <span className="text-base font-bold text-primary sm:text-lg">
          Aether AI
        </span>
      </div>

      {/* Right section: credits + user menu */}
      <div className="flex items-center gap-3">
        <CreditBadge />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="min-h-[44px] min-w-[44px] rounded-full"
              aria-label="User menu"
            >
              <User className="size-5" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{displayName}</p>
                {user?.email && (
                  <p className="text-xs text-muted-foreground truncate">
                    {user.email}
                  </p>
                )}
                {isGuest && (
                  <p className="text-xs text-muted-foreground">Guest session</p>
                )}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />

            {isAuthenticated && (
              <DropdownMenuItem
                onClick={logout}
                disabled={isLoggingOut}
                variant="destructive"
                className="min-h-[44px] cursor-pointer"
              >
                <LogOut className="size-4" aria-hidden="true" />
                <span>{isLoggingOut ? 'Logging out...' : 'Log out'}</span>
              </DropdownMenuItem>
            )}

            {!isAuthenticated && isGuest && (
              <DropdownMenuItem asChild className="min-h-[44px] cursor-pointer">
                <a href="/login">Sign in</a>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

export default Navbar;
