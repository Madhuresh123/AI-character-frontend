export type SliceStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  tier: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: 'bearer';
}

export interface RegisterResponse {
  id: string;
  name: string;
  email: string;
  tier: string;
  created_at: string;
}

export interface GuestResponse {
  guest_id: string;
}

export interface UpgradeResponse {
  access_token: string;
  token_type: 'bearer';
  user: UserProfile & { created_at: string };
}

export interface AuthState {
  accessToken: string | null;
  user: UserProfile | null;
  isGuest: boolean;
  guestId: string | null;
  creditExhausted: boolean;
  status: SliceStatus;
  error: string | null;
}
