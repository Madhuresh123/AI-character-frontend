'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { toggleSidebar } from '@/store/slices/uiSlice';
import apiClient from '@/services/api-client';

// Design tokens matching Figma
const C = {
  primary: "#ec4899",
  customBlack: "#131313",
  headerColor: "#ffffff",
  paraColor: "#9ca3af",
  gradient: "linear-gradient(to right, #c084fc, #ec4899)",
};

const GRID_ITEMS = [
  { href: '/characters', label: 'Home', icon: '🏠' },
  { href: '/characters', label: 'Browse', icon: '🧭' },
  { href: '/characters', label: 'Store', icon: '🛍️' },
  { href: '/characters', label: 'Custom', icon: '✨' },
  { href: '/profile', label: 'Profile', icon: '👤' },
  { href: '/history', label: 'Chat', icon: '💬' },
] as const;

/**
 * MobileDrawer matching the original Figma prototype:
 * - Slides from top as a rounded-bottom overlay
 * - Grid of nav items with emoji icons
 * - Join Free button
 * - Dismissible by tap outside or X button
 */
export function MobileDrawer() {
  const dispatch = useAppDispatch();
  const sidebarOpen = useAppSelector((state) => state.ui.sidebarOpen);
  const user = useAppSelector((state) => state.auth.user);
  const pathname = usePathname();
  const [chatHref, setChatHref] = useState('/history');

  useEffect(() => {
    if (!sidebarOpen) return;

    // 1. Try reading from localStorage
    const lastChatId = localStorage.getItem('last_chat_id');
    if (lastChatId) {
      setChatHref(`/chat/${lastChatId}`);
      return;
    }

    // 2. Fetch from API if logged in
    async function fetchLastChat() {
      if (user?.id) {
        try {
          const res = await apiClient.get('/chat/sessions', {
            params: { user_id: user.id },
          });
          const data = Array.isArray(res.data) ? res.data : res.data?.items || [];
          if (data.length > 0) {
            const mostRecent = data[0];
            const chatId = mostRecent.session_id || mostRecent.id;
            if (chatId) {
              setChatHref(`/chat/${chatId}`);
              localStorage.setItem('last_chat_id', chatId);
            }
          }
        } catch {
          // Keep default /history
        }
      }
    }
    fetchLastChat();
  }, [user?.id, pathname, sidebarOpen]);

  if (!sidebarOpen) return null;

  const close = () => dispatch(toggleSidebar());

  return (
    <div
      className="fixed inset-0 z-50 md:hidden"
      style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
      onClick={close}
      id="mobile-drawer"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation"
    >
      {/* Drawer panel */}
      <div
        className="absolute top-0 left-0 right-0 rounded-b-3xl p-5 flex flex-col gap-5"
        style={{ backgroundColor: C.customBlack, border: '1px solid rgba(255,255,255,0.08)', borderTop: 'none' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer header */}
        <div className="flex items-center gap-3">
          <button
            onClick={close}
            className="p-1.5 rounded-lg hover:bg-white/5 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            style={{ color: C.primary }}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
          <span
            className="text-2xl flex-1"
            style={{ fontFamily: "'DM Serif Display', serif", color: C.primary }}
          >
            Aether AI
          </span>
          <Link
            href="/register"
            onClick={close}
            className="px-5 py-2 rounded-full text-sm font-semibold text-white hover:opacity-90 transition-opacity min-h-[44px] flex items-center"
            style={{ background: C.gradient }}
          >
            Join Free
          </Link>
        </div>

        {/* Nav grid */}
        <div className="grid grid-cols-3 gap-3">
          {GRID_ITEMS.map((item, i) => {
            const targetHref = item.label === 'Chat' ? chatHref : item.href;
            const isActive =
              item.label === 'Chat'
                ? pathname === '/history' || pathname?.startsWith('/chat')
                : item.label === 'Browse' || item.label === 'Home'
                ? pathname === '/characters' || pathname === '/'
                : pathname === item.href;
            return (
              <Link
                key={i}
                href={targetHref}
                onClick={close}
                className="flex flex-col items-center gap-2 py-4 rounded-2xl transition-colors hover:bg-white/5 min-h-[44px]"
                style={{
                  backgroundColor: isActive ? 'rgba(168,85,247,0.15)' : '#1e1e1e',
                  border: `1px solid ${isActive ? 'rgba(168,85,247,0.3)' : 'rgba(255,255,255,0.07)'}`,
                }}
              >
                <span className="text-2xl">{item.icon}</span>
                <span
                  className="text-xs font-medium"
                  style={{ color: isActive ? C.primary : C.paraColor }}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>

        {/* Login/Signup row */}
        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/login"
            onClick={close}
            className="flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-semibold border transition-colors hover:bg-white/5 min-h-[44px]"
            style={{ borderColor: 'rgba(255,255,255,0.15)', color: C.headerColor }}
          >
            Log In
          </Link>
          <Link
            href="/register"
            onClick={close}
            className="flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-semibold text-white hover:opacity-90 transition-opacity min-h-[44px]"
            style={{ background: C.gradient }}
          >
            Sign Up
          </Link>
        </div>
      </div>
    </div>
  );
}

export default MobileDrawer;
