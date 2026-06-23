export interface ChatSession {
  id: string;
  user_id: string;
  guest_id: string;
  character_id: string;
  last_message_preview: string;
  last_message_at: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  session_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface CreateSessionRequest {
  character_id: string;
  user_id?: string;
  guest_id?: string;
}

export interface SendMessageRequest {
  content: string;
  user_id: string;
}

export interface AIMessageResponse {
  message_id: string;
  content: string;
  created_at: string;
  /** Server-authoritative remaining credits returned with each message response */
  remaining_credits?: number;
}
