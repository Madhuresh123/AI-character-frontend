import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface UiState {
  sidebarOpen: boolean;
  globalLoading: boolean;
  networkOnline: boolean;
  theme: 'dark' | 'light';
}

const initialState: UiState = {
  sidebarOpen: false,
  globalLoading: false,
  networkOnline: true,
  theme: 'dark',
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar(state) {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setGlobalLoading(state, action: PayloadAction<boolean>) {
      state.globalLoading = action.payload;
    },
    setNetworkStatus(state, action: PayloadAction<boolean>) {
      state.networkOnline = action.payload;
    },
    setTheme(state, action: PayloadAction<'dark' | 'light'>) {
      state.theme = action.payload;
    },
  },
});

export const { toggleSidebar, setGlobalLoading, setNetworkStatus, setTheme } = uiSlice.actions;
export default uiSlice.reducer;
