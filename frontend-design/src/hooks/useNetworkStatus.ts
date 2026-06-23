'use client';

import { useEffect, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setNetworkStatus } from '@/store/slices/uiSlice';

/**
 * Hook that monitors browser network status via navigator.onLine and
 * online/offline window events. Dispatches status changes to the Redux
 * uiSlice and returns the current online status.
 */
export function useNetworkStatus(): boolean {
  const dispatch = useAppDispatch();
  const networkOnline = useAppSelector((state) => state.ui.networkOnline);

  const handleOnline = useCallback(() => {
    dispatch(setNetworkStatus(true));
  }, [dispatch]);

  const handleOffline = useCallback(() => {
    dispatch(setNetworkStatus(false));
  }, [dispatch]);

  useEffect(() => {
    // Sync initial status on mount
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    dispatch(setNetworkStatus(isOnline));

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [dispatch, handleOnline, handleOffline]);

  return networkOnline;
}
