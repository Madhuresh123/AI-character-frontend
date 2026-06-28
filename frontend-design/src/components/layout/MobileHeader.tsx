'use client';

import { Menu } from 'lucide-react';
import { useAppDispatch } from '@/store/hooks';
import { toggleSidebar } from '@/store/slices/uiSlice';

const C = {
  primary: "#ec4899",
  customBlack: "#131313",
};

/**
 * Mobile-only header bar — shows hamburger menu + brand name.
 * Hidden on desktop (md:hidden) since sidebar is always visible.
 * Matches the original Figma which has no desktop navbar.
 */
export function MobileHeader() {
  const dispatch = useAppDispatch();

  return (
    <header
      className="md:hidden flex items-center gap-3 px-4 py-3 border-b shrink-0"
      style={{ backgroundColor: C.customBlack, borderColor: 'rgba(255,255,255,0.08)' }}
    >
      <button
        onClick={() => dispatch(toggleSidebar())}
        className="p-1.5 rounded-lg transition-colors hover:bg-white/5 min-h-[44px] min-w-[44px] flex items-center justify-center"
        style={{ color: C.primary }}
        aria-label="Open navigation menu"
      >
        <Menu size={22} />
      </button>
      <span
        className="text-base font-semibold"
        style={{ fontFamily: "'DM Serif Display', serif", color: C.primary }}
      >
        Aether AI
      </span>
    </header>
  );
}
