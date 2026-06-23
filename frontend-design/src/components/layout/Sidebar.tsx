'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Users, History, UserCircle } from 'lucide-react';
import { cn } from '@/components/ui/utils';

export interface SidebarProps {
  className?: string;
}

const navItems = [
  { href: '/characters', label: 'Characters', icon: Users },
  { href: '/history', label: 'History', icon: History },
  { href: '/profile', label: 'Profile', icon: UserCircle },
] as const;

/**
 * Sidebar navigation with links to Characters, History, and Profile.
 * Visible on viewports >= 768px. Hides below that breakpoint.
 *
 * Requirements: 14.1, 14.2
 */
export function Sidebar({ className }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        'hidden md:flex md:flex-col md:w-60 md:shrink-0',
        'h-screen sticky top-0 border-r border-border bg-card',
        className
      )}
      aria-label="Main navigation"
    >
      {/* App brand */}
      <div className="flex items-center gap-2 px-5 py-5">
        <span className="text-lg font-bold text-primary">Aether AI</span>
      </div>

      {/* Navigation links */}
      <nav className="flex flex-col gap-1 px-3 py-2 flex-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = pathname?.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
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
    </aside>
  );
}

export default Sidebar;
