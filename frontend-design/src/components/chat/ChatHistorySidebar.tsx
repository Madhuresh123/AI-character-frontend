'use client';

import { useState, useEffect } from 'react';
import { Search, Plus, MoreVertical } from 'lucide-react';
import { useAppSelector } from '@/store/hooks';
import apiClient from '@/services/api-client';

const C = {
  primary: "#ec4899",
  headerColor: "#ffffff",
  paraColor: "#9ca3af",
  gradient: "linear-gradient(to right, #c084fc, #ec4899)",
  activeBg: "rgba(168,85,247,0.12)",
};

// Character color/emoji helpers
const CHARACTER_COLORS = [
  "#818cf8", "#fb923c", "#38bdf8", "#f87171", "#34d399",
  "#facc15", "#c084fc", "#f472b6", "#22d3ee", "#a78bfa",
];
const CHARACTER_EMOJIS = [
  "🌙", "👨‍🍳", "💻", "🚀", "🧘", "🎮", "🐱", "🎵", "🌍", "✍️",
];

function getColor(id: string): string {
  const hash = id.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return CHARACTER_COLORS[hash % CHARACTER_COLORS.length];
}
function getEmoji(id: string, name: string): string {
  const hash = (id + name).split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return CHARACTER_EMOJIS[hash % CHARACTER_EMOJIS.length];
}

interface ChatSession {
  session_id: string;
  character: {
    id: string;
    name: string;
    avatar_url: string | null;
  };
  last_message_preview: string | null;
  last_message_at: string | null;
  created_at: string;
}

interface ChatHistorySidebarProps {
  activeChatId?: string;
  onSelectChat?: (chatId: string) => void;
  onNewChat?: () => void;
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, { month: 'numeric', day: 'numeric', year: 'numeric' });
  } catch {
    return '';
  }
}

/**
 * Chat history sidebar — fetches real sessions from GET /api/chat/sessions?user_id={id}
 */
export function ChatHistorySidebar({ activeChatId, onSelectChat, onNewChat }: ChatHistorySidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'favorites' | 'all'>('all');
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const user = useAppSelector((state) => state.auth.user);

  // Fetch sessions on mount
  useEffect(() => {
    async function fetchSessions() {
      if (!user?.id) {
        setIsLoading(false);
        return;
      }

      try {
        const res = await apiClient.get('/chat/sessions', {
          params: { user_id: user.id },
        });
        const data = Array.isArray(res.data) ? res.data : res.data?.items || [];
        setSessions(data);
      } catch {
        // Silent — show empty state
      } finally {
        setIsLoading(false);
      }
    }

    fetchSessions();
  }, [user?.id]);

  const filteredSessions = sessions.filter((s) => {
    const q = searchQuery.toLowerCase();
    return !q || s.character.name.toLowerCase().includes(q) || (s.last_message_preview || '').toLowerCase().includes(q);
  });

  return (
    <div
      className="flex flex-col h-full border-r overflow-hidden"
      style={{
        width: '280px',
        backgroundColor: '#161622',
        borderColor: 'rgba(255,255,255,0.08)',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 shrink-0">
        <h2 className="text-lg font-semibold" style={{ color: C.headerColor }}>
          Messages
        </h2>
        <button
          onClick={onNewChat}
          className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-white/10"
          style={{ color: C.paraColor }}
          aria-label="New chat"
        >
          <Plus size={18} />
        </button>
      </div>

      {/* Search */}
      <div className="px-4 pb-3 shrink-0">
        <div
          className="relative flex items-center rounded-lg border"
          style={{ backgroundColor: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.08)' }}
        >
          <Search size={14} className="absolute left-3" style={{ color: C.paraColor }} />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search..."
            className="w-full bg-transparent pl-8 pr-3 py-2 text-sm focus:outline-none"
            style={{ color: C.headerColor }}
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex px-4 pb-3 gap-2 shrink-0">
        <button
          onClick={() => setActiveTab('favorites')}
          className="px-3 py-1.5 text-xs font-medium rounded-lg transition-colors"
          style={{
            backgroundColor: activeTab === 'favorites' ? 'rgba(255,255,255,0.1)' : 'transparent',
            color: activeTab === 'favorites' ? C.headerColor : C.paraColor,
            border: `1px solid ${activeTab === 'favorites' ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.08)'}`,
          }}
        >
          Favorites
        </button>
        <button
          onClick={() => setActiveTab('all')}
          className="px-3 py-1.5 text-xs font-medium rounded-lg transition-colors"
          style={{
            backgroundColor: activeTab === 'all' ? 'rgba(255,255,255,0.1)' : 'transparent',
            color: activeTab === 'all' ? C.headerColor : C.paraColor,
            border: `1px solid ${activeTab === 'all' ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.08)'}`,
          }}
        >
          All Chats
        </button>
      </div>

      {/* Chat list */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-xs" style={{ color: C.paraColor }}>
              {searchQuery ? 'No chats found' : 'No conversations yet'}
            </p>
          </div>
        ) : (
          filteredSessions.map((session) => {
            const isActive = session.session_id === activeChatId;
            const color = getColor(session.character.id);
            const emoji = getEmoji(session.character.id, session.character.name);

            return (
              <button
                key={session.session_id}
                onClick={() => {
                  // Store character info for the chat header
                  try {
                    localStorage.setItem(`chat_${session.session_id}_character`, JSON.stringify({
                      id: session.character.id,
                      name: session.character.name,
                    }));
                  } catch { /* silent */ }
                  onSelectChat?.(session.session_id);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/5 text-left"
                style={{
                  backgroundColor: isActive ? C.activeBg : 'transparent',
                }}
              >
                {/* Avatar */}
                <div className="relative shrink-0">
                  <div
                    className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center text-lg"
                    style={{
                      background: `radial-gradient(ellipse, ${color}55, #1a1a1a)`,
                      border: `1.5px solid ${color}44`,
                    }}
                  >
                    <img
                      src={`/AI characters profile picture/${session.character.name}.png`}
                      alt={session.character.name}
                      className="w-full h-full object-cover"
                      onError={(e) => { (e.currentTarget).style.display = 'none'; }}
                    />
                  </div>
                  {/* Online indicator */}
                  <div
                    className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2"
                    style={{ backgroundColor: '#4ade80', borderColor: '#161622' }}
                  />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium truncate" style={{ color: C.headerColor }}>
                      {session.character.name}
                    </span>
                    <span className="text-[10px] shrink-0" style={{ color: C.paraColor }}>
                      {formatDate(session.last_message_at || session.created_at)}
                    </span>
                  </div>
                  <p className="text-xs truncate mt-0.5" style={{ color: C.paraColor }}>
                    {session.last_message_preview || 'Start chatting...'}
                  </p>
                </div>

                {/* More menu */}
                <button
                  className="shrink-0 p-1 rounded hover:bg-white/10 transition-colors"
                  style={{ color: C.paraColor }}
                  onClick={(e) => { e.stopPropagation(); }}
                  aria-label="Chat options"
                >
                  <MoreVertical size={14} />
                </button>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
