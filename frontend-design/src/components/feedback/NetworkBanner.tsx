'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { WifiOff } from 'lucide-react';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';

/**
 * Displays a persistent banner at the top of the viewport when the network
 * is offline. Auto-dismisses within 3 seconds after reconnection.
 */
export function NetworkBanner() {
  const isOnline = useNetworkStatus();
  const [visible, setVisible] = useState(!isOnline);

  useEffect(() => {
    if (!isOnline) {
      // Show banner immediately when offline
      setVisible(true);
    } else if (visible) {
      // Auto-dismiss within 3 seconds after reconnection
      const timeout = setTimeout(() => {
        setVisible(false);
      }, 3000);
      return () => clearTimeout(timeout);
    }
  }, [isOnline, visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="alert"
          aria-live="assertive"
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -60, opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className="fixed top-0 left-0 right-0 z-[9999] flex items-center justify-center gap-2 bg-red-600 px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {isOnline
              ? 'Connection restored.'
              : 'No internet connection. Please check your network.'}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
