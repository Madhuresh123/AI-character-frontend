'use client';

import { Menu, MessageSquare, Headphones, Grid3X3, CalendarDays } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { toggleSidebar } from '@/store/slices/uiSlice';
import { usePathname } from 'next/navigation';
import Link from 'next/link';

// Design tokens matching Figma
const C = {
  primary: "#ec4899",
  customBlack: "#131313",
  headerColor: "#ffffff",
  paraColor: "#9ca3af",
  gradient: "linear-gradient(to right, #c084fc, #ec4899)",
};

// Map pathnames to page titles
function getPageTitle(pathname: string | null): string {
  if (!pathname) return 'Explore';
  if (pathname.startsWith('/characters')) return 'Explore';
  if (pathname.startsWith('/history')) return 'Chat History';
  if (pathname.startsWith('/chat')) return 'Chat';
  if (pathname.startsWith('/profile')) return 'Profile';
  return 'Explore';
}

export interface NavbarProps {
  className?: string;
}

/**
 * Top navbar matching Figma exactly:
 * - Left: page title ("Explore") in white bold text
 * - Right: icon row (credits, calendar, chat, headphones, grid, user avatar)
 * - Dark background, thin border bottom
 * - No search bar (search is NOT in the figma navbar)
 */
export function Navbar({ className }: NavbarProps) {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const pathname = usePathname();
  const pageTitle = getPageTitle(pathname);

  return (
    <header
      className={`sticky top-0 z-40 flex items-center justify-between h-16 border-b px-4 lg:px-6 shrink-0 ${className ?? ''}`}
      style={{
        backgroundColor: C.customBlack,
        borderColor: 'rgba(255,255,255,0.08)',
      }}
      role="banner"
    >
      {/* Left: Mobile hamburger + Page title */}
      <div className="flex items-center gap-3">
        <button
          className="md:hidden p-1.5 rounded-lg transition-colors hover:bg-white/5 min-h-[44px] min-w-[44px] flex items-center justify-center"
          onClick={() => dispatch(toggleSidebar())}
          style={{ color: C.primary }}
          aria-label="Open navigation menu"
        >
          <Menu size={22} />
        </button>

        {/* Mobile brand */}
        <span
          className="md:hidden text-base font-semibold"
          style={{ fontFamily: "'DM Serif Display', serif", color: C.primary }}
        >
          Aether AI
        </span>

        {/* Desktop: page title */}
        <h1
          className="hidden md:block text-lg font-semibold"
          style={{ color: C.headerColor }}
        >
          {pageTitle}
        </h1>
      </div>

      {/* Right: icon row + user avatar */}
      <div className="flex items-center gap-1">
        {/* Credits badge */}
        <button
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors hover:bg-white/5"
          style={{ color: C.paraColor }}
          aria-label="Credits"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <rect x="2" y="6" width="20" height="12" rx="2" />
            <path d="M2 10h20" />
          </svg>
          <span className="text-xs font-mono">0</span>
        </button>

        {/* Calendar */}
        <button
          className="hidden sm:flex items-center justify-center w-9 h-9 rounded-lg transition-colors hover:bg-white/5"
          style={{ color: C.paraColor }}
          aria-label="Calendar"
        >
          <CalendarDays size={18} />
        </button>

        {/* Chat */}
        <button
          className="hidden sm:flex items-center justify-center w-9 h-9 rounded-lg transition-colors hover:bg-white/5"
          style={{ color: C.paraColor }}
          aria-label="Messages"
        >
          <MessageSquare size={18} />
        </button>

        {/* Headphones */}
        <button
          className="hidden sm:flex items-center justify-center w-9 h-9 rounded-lg transition-colors hover:bg-white/5"
          style={{ color: C.paraColor }}
          aria-label="Support"
        >
          <Headphones size={18} />
        </button>

        {/* Grid */}
        <button
          className="hidden sm:flex items-center justify-center w-9 h-9 rounded-lg transition-colors hover:bg-white/5"
          style={{ color: C.paraColor }}
          aria-label="Apps"
        >
          <Grid3X3 size={18} />
        </button>

        {/* User avatar */}
        {user ? (
          <Link
            href="/profile"
            className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white ml-2"
            style={{ background: C.gradient }}
            aria-label="Profile"
          >
            {user.name?.charAt(0).toUpperCase() || 'U'}
          </Link>
        ) : (
          <Link
            href="/login"
            className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white ml-2"
            style={{ backgroundColor: 'rgba(255,255,255,0.15)', border: '1.5px solid rgba(255,255,255,0.25)' }}
            aria-label="Sign in"
          >
            ?
          </Link>
        )}
      </div>
    </header>
  );
}

export default Navbar;
