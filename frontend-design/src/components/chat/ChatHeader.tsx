'use client';

const C = {
  primary: "#ec4899",
  headerColor: "#ffffff",
  paraColor: "#9ca3af",
  gradient: "linear-gradient(to right, #c084fc, #ec4899)",
};

// Character color/emoji helpers (same logic as CharacterCard)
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

interface ChatHeaderProps {
  characterId: string;
  characterName: string;
  characterDescription?: string;
}

/**
 * Chat header showing the AI character info at the top of the chat view.
 * Matches the Figma design with character avatar, name, and description.
 */
export function ChatHeader({ characterId, characterName, characterDescription }: ChatHeaderProps) {
  const color = getColor(characterId);
  const emoji = getEmoji(characterId, characterName);

  return (
    <div
      className="flex items-center gap-3 px-4 lg:px-6 py-3 border-b shrink-0"
      style={{ borderColor: 'rgba(255,255,255,0.08)', backgroundColor: '#131313' }}
    >
      {/* Character avatar */}
      <div
        className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center text-xl shrink-0"
        style={{
          background: `radial-gradient(ellipse, ${color}55, #1a1a1a)`,
          border: `1.5px solid ${color}44`,
        }}
      >
        <img
          src={`/AI characters profile picture/${characterName}.png`}
          alt={characterName}
          className="w-full h-full object-cover"
          onError={(e) => { (e.currentTarget).style.display = 'none'; }}
        />
      </div>

      {/* Character info */}
      <div className="flex-1 min-w-0">
        <h2 className="text-sm font-semibold truncate" style={{ color: C.headerColor }}>
          {characterName}
        </h2>
        {characterDescription && (
          <p className="text-[11px] truncate" style={{ color: C.paraColor }}>
            {characterDescription}
          </p>
        )}
      </div>

      {/* Online status indicator */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
        <span className="text-[10px] font-medium" style={{ color: '#4ade80' }}>Online</span>
      </div>
    </div>
  );
}
