'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Compass, MessageSquare, Users, User, Menu, Sparkles } from 'lucide-react';
import { useAppSelector } from '@/store/hooks';

// Design tokens matching original Figma
const C = {
  primary: "#ec4899",
  primaryHover: "#db2777",
  customBlack: "#131313",
  sideMenuActive: "#A855F733",
  headerColor: "#ffffff",
  paraColor: "#9ca3af",
  gradient: "linear-gradient(to right, #c084fc, #ec4899)",
};

const NAV_ITEMS = [
  { href: '/characters', label: 'Explore', icon: Compass },
  { href: '/history', label: 'Chat', icon: MessageSquare },
  { href: '/create', label: 'Create Characters', icon: Users },
  { href: '/profile', label: 'Profile', icon: User },
] as const;

export interface SidebarProps {
  className?: string;
}

/**
 * Sidebar matching the original Figma prototype:
 * - Collapsible with icon-only mode
 * - Gradient active indicators
 * - Premium tier card at bottom
 * - Aether AI branding
 */
export function Sidebar({ className }: SidebarProps) {
  const [open, setOpen] = useState(true);
  const pathname = usePathname();
  const user = useAppSelector((s) => s.auth.user);

  return (
    <aside
      className={`hidden md:flex md:flex-col shrink-0 border-r transition-all duration-300 overflow-hidden h-full ${className ?? ''}`}
      style={{
        width: open ? '180px' : '64px',
        backgroundColor: C.customBlack,
        borderColor: 'rgba(255,255,255,0.08)',
      }}
      aria-label="Main navigation"
    >
      {/* Logo row */}
      <div
        className="h-16 flex items-center shrink-0 border-b gap-3"
        style={{
          borderColor: 'rgba(255,255,255,0.08)',
          padding: open ? '0 20px' : '0 0',
          justifyContent: open ? 'flex-start' : 'center',
        }}
      >
        <button
          onClick={() => setOpen(!open)}
          className="shrink-0 flex items-center justify-center rounded-lg transition-colors hover:bg-white/5 min-h-[44px] min-w-[44px]"
          style={{ width: 36, height: 36 }}
          aria-label="Toggle sidebar"
        >
          <Menu size={20} style={{ color: C.primary }} />
        </button>
        {open && (
          <span
            className="text-base font-semibold whitespace-nowrap"
            style={{ fontFamily: "'DM Serif Display', serif", color: C.primary }}
          >
            Aether AI
          </span>
        )}
      </div>

      {/* Nav items */}
      <nav
        className="flex-1 overflow-y-auto space-y-1"
        style={{ padding: open ? '20px 12px' : '20px 8px' }}
      >
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || (href === '/characters' && pathname?.startsWith('/chat'));

          if (!open) {
            // Icon-only collapsed state
            return (
              <Link
                key={label}
                href={href}
                title={label}
                className="w-full flex items-center justify-center rounded-xl transition-all duration-150 mb-1 min-h-[44px]"
                style={{
                  height: 48,
                  background: isActive ? C.sideMenuActive : 'transparent',
                  border: isActive ? `1.5px solid ${C.primary}` : '1.5px solid transparent',
                }}
                aria-current={isActive ? 'page' : undefined}
              >
                <div
                  className="flex items-center justify-center rounded-lg"
                  style={{
                    width: 36,
                    height: 36,
                    background: isActive ? C.gradient : 'transparent',
                  }}
                >
                  <Icon
                    size={18}
                    style={{ color: isActive ? '#fff' : C.paraColor }}
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          }

          // Expanded state
          return (
            <Link
              key={label}
              href={href}
              className="w-full flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-150 min-h-[44px]"
              style={{
                padding: '10px 12px',
                background: isActive ? C.sideMenuActive : 'transparent',
                border: isActive ? `1.5px solid ${C.primary}` : '1.5px solid transparent',
                color: isActive ? C.primary : C.paraColor,
              }}
              aria-current={isActive ? 'page' : undefined}
            >
              <div
                className="shrink-0 flex items-center justify-center rounded-lg"
                style={{
                  width: 32,
                  height: 32,
                  background: isActive ? C.gradient : 'transparent',
                }}
              >
                <Icon size={16} style={{ color: isActive ? '#fff' : C.paraColor }} aria-hidden="true" />
              </div>
              <span className="whitespace-nowrap" style={{ color: isActive ? C.primary : C.paraColor }}>
                {label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Premium Tier card (expanded only) */}
      {open && (
        <div className="px-3 pb-3 shrink-0">
          <div
            className="rounded-xl p-4 flex flex-col items-center gap-2 border"
            style={{ backgroundColor: '#1a1a1a', borderColor: 'rgba(255,255,255,0.08)' }}
          >
            <Sparkles size={22} style={{ color: '#c084fc' }} />
            <div className="text-center">
              <p className="text-sm font-semibold" style={{ color: C.headerColor }}>Premium Tier</p>
              <p className="text-xs" style={{ color: C.paraColor }}>
                {user ? user.name : 'Aether User'}
              </p>
            </div>
            <button
              className="w-full mt-1 py-2 text-white text-sm font-semibold rounded-full transition-opacity hover:opacity-90"
              style={{ background: C.gradient }}
            >
              Upgrade
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}

export default Sidebar;
