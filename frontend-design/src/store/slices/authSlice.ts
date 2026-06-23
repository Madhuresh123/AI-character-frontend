import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { AuthState, UserProfile, SliceStatus } from '@/types/auth.types';

const initialState: AuthState = {
  accessToken: null,
  user: null,
  isGuest: false,
  guestId: null,
  creditExhausted: false,
  status: 'idle',
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser(
      state,
      action: PayloadAction<{ user: UserProfile; accessToken: string }>
    ) {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.status = 'succeeded';
      state.error = null;
    },
    setGuest(state, action: PayloadAction<{ guestId: string }>) {
      state.isGuest = true;
      state.guestId = action.payload.guestId;
      state.status = 'succeeded';
    },
    clearAuth() {
      return initialState;
    },
    setAuthStatus(state, action: PayloadAction<SliceStatus>) {
      state.status = action.payload;
    },
    setAuthError(state, action: PayloadAction<string>) {
      state.error = action.payload;
      state.status = 'failed';
    },
    setCreditExhausted(state, action: PayloadAction<boolean>) {
      state.creditExhausted = action.payload;
    },
  },
});

export const {
  setUser,
  setGuest,
  clearAuth,
  setAuthStatus,
  setAuthError,
  setCreditExhausted,
} = authSlice.actions;

export default authSlice.reducer;
