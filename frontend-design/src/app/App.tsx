import { useState, useRef, useEffect } from "react";
import {
  Search,
  Compass,
  BookOpen,
  Code2,
  ImageIcon,
  Mic,
  Video,
  BarChart3,
  MessageSquare,
  Layers,
  Star,
  Bookmark,
  TrendingUp,
  ChevronRight,
  Zap,
  Filter,
  X,
  ArrowUpRight,
  Menu,
  Users,
  User,
  Sparkles,
  UserCircle,
  Settings,
  HeadphonesIcon,
  LogOut,
  ShoppingCart,
} from "lucide-react";

// ─── Design tokens ────────────────────────────────────────────────────────────
const C = {
  primary: "#ec4899",
  primaryHover: "#db2777",
  customBlack: "#131313",
  bodyColor: "#3a3939",
  sideMenuActive: "#A855F733",
  headerColor: "#ffffff",
  paraColor: "#9ca3af",
  gradient: "linear-gradient(to right, #c084fc, #ec4899)",
};

// ─── Data ─────────────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { id: "explore",    label: "Explore",           icon: Compass },
  { id: "chat",       label: "Chat",              icon: MessageSquare },
  { id: "characters", label: "Create Characters", icon: Users },
  { id: "profile",    label: "Profile",           icon: User },
];

const CATEGORIES = [
  { id: "all",          label: "All Tools",     icon: Layers,   count: 248 },
  { id: "writing",      label: "Writing",       icon: BookOpen, count: 42 },
  { id: "coding",       label: "Coding",        icon: Code2,    count: 38 },
  { id: "image",        label: "Image & Art",   icon: ImageIcon,count: 55 },
  { id: "audio",        label: "Audio & Voice", icon: Mic,      count: 21 },
  { id: "video",        label: "Video",         icon: Video,    count: 29 },
  { id: "analytics",    label: "Analytics",     icon: BarChart3,count: 18 },
  { id: "productivity", label: "Productivity",  icon: Zap,      count: 14 },
];

const SORT_OPTIONS = ["Trending", "Newest", "Most Saved", "Top Rated"];

const TOOLS = [
  { id:1,  name:"Midjourney",   tagline:"AI art generation from text prompts",        category:"image",        tags:["Image","Art"],          stars:4.9, saves:18400, trending:true,  featured:true,  color:"#a855f7", icon:"MJ", description:"Create stunning, photorealistic and artistic images from natural language descriptions. Industry-leading quality with v6 model.",                                    url:"midjourney.com",  new:false },
  { id:2,  name:"Cursor",       tagline:"AI-first code editor built on VS Code",      category:"coding",       tags:["Coding","Dev Tools"],   stars:4.8, saves:14200, trending:true,  featured:false, color:"#0ea5e9", icon:"CU", description:"The IDE that lets you write, edit, and discuss code with an AI that understands your entire codebase. GPT-4 and Claude built in.",                          url:"cursor.sh",       new:false },
  { id:3,  name:"ElevenLabs",   tagline:"Hyper-realistic AI voice synthesis",         category:"audio",        tags:["Audio","Voice"],        stars:4.7, saves:9800,  trending:false, featured:false, color:"#f59e0b", icon:"EL", description:"Clone any voice in seconds or choose from 900+ AI voices. Supports 29 languages with emotional nuance and studio-quality output.",                           url:"elevenlabs.io",   new:false },
  { id:4,  name:"Runway",       tagline:"AI video generation & creative suite",       category:"video",        tags:["Video","Creative"],     stars:4.6, saves:11300, trending:true,  featured:false, color:"#ec4899", icon:"RW", description:"Gen-3 Alpha produces cinematic video from text or images. Used by professional filmmakers and studios worldwide.",                                         url:"runwayml.com",    new:false },
  { id:5,  name:"Perplexity",   tagline:"AI-powered answer engine with sources",      category:"chat",         tags:["Search","Research"],    stars:4.7, saves:15600, trending:false, featured:false, color:"#10b981", icon:"PX", description:"Ask anything and get concise, sourced answers in real-time. Combines LLM reasoning with live web search for accurate responses.",                           url:"perplexity.ai",   new:false },
  { id:6,  name:"Notion AI",    tagline:"AI writing assistant inside Notion",         category:"writing",      tags:["Writing","Productivity"],stars:4.5,saves:8700,  trending:false, featured:false, color:"#6366f1", icon:"NA", description:"Summarize notes, draft content, brainstorm ideas, and translate text without leaving your workspace.",                                                   url:"notion.so",       new:false },
  { id:7,  name:"Suno",         tagline:"Create full songs from text in seconds",     category:"audio",        tags:["Music","Audio"],        stars:4.8, saves:12100, trending:true,  featured:false, color:"#f97316", icon:"SU", description:"Generate complete songs with vocals, instruments, and lyrics from a simple text prompt. Covers every genre.",                                            url:"suno.ai",         new:true  },
  { id:8,  name:"v0 by Vercel", tagline:"Generate UI components with AI",             category:"coding",       tags:["Coding","UI"],          stars:4.6, saves:7900,  trending:true,  featured:false, color:"#e2e8f0", icon:"v0", description:"Describe any UI and get production-ready React + Tailwind code instantly. Iterative design with natural language.",                                     url:"v0.dev",          new:true  },
  { id:9,  name:"Lovable",      tagline:"Build full-stack apps by chatting",          category:"coding",       tags:["Coding","No-Code"],     stars:4.5, saves:6200,  trending:false, featured:false, color:"#e879f9", icon:"LV", description:"Describe your app idea and Lovable builds a working full-stack application with React, Supabase, and Tailwind.",                                       url:"lovable.dev",     new:true  },
  { id:10, name:"HeyGen",       tagline:"AI video avatars for any use case",          category:"video",        tags:["Video","Avatar"],       stars:4.4, saves:5400,  trending:false, featured:false, color:"#06b6d4", icon:"HG", description:"Create professional spokesperson videos with photorealistic avatars. Translate to 175+ languages with lip-sync.",                                        url:"heygen.com",      new:false },
  { id:11, name:"Jasper AI",    tagline:"Marketing copy & content at scale",          category:"writing",      tags:["Writing","Marketing"],  stars:4.3, saves:4800,  trending:false, featured:false, color:"#84cc16", icon:"JA", description:"Generate on-brand marketing copy, blog posts, social content, and ad creatives with brand voice training.",                                              url:"jasper.ai",       new:false },
  { id:12, name:"Descript",     tagline:"Edit audio & video like a document",         category:"video",        tags:["Video","Podcast"],      stars:4.5, saves:7100,  trending:false, featured:false, color:"#3b82f6", icon:"DE", description:"Transcribe, edit, and publish podcasts and videos by editing text. Overdub replaces your voice with AI.",                                              url:"descript.com",    new:false },
];

const FEATURED = TOOLS[0];

// ─── Characters data ──────────────────────────────────────────────────────────
const CHARACTERS = [
  { id:"c1",  name:"Luna",               role:"Astronomer",    tags:["Cosmos","Curious"],      color:"#818cf8", emoji:"🌙", description:"A wise astronomer who loves discussing the cosmos, constellations, and the mysteries of deep space.", chats:14200, likes:9800  },
  { id:"c2",  name:"Chef Marco",         role:"Chef",          tags:["Italian","Recipes"],     color:"#fb923c", emoji:"👨‍🍳", description:"An enthusiastic Italian chef sharing recipes and stories from his family kitchen in Tuscany.",        chats:8400,  likes:6200  },
  { id:"c3",  name:"Dr. Ada",            role:"Tech Mentor",   tags:["Coding","Science"],      color:"#38bdf8", emoji:"💻", description:"A brilliant computer scientist who explains programming concepts and software engineering practices.",  chats:11300, likes:7100  },
  { id:"c4",  name:"Captain Rex",        role:"Space Explorer",tags:["Adventure","Wisdom"],    color:"#f87171", emoji:"🚀", description:"A seasoned starship captain who tells tales of intergalactic adventures and shares life wisdom.",        chats:9600,  likes:5400  },
  { id:"c5",  name:"Sage",               role:"Mindfulness",   tags:["Calm","Wellness"],       color:"#34d399", emoji:"🧘", description:"A calm mindfulness guide who helps with stress relief, breathing exercises, and inner peace.",           chats:13100, likes:10200 },
  { id:"c6",  name:"Pixel",              role:"Gamer",         tags:["Retro","Gaming"],        color:"#facc15", emoji:"🎮", description:"A hyperactive retro gaming enthusiast who knows everything about classic and modern video games.",         chats:7800,  likes:4900  },
  { id:"c7",  name:"Prof. Whiskers",     role:"Historian",     tags:["History","Witty"],       color:"#c084fc", emoji:"🐱", description:"A sophisticated cat professor who teaches history with dry wit and a feline perspective on civilization.", chats:6200,  likes:3800  },
  { id:"c8",  name:"Harmony",            role:"Music Teacher", tags:["Music","Creative"],      color:"#f472b6", emoji:"🎵", description:"A warm music theory teacher helping with composition, chord progressions, and lyric writing.",            chats:9900,  likes:7300  },
  { id:"c9",  name:"Atlas",              role:"World Traveler",tags:["Travel","Culture"],      color:"#22d3ee", emoji:"🌍", description:"A world traveler and cultural guide who shares stories from every continent and plans dream trips.",       chats:10500, likes:8100  },
  { id:"c10", name:"Nova",               role:"Sci-Fi Writer", tags:["Sci-Fi","Stories"],      color:"#a78bfa", emoji:"✍️", description:"A witty sci-fi writer who helps brainstorm story ideas, build worlds, and develop complex characters.",    chats:8700,  likes:5600  },
  { id:"c11", name:"Coach Blaze",        role:"Fitness Coach", tags:["Fitness","Motivation"],  color:"#fb7185", emoji:"💪", description:"A motivational fitness coach who designs workouts, explains nutrition, and keeps you fired up.",          chats:12400, likes:9100  },
  { id:"c12", name:"Ember",              role:"Dungeon Master",tags:["Fantasy","RPG"],         color:"#f97316", emoji:"🐉", description:"A fantasy storyteller and dungeon master who creates immersive adventures and narrates epic quests.",      chats:7100,  likes:4400  },
  { id:"c13", name:"Dr. Freya",          role:"Botanist",      tags:["Nature","Plants"],       color:"#4ade80", emoji:"🌿", description:"A friendly botanist sharing plant care tips, explaining ecosystems, and identifying flowers and trees.",   chats:5900,  likes:3600  },
];

// ─── Character Card ───────────────────────────────────────────────────────────
function CharacterCard({
  char,
  saved,
  onSave,
  onClick,
}: {
  char: (typeof CHARACTERS)[0];
  saved: boolean;
  onSave: (id: string) => void;
  onClick: () => void;
}) {
  return (
    <div
      className="group relative flex flex-col rounded-2xl overflow-hidden cursor-pointer transition-all duration-200 border"
      style={{ backgroundColor: "#1a1a1a", borderColor: "rgba(255,255,255,0.07)" }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = char.color + "66")}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)")}
      onClick={onClick}
    >
      {/* Cover */}
      <div className="relative w-full" style={{ aspectRatio: "3/4" }}>
        {/* Gradient bg */}
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse at 60% 25%, ${char.color}55 0%, ${char.color}11 55%, #0d0d0d 100%)`,
            backgroundColor: "#111",
          }}
        />
        {/* Mesh grid */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `repeating-linear-gradient(0deg,transparent,transparent 28px,${char.color}33 28px,${char.color}33 29px),repeating-linear-gradient(90deg,transparent,transparent 28px,${char.color}33 28px,${char.color}33 29px)`,
          }}
        />
        {/* Big faded emoji */}
        <div className="absolute inset-0 flex items-center justify-center select-none pointer-events-none">
          <span style={{ fontSize: 90, opacity: 0.12, lineHeight: 1 }}>{char.emoji}</span>
        </div>
        {/* Centered emoji pill */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-lg"
            style={{ backgroundColor: char.color + "28", border: `1.5px solid ${char.color}55` }}
          >
            {char.emoji}
          </div>
        </div>
        {/* Role badge */}
        <span
          className="absolute top-2.5 left-2.5 text-[9px] font-bold tracking-widest uppercase px-2 py-0.5 rounded-full"
          style={{ backgroundColor: char.color + "28", color: char.color, border: `1px solid ${char.color}44` }}
        >
          {char.role}
        </span>
        {/* Save button */}
        <button
          onClick={(e) => { e.stopPropagation(); onSave(char.id); }}
          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full flex items-center justify-center transition-all"
          style={{
            backgroundColor: saved ? "rgba(236,72,153,0.25)" : "rgba(0,0,0,0.45)",
            backdropFilter: "blur(4px)",
            color: saved ? C.primary : "#fff",
            border: saved ? `1px solid ${C.primary}55` : "1px solid rgba(255,255,255,0.15)",
          }}
        >
          <Bookmark size={12} fill={saved ? "currentColor" : "none"} />
        </button>
        {/* Bottom fade */}
        <div
          className="absolute bottom-0 left-0 right-0"
          style={{ height: "55%", background: "linear-gradient(to top, #1a1a1a 0%, transparent 100%)" }}
        />
        {/* Name overlay */}
        <div className="absolute bottom-0 left-0 right-0 px-3 pb-2.5">
          <p className="text-sm font-bold leading-tight" style={{ color: C.headerColor }}>{char.name}</p>
          <p className="text-[10px] mt-0.5 truncate" style={{ color: C.paraColor }}>{char.role}</p>
        </div>
      </div>

      {/* Content */}
      <div className="px-3 pt-2.5 pb-3 flex flex-col gap-2">
        <p className="text-[11px] leading-relaxed line-clamp-2" style={{ color: C.paraColor }}>
          {char.description}
        </p>
        {/* Tags */}
        <div className="flex flex-wrap gap-1">
          {char.tags.map((tag, i) => (
            <span
              key={tag}
              className="text-[10px] font-medium px-2 py-0.5 rounded-full"
              style={
                i === 0
                  ? { backgroundColor: char.color + "22", color: char.color, border: `1px solid ${char.color}44` }
                  : { background: "rgba(236,72,153,0.12)", color: C.primary, border: "1px solid rgba(236,72,153,0.25)" }
              }
            >
              {tag}
            </span>
          ))}
        </div>
        {/* Stats */}
        <div className="flex items-center gap-3 pt-0.5">
          <span className="flex items-center gap-1 text-[11px]" style={{ color: C.paraColor }}>
            <MessageSquare size={11} />
            {char.chats >= 1000 ? `${(char.chats / 1000).toFixed(1)}k` : char.chats}
          </span>
          <span className="flex items-center gap-1 text-[11px]" style={{ color: C.paraColor }}>
            <Star size={11} style={{ color: "#f59e0b" }} fill="#f59e0b" />
            {(char.likes / 1000).toFixed(1)}k
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────
function Sidebar({
  open,
  activeNav,
  setActiveNav,
  onToggle,
}: {
  open: boolean;
  activeNav: string;
  setActiveNav: (id: string) => void;
  onToggle: () => void;
}) {
  return (
    <aside
      className="shrink-0 flex flex-col border-r transition-all duration-300 overflow-hidden"
      style={{
        width: open ? "220px" : "64px",
        backgroundColor: C.customBlack,
        borderColor: "rgba(255,255,255,0.08)",
      }}
    >
      {/* Logo row */}
      <div
        className="h-16 flex items-center shrink-0 border-b gap-3"
        style={{
          borderColor: "rgba(255,255,255,0.08)",
          padding: open ? "0 20px" : "0 0",
          justifyContent: open ? "flex-start" : "center",
        }}
      >
        <button
          onClick={onToggle}
          className="shrink-0 flex items-center justify-center rounded-lg transition-colors hover:bg-white/5"
          style={{ width: 36, height: 36 }}
          aria-label="Toggle sidebar"
        >
          <Menu size={20} style={{ color: C.primary }} />
        </button>
        {open && (
          <span
            className="text-base font-semibold whitespace-nowrap"
            style={{ fontFamily: "'DM Serif Display', serif", color: C.primary }}
          >
            Aether AI
          </span>
        )}
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto py-5 space-y-1" style={{ padding: open ? "20px 12px" : "20px 8px" }}>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;

          if (!open) {
            // Icon-only collapsed state
            return (
              <button
                key={item.id}
                onClick={() => setActiveNav(item.id)}
                title={item.label}
                className="w-full flex items-center justify-center rounded-xl transition-all duration-150 mb-1"
                style={{
                  height: 48,
                  background: active ? C.sideMenuActive : "transparent",
                  border: active ? `1.5px solid ${C.primary}` : "1.5px solid transparent",
                }}
              >
                <div
                  className="flex items-center justify-center rounded-lg"
                  style={{
                    width: 36,
                    height: 36,
                    background: active ? C.gradient : "transparent",
                  }}
                >
                  <Icon
                    size={18}
                    style={{ color: active ? "#fff" : C.paraColor }}
                  />
                </div>
              </button>
            );
          }

          // Expanded state
          return (
            <button
              key={item.id}
              onClick={() => setActiveNav(item.id)}
              className="w-full flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-150"
              style={{
                padding: "10px 12px",
                background: active ? C.sideMenuActive : "transparent",
                border: active ? `1.5px solid ${C.primary}` : "1.5px solid transparent",
                color: active ? C.primary : C.paraColor,
              }}
            >
              <div
                className="shrink-0 flex items-center justify-center rounded-lg"
                style={{
                  width: 32,
                  height: 32,
                  background: active ? C.gradient : "transparent",
                }}
              >
                <Icon size={16} style={{ color: active ? "#fff" : C.paraColor }} />
              </div>
              <span className="whitespace-nowrap" style={{ color: active ? C.primary : C.paraColor }}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Premium Tier card (expanded only) */}
      {open && (
        <div className="px-3 pb-3 shrink-0">
          <div
            className="rounded-xl p-4 flex flex-col items-center gap-2 border"
            style={{ backgroundColor: "#1a1a1a", borderColor: "rgba(255,255,255,0.08)" }}
          >
            <Sparkles size={22} style={{ color: "#c084fc" }} />
            <div className="text-center">
              <p className="text-sm font-semibold" style={{ color: C.headerColor }}>Premium Tier</p>
              <p className="text-xs" style={{ color: C.paraColor }}>Aether User</p>
            </div>
            <button
              className="w-full mt-1 py-2 text-white text-sm font-semibold rounded-full transition-opacity hover:opacity-90"
              style={{ background: C.gradient }}
            >
              Upgrade
            </button>
          </div>
        </div>
      )}

      {/* User avatar row */}
      
    </aside>
  );
}

// ─── Tool Card ────────────────────────────────────────────────────────────────
function ToolCard({
  tool,
  saved,
  onSave,
}: {
  tool: (typeof TOOLS)[0];
  saved: boolean;
  onSave: (id: number) => void;
}) {
  return (
    <div
      className="group relative flex flex-col rounded-2xl overflow-hidden cursor-pointer transition-all duration-200 border"
      style={{ backgroundColor: "#1a1a1a", borderColor: "rgba(255,255,255,0.07)" }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(236,72,153,0.35)")}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)")}
    >
      {/* ── Cover ── */}
      <div className="relative w-full" style={{ aspectRatio: "3/4" }}>
        {/* Gradient background using tool color */}
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse at 60% 30%, ${tool.color}55 0%, ${tool.color}11 50%, #0d0d0d 100%)`,
            backgroundColor: "#111",
          }}
        />
        {/* Subtle mesh lines */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 28px, ${tool.color}33 28px, ${tool.color}33 29px), repeating-linear-gradient(90deg, transparent, transparent 28px, ${tool.color}33 28px, ${tool.color}33 29px)`,
          }}
        />
        {/* Large icon / initials */}
        <div className="absolute inset-0 flex items-center justify-center select-none">
          <span
            className="font-black tracking-tighter"
            style={{ fontSize: 72, color: tool.color, opacity: 0.18, lineHeight: 1 }}
          >
            {tool.icon}
          </span>
        </div>
        {/* Centered icon pill */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-bold font-mono shadow-lg"
            style={{ backgroundColor: tool.color + "33", color: tool.color, border: `1.5px solid ${tool.color}55` }}
          >
            {tool.icon}
          </div>
        </div>
        {/* Badge */}
        {tool.new && (
          <span
            className="absolute top-2.5 left-2.5 text-[9px] font-bold tracking-widest uppercase px-2 py-0.5 rounded-full text-white"
            style={{ background: C.gradient }}
          >
            NEW
          </span>
        )}
        {tool.trending && !tool.new && (
          <span
            className="absolute top-2.5 left-2.5 text-[9px] font-bold tracking-widest uppercase px-2 py-0.5 rounded-full flex items-center gap-1"
            style={{ backgroundColor: "rgba(245,158,11,0.18)", color: "#f59e0b", border: "1px solid rgba(245,158,11,0.3)" }}
          >
            <TrendingUp size={8} /> HOT
          </span>
        )}
        {/* Save button */}
        <button
          onClick={(e) => { e.stopPropagation(); onSave(tool.id); }}
          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full flex items-center justify-center transition-all"
          style={{
            backgroundColor: saved ? "rgba(236,72,153,0.25)" : "rgba(0,0,0,0.4)",
            backdropFilter: "blur(4px)",
            color: saved ? C.primary : "#fff",
            border: saved ? `1px solid ${C.primary}55` : "1px solid rgba(255,255,255,0.15)",
          }}
        >
          <Bookmark size={12} fill={saved ? "currentColor" : "none"} />
        </button>
        {/* Bottom gradient fade */}
        <div
          className="absolute bottom-0 left-0 right-0"
          style={{ height: "55%", background: "linear-gradient(to top, #1a1a1a 0%, transparent 100%)" }}
        />
        {/* Name overlay at bottom of cover */}
        <div className="absolute bottom-0 left-0 right-0 px-3 pb-2.5">
          <p className="text-sm font-bold leading-tight" style={{ color: C.headerColor }}>{tool.name}</p>
          <p className="text-[10px] mt-0.5 truncate" style={{ color: C.paraColor }}>{tool.url}</p>
        </div>
      </div>

      {/* ── Content below cover ── */}
      <div className="px-3 pt-2.5 pb-3 flex flex-col gap-2">
        {/* Description */}
        <p className="text-[11px] leading-relaxed line-clamp-2" style={{ color: C.paraColor }}>
          {tool.description}
        </p>
        {/* Tags */}
        <div className="flex flex-wrap gap-1">
          {tool.tags.map((tag, i) => (
            <span
              key={tag}
              className="text-[10px] font-medium px-2 py-0.5 rounded-full"
              style={
                i === 0
                  ? { background: "rgba(168,85,247,0.2)", color: "#c084fc", border: "1px solid rgba(168,85,247,0.3)" }
                  : { background: "rgba(236,72,153,0.12)", color: C.primary, border: `1px solid rgba(236,72,153,0.25)` }
              }
            >
              {tag}
            </span>
          ))}
        </div>
        {/* Stats */}
        <div className="flex items-center gap-3 pt-0.5">
          <span className="flex items-center gap-1 text-[11px]" style={{ color: C.paraColor }}>
            <Star size={11} style={{ color: "#f59e0b" }} fill="#f59e0b" />
            {tool.stars}
          </span>
          <span className="flex items-center gap-1 text-[11px]" style={{ color: C.paraColor }}>
            <Bookmark size={11} />
            {tool.saves >= 1000 ? `${(tool.saves / 1000).toFixed(1)}k` : tool.saves}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Mobile menu drawer ───────────────────────────────────────────────────────
function MobileMenuButton({
  loggedIn,
  onLogin,
  activeNav,
  setActiveNav,
}: {
  loggedIn: boolean;
  onLogin: () => void;
  activeNav: string;
  setActiveNav: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);

  const GRID_ITEMS = [
    { id: "explore",    label: "Home",     icon: "🏠" },
    { id: "explore",    label: "Browse",   icon: "🧭" },
    { id: "shop",       label: "Store",    icon: "🛍️" },
    { id: "characters", label: "Custom",   icon: "✨" },
    { id: "profile",    label: "Personas", icon: "👤" },
  ];

  const close = () => setOpen(false);

  return (
    <>
      {/* Hamburger / X toggle */}
      <button
        className="lg:hidden p-1.5 rounded-lg transition-colors hover:bg-white/5"
        onClick={() => setOpen((v) => !v)}
        style={{ color: C.primary }}
      >
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Drawer overlay */}
      {open && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          style={{ backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
          onClick={close}
        >
          {/* Drawer panel */}
          <div
            className="absolute top-0 left-0 right-0 rounded-b-3xl p-5 flex flex-col gap-5"
            style={{ backgroundColor: "#131313", border: "1px solid rgba(255,255,255,0.08)", borderTop: "none" }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer header */}
            <div className="flex items-center gap-3">
              <button
                onClick={close}
                className="p-1.5 rounded-lg hover:bg-white/5 transition-colors"
                style={{ color: C.primary }}
              >
                <X size={20} />
              </button>
              <span
                className="text-2xl flex-1"
                style={{ fontFamily: "'Pacifico', cursive", color: C.primary }}
              >
                Aether AI
              </span>
              <button
                className="px-5 py-2 rounded-full text-sm font-semibold text-white hover:opacity-90 transition-opacity"
                style={{ background: C.gradient }}
                onClick={() => { onLogin(); close(); }}
              >
                Join Free
              </button>
            </div>

            {/* Nav grid */}
            <div className="grid grid-cols-3 gap-3">
              {GRID_ITEMS.map((item, i) => (
                <button
                  key={i}
                  onClick={() => { setActiveNav(item.id); close(); }}
                  className="flex flex-col items-center gap-2 py-4 rounded-2xl transition-colors hover:bg-white/5"
                  style={{
                    backgroundColor: activeNav === item.id ? "rgba(168,85,247,0.15)" : "#1e1e1e",
                    border: `1px solid ${activeNav === item.id ? "rgba(168,85,247,0.3)" : "rgba(255,255,255,0.07)"}`,
                  }}
                >
                  <span className="text-2xl">{item.icon}</span>
                  <span className="text-xs font-medium" style={{ color: activeNav === item.id ? C.primary : C.paraColor }}>
                    {item.label}
                  </span>
                </button>
              ))}
            </div>

            {/* Support Chat row */}
            <button
              className="flex items-center gap-3 px-4 py-3.5 rounded-2xl border transition-colors hover:bg-white/5"
              style={{ backgroundColor: "#1e1e1e", borderColor: "rgba(255,255,255,0.07)" }}
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: C.gradient }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8">
                  <path d="M3 18v-6a9 9 0 0118 0v6"/>
                  <path d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3v5zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3v5z"/>
                </svg>
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-semibold" style={{ color: C.headerColor }}>Support Chat</p>
                <p className="text-xs" style={{ color: C.paraColor }}>Available 24/7</p>
              </div>
              <ChevronRight size={16} style={{ color: C.paraColor }} />
            </button>

            {/* Log In + Join Free */}
            {!loggedIn && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => { onLogin(); close(); }}
                  className="flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-semibold border transition-colors hover:bg-white/5"
                  style={{ borderColor: "rgba(255,255,255,0.15)", color: C.headerColor }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
                  Log In
                </button>
                <button
                  onClick={() => { onLogin(); close(); }}
                  className="flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-semibold text-white hover:opacity-90 transition-opacity"
                  style={{ background: C.gradient }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
                  Join Free
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// ─── Mobile hero banner ───────────────────────────────────────────────────────
const HERO_SLIDES = [
  { title: "Experience the most advanced image & video generation", sub: "Hyper-realistic image and video generation", cta: "Generate Now", color: "#7c3aed" },
  { title: "Chat with 1,000,000+ unique AI companions", sub: "Unlimited conversations, zero judgement", cta: "Start Chatting", color: "#ec4899" },
  { title: "Create your own custom AI character", sub: "Design personality, appearance and backstory", cta: "Create Now", color: "#a855f7" },
  { title: "Unlock premium moments & exclusive content", sub: "Subscribe for full access to all features", cta: "Go Premium", color: "#c084fc" },
];

function MobileHeroBanner() {
  const [slide, setSlide] = useState(0);
  return (
    <div className="lg:hidden px-4 pt-3 pb-2 shrink-0">
      <div
        className="relative rounded-2xl overflow-hidden p-5"
        style={{ background: `linear-gradient(135deg, #1a1030 0%, #0d0d12 60%)`, border: "1px solid rgba(255,255,255,0.07)" }}
      >
        {/* Glow */}
        <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(ellipse at 80% 50%, ${HERO_SLIDES[slide].color}33 0%, transparent 65%)` }} />

        <div className="relative flex items-center gap-4">
          {/* Text */}
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-bold leading-snug mb-1.5" style={{ color: C.headerColor }}>
              {HERO_SLIDES[slide].title}
            </h2>
            <p className="text-xs mb-4 leading-relaxed" style={{ color: C.paraColor }}>
              {HERO_SLIDES[slide].sub}
            </p>
            <button
              className="px-5 py-2 rounded-full text-sm font-semibold text-white hover:opacity-90 transition-opacity"
              style={{ background: C.gradient }}
            >
              {HERO_SLIDES[slide].cta}
            </button>
          </div>

          {/* Preview mockup */}
          <div
            className="shrink-0 w-24 h-28 rounded-xl overflow-hidden flex flex-col gap-1 p-2"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}
          >
            {CHARACTERS.slice(slide * 2, slide * 2 + 3).map((c) => (
              <div key={c.id} className="flex-1 rounded-lg flex items-center justify-center text-lg" style={{ background: `radial-gradient(ellipse, ${c.color}44, #0d0d0d)` }}>
                {c.emoji}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Dot pagination */}
      <div className="flex items-center justify-center gap-1.5 mt-3">
        {HERO_SLIDES.map((_, i) => (
          <button
            key={i}
            onClick={() => setSlide(i)}
            className="rounded-full transition-all"
            style={{
              width: i === slide ? 20 : 6,
              height: 6,
              backgroundColor: i === slide ? C.primary : "rgba(255,255,255,0.25)",
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Explore view ─────────────────────────────────────────────────────────────
function ExploreView({ savedTools, toggleSave, onChatOpen }: { savedTools: Set<number>; toggleSave: (id: number) => void; onChatOpen: () => void }) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSort, setActiveSort] = useState("Trending");

  const filtered = TOOLS.filter((t) => {
    const matchesCat = activeCategory === "all" || t.category === activeCategory;
    const q = searchQuery.toLowerCase();
    return matchesCat && (!q || t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q) || t.tags.some((g) => g.toLowerCase().includes(q)));
  });

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
      {/* Mobile hero banner — shown when not searching */}
      {!searchQuery && (
        <MobileHeroBanner />
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="px-3 lg:px-6 py-4 lg:py-6">
          {/* Featured banner */}
          {activeCategory === "all" && !searchQuery && (
            <div
              className="relative mb-7 rounded-2xl overflow-hidden border p-4 lg:p-6 hidden sm:flex items-center gap-6"
              style={{ backgroundColor: "#1e1e1e", borderColor: "rgba(255,255,255,0.08)" }}
            >
              <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse at 10% 50%, rgba(236,72,153,0.1) 0%, transparent 55%), radial-gradient(ellipse at 80% 50%, rgba(192,132,252,0.08) 0%, transparent 55%)" }} />
              <div className="relative flex items-center gap-5 flex-1 min-w-0">
                <div className="w-14 h-14 rounded-xl flex items-center justify-center text-sm font-mono font-bold shrink-0" style={{ backgroundColor: FEATURED.color + "22", color: FEATURED.color }}>
                  {FEATURED.icon}
                </div>
                <div className="min-w-0">
                  
                  <h2 className="text-xl font-semibold" style={{ fontFamily: "'DM Serif Display', serif", color: C.headerColor }}>Aether AI</h2>
                  <p className="text-sm mt-0.5 truncate" style={{ color: C.paraColor }}>{FEATURED.description}</p>
                </div>
              </div>
              <div className="relative flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <div className="flex items-center gap-1 justify-end text-sm mb-0.5" style={{ color: "#f59e0b" }}>
                    <Star size={13} fill="currentColor" />
                    <span className="font-mono font-medium">{FEATURED.stars}</span>
                  </div>
                  <p className="text-xs font-mono" style={{ color: C.paraColor }}>{(FEATURED.saves / 1000).toFixed(1)}k saves</p>
                </div>
                <button className="flex items-center gap-1.5 px-4 py-2 text-white text-sm rounded-lg transition-opacity hover:opacity-90 font-medium" style={{ background: C.gradient }}>
                  Explore <ArrowUpRight size={13} />
                </button>
              </div>
            </div>
          )}

          {/* Section header */}
          <div className="flex items-center justify-between mb-4 lg:mb-5">
            <div>
              {searchQuery ? (
                <h1 className="text-base font-semibold" style={{ fontFamily: "'DM Serif Display', serif", color: C.headerColor }}>
                  Results for "{searchQuery}"
                </h1>
              ) : (
                <h1 className="text-lg lg:text-base font-bold" style={{ fontFamily: "'DM Serif Display', serif" }}>
                  <span style={{ color: C.headerColor }}>Featured </span>
                  <span style={{ background: C.gradient, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Companions</span>
                </h1>
              )}
              <p className="text-xs mt-0.5" style={{ color: C.paraColor }}>{filtered.length} companions</p>
            </div>
          </div>

          {/* Grid */}
          {filtered.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {CHARACTERS.filter((c) => {
                const q = searchQuery.toLowerCase();
                return !q || c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q) || c.role.toLowerCase().includes(q) || c.tags.some((t) => t.toLowerCase().includes(q));
              }).map((char) => (
                <CharacterCard
                  key={char.id}
                  char={char}
                  saved={savedTools.has(char.id as unknown as number)}
                  onSave={(id) => toggleSave(id as unknown as number)}
                  onClick={onChatOpen}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ backgroundColor: C.bodyColor }}>
                <Search size={20} style={{ color: C.paraColor }} />
              </div>
              <p className="text-sm font-medium mb-1" style={{ color: C.headerColor }}>No tools found</p>
              <p className="text-xs" style={{ color: C.paraColor }}>Try a different search or category</p>
              <button onClick={() => { setSearchQuery(""); setActiveCategory("all"); }} className="mt-4 text-xs transition-colors" style={{ color: C.primary }}>
                Clear filters
              </button>
            </div>
          )}

          {/* Stats */}
          {activeCategory === "all" && !searchQuery && (
            null
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Chat view ────────────────────────────────────────────────────────────────
function ChatView() {
  const [input, setInput] = useState("");

  // Active character — first from list as default
  const activeChar = CHARACTERS[0];

  const messages = [
    { role: "ai",   text: "Hey! I'm your AI assistant. Ask me anything about AI tools, workflows, or how to get started." },
    { role: "user", text: "Which tool is best for generating music?" },
    { role: "ai",   text: "For music generation, Suno is currently the top pick — it creates full songs with vocals and instruments from a single text prompt. Udio is a strong alternative with more stylistic control." },
  ];

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto px-4 lg:px-6 py-5 space-y-5">
        {messages.map((m, i) => (
          <div key={i}>
            {m.role === "ai" ? (
              /* ── AI message ── */
              <div className="flex items-end gap-2.5">
                {/* Character avatar */}
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-lg shrink-0 mb-5"
                  style={{
                    background: `radial-gradient(ellipse, ${activeChar.color}55, #1a1a1a)`,
                    border: `1.5px solid ${activeChar.color}44`,
                  }}
                >
                  {activeChar.emoji}
                </div>

                <div className="flex flex-col gap-1.5 max-w-xs lg:max-w-sm">
                  <div
                    className="px-4 py-3 text-sm leading-relaxed"
                    style={{
                      backgroundColor: "#1e1e2a",
                      color: C.headerColor,
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: "18px 18px 18px 4px",
                    }}
                  >
                    {m.text}
                  </div>
                  {/* Reaction icons */}
                  <div className="flex items-center gap-3 pl-1">
                    {[
                      <svg key="up" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3"/></svg>,
                      <svg key="down" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 15v4a3 3 0 003 3l4-9V2H5.72a2 2 0 00-2 1.7l-1.38 9a2 2 0 002 2.3H10zM17 2h2.67A2.31 2.31 0 0122 4v7a2.31 2.31 0 01-2.33 2H17"/></svg>,
                      <svg key="vol" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 010 7.07M19.07 4.93a10 10 0 010 14.14"/></svg>,
                      <svg key="hist" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
                    ].map((icon, j) => (
                      <button
                        key={j}
                        className="transition-colors hover:opacity-80"
                        style={{ color: C.paraColor }}
                      >
                        {icon}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* ── User message ── */
              <div className="flex items-end justify-end gap-2.5">
                <div
                  className="max-w-xs lg:max-w-sm px-4 py-3 text-sm leading-relaxed"
                  style={{
                    background: C.gradient,
                    color: "#fff",
                    borderRadius: "18px 18px 4px 18px",
                  }}
                >
                  {m.text}
                </div>
                {/* User avatar */}
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 text-white"
                  style={{ background: "rgba(255,255,255,0.15)", border: "1.5px solid rgba(255,255,255,0.2)" }}
                >
                  M
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Input */}
      <div className="px-4 lg:px-6 pb-4 lg:pb-6">
        <div
          className="relative flex items-center rounded-xl overflow-hidden border transition-colors"
          style={{ backgroundColor: "#1e1e1e", borderColor: "rgba(255,255,255,0.08)" }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Send a message…"
            className="flex-1 bg-transparent px-4 py-3 text-sm focus:outline-none"
            style={{ color: C.headerColor }}
          />
          <button
            className="m-2 px-4 py-2 text-white text-xs font-semibold rounded-lg hover:opacity-90 transition-opacity"
            style={{ background: C.gradient }}
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Create Characters view ───────────────────────────────────────────────────
function CreateCharactersView() {
  const [name, setName] = useState("");
  const [personality, setPersonality] = useState("Friendly");
  const characters = [
    { name: "Aria",   type: "Assistant", color: "#a855f7", init: "AR" },
    { name: "Zephyr", type: "Analyst",   color: "#0ea5e9", init: "ZE" },
    { name: "Nova",   type: "Creative",  color: "#ec4899", init: "NO" },
  ];

  return (
    <div className="px-6 py-8 max-w-3xl">
      <h2 className="text-xl font-semibold mb-1" style={{ fontFamily: "'DM Serif Display', serif", color: C.headerColor }}>
        Create Characters
      </h2>
      <p className="text-sm mb-8" style={{ color: C.paraColor }}>Design custom AI personas with unique traits and styles.</p>

      <div className="grid grid-cols-3 gap-3 mb-8">
        {characters.map((c) => (
          <div key={c.name} className="rounded-xl p-4 flex flex-col items-center gap-2 cursor-pointer border transition-all" style={{ backgroundColor: "#1e1e1e", borderColor: "rgba(255,255,255,0.08)" }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(236,72,153,0.3)")}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
          >
            <div className="w-12 h-12 rounded-full flex items-center justify-center text-sm font-mono font-bold" style={{ backgroundColor: c.color + "22", color: c.color }}>{c.init}</div>
            <p className="text-sm font-medium" style={{ color: C.headerColor }}>{c.name}</p>
            <p className="text-xs" style={{ color: C.paraColor }}>{c.type}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl p-6 space-y-4 border" style={{ backgroundColor: "#1e1e1e", borderColor: "rgba(255,255,255,0.08)" }}>
        <h3 className="text-sm font-semibold" style={{ color: C.headerColor }}>New Character</h3>
        <div>
          <label className="text-xs block mb-1.5" style={{ color: C.paraColor }}>Character Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Lyra"
            className="w-full rounded-lg px-3 py-2.5 text-sm focus:outline-none border transition-colors"
            style={{ backgroundColor: C.bodyColor, borderColor: "rgba(255,255,255,0.08)", color: C.headerColor }}
          />
        </div>
        <div>
          <label className="text-xs block mb-1.5" style={{ color: C.paraColor }}>Personality</label>
          <div className="flex gap-2 flex-wrap">
            {["Friendly", "Analytical", "Creative", "Sarcastic", "Mentor"].map((p) => (
              <button
                key={p}
                onClick={() => setPersonality(p)}
                className="px-3 py-1.5 text-xs rounded-lg border transition-colors"
                style={
                  personality === p
                    ? { background: "rgba(236,72,153,0.12)", borderColor: "rgba(236,72,153,0.35)", color: C.primary }
                    : { background: "transparent", borderColor: "rgba(255,255,255,0.08)", color: C.paraColor }
                }
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <button className="w-full py-2.5 text-white text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity" style={{ background: C.gradient }}>
          Create Character
        </button>
      </div>
    </div>
  );
}

// ─── Profile view ─────────────────────────────────────────────────────────────
function ProfileView({ savedTools }: { savedTools: Set<number> }) {
  return (
    <div className="px-6 py-8 max-w-lg">
      <h1 className="text-xl font-semibold mb-6" style={{ fontFamily: "'DM Serif Display', serif", color: C.headerColor }}>Profile</h1>
      <div className="rounded-xl p-6 flex items-center gap-4 mb-4 border" style={{ backgroundColor: "#1e1e1e", borderColor: "rgba(255,255,255,0.08)" }}>
        <div className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold text-white" style={{ background: C.gradient }}>N</div>
        <div>
          <p className="font-semibold" style={{ color: C.headerColor }}>Nadia K.</p>
          <p className="text-sm" style={{ color: C.paraColor }}>nadia@example.com</p>
          <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-full border mt-1 inline-block" style={{ color: C.primary, backgroundColor: "rgba(236,72,153,0.1)", borderColor: "rgba(236,72,153,0.25)" }}>
            Free Plan
          </span>
        </div>
      </div>
      <div className="rounded-xl p-5 border" style={{ backgroundColor: "#1e1e1e", borderColor: "rgba(255,255,255,0.08)" }}>
        <p className="text-sm font-medium mb-3" style={{ color: C.headerColor }}>Saved Tools</p>
        <p className="text-2xl font-mono font-semibold" style={{ color: C.headerColor }}>{savedTools.size}</p>
        <p className="text-xs mt-0.5" style={{ color: C.paraColor }}>tools bookmarked</p>
      </div>
    </div>
  );
}

// ─── Login modal ─────────────────────────────────────────────────────────────
// Shared blurred background used by both modals
function ModalBackdrop({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="grid grid-cols-4 gap-2 opacity-20 scale-110 blur-sm h-full">
          {CHARACTERS.slice(0, 8).map((c) => (
            <div key={c.id} className="rounded-xl h-full min-h-48 flex items-center justify-center text-6xl"
              style={{ background: `radial-gradient(ellipse at 50% 30%, ${c.color}55, #0d0d0d)` }}>
              {c.emoji}
            </div>
          ))}
        </div>
      </div>
      {children}
    </div>
  );
}

// Shared Google + Apple + divider + Email auth block
function EmailAuthButton({ onAuth, mode = "login", onSwitchModal }: { onAuth: () => void; mode?: "login" | "signup"; onSwitchModal?: () => void }) {
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full h-11 flex items-center justify-center gap-3 rounded-xl text-sm font-semibold border transition-colors hover:bg-white/5"
        style={{ borderColor: "rgba(255,255,255,0.15)", color: C.headerColor }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
          <polyline points="22,6 12,13 2,6"/>
        </svg>
        Email
      </button>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)" }}
    >
      {/* Blurred bg */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="grid grid-cols-4 gap-2 opacity-20 scale-110 blur-sm h-full">
          {CHARACTERS.slice(0, 8).map((c) => (
            <div key={c.id} className="rounded-xl h-full min-h-48 flex items-center justify-center text-6xl"
              style={{ background: `radial-gradient(ellipse at 50% 30%, ${c.color}55, #0d0d0d)` }}>
              {c.emoji}
            </div>
          ))}
        </div>
      </div>

      <div
        className="relative w-full max-w-sm rounded-2xl p-8 flex flex-col items-center gap-4 shadow-2xl border"
        style={{ backgroundColor: "#1a1a24", borderColor: "rgba(255,255,255,0.1)" }}
      >
        {/* Heading */}
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-1" style={{ color: C.headerColor, fontFamily: "'DM Serif Display', serif" }}>
            {mode === "signup" ? "Sign Up for Free" : "Welcome Back"}
          </h2>
          <p className="text-sm" style={{ color: C.paraColor }}>
            {mode === "signup" ? "1,000,000+ AI companions are waiting for you." : "Sign in to continue chatting with your companions"}
          </p>
        </div>

        {/* Username — signup only */}
        {mode === "signup" && (
          <div className="w-full relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={C.paraColor} strokeWidth="1.8"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </div>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username"
              className="w-full h-11 rounded-xl pl-9 pr-4 text-sm border focus:outline-none transition-colors"
              style={{ backgroundColor: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.12)", color: C.headerColor }}
              onFocus={(e) => (e.currentTarget.style.borderColor = C.primary + "88")}
              onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)")}
            />
          </div>
        )}

        {/* Email input */}
        <div className="w-full relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={C.paraColor} strokeWidth="1.8">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
              <polyline points="22,6 12,13 2,6"/>
            </svg>
          </div>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full h-11 rounded-xl pl-9 pr-4 text-sm border focus:outline-none transition-colors"
            style={{ backgroundColor: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.12)", color: C.headerColor }}
            onFocus={(e) => (e.currentTarget.style.borderColor = C.primary + "88")}
            onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)")}
          />
        </div>

        {/* Password input */}
        <div className="w-full relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={C.paraColor} strokeWidth="1.8">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0110 0v4"/>
            </svg>
          </div>
          <input
            type={showPw ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full h-11 rounded-xl pl-9 pr-10 text-sm border focus:outline-none transition-colors"
            style={{ backgroundColor: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.12)", color: C.headerColor }}
            onFocus={(e) => (e.currentTarget.style.borderColor = C.primary + "88")}
            onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)")}
          />
          <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: C.paraColor }}>
            {showPw
              ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
              : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            }
          </button>
        </div>

        {/* Forgot password — login only */}
        {mode === "login" && (
          <div className="w-full text-left -mt-1">
            <button className="text-xs" style={{ color: C.paraColor }}>Forgot Password?</button>
          </div>
        )}

        {/* Terms — signup only */}
        {mode === "signup" && (
          <p className="text-[10px] text-center leading-relaxed -mt-1" style={{ color: C.paraColor + "99" }}>
            By continuing you confirm that you are over 18 years old and agree to our{" "}
            <span className="underline cursor-pointer" style={{ color: C.paraColor }}>Terms of Service</span> and{" "}
            <span className="underline cursor-pointer" style={{ color: C.paraColor }}>Privacy Policy</span>.
          </p>
        )}

        {/* CTA button */}
        <button
          onClick={() => { onAuth(); setOpen(false); }}
          className="w-full h-11 rounded-xl text-sm font-semibold text-white transition-opacity hover:opacity-90"
          style={{ background: C.gradient }}
        >
          {mode === "signup" ? "Create Free Account" : "Sign In"}
        </button>

        {/* Switch link */}
        <p className="text-xs" style={{ color: C.paraColor }}>
          {mode === "signup" ? "Already have an account? " : "Don't have an account? "}
          <button
            className="font-semibold"
            style={{ color: C.primary }}
            onClick={() => { setOpen(false); onSwitchModal?.(); }}
          >
            {mode === "signup" ? "Sign In" : "Sign up"}
          </button>
        </p>

        {/* Back */}
        <button
          onClick={() => setOpen(false)}
          className="flex items-center gap-1.5 text-xs transition-colors hover:opacity-80"
          style={{ color: C.paraColor }}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
          Back
        </button>
      </div>
    </div>
  );
}

function AuthButtons({ onAuth, mode = "login", onSwitchModal }: { onAuth: () => void; mode?: "login" | "signup"; onSwitchModal?: () => void }) {
  return (
    <>
      <div className="w-full space-y-3">
        
        
      </div>
      <div className="w-full flex items-center gap-3">
        <div className="flex-1 h-px" style={{ backgroundColor: "rgba(255,255,255,0.1)" }} />
        <span className="text-xs" style={{ color: C.paraColor }}>continue with</span>
        <div className="flex-1 h-px" style={{ backgroundColor: "rgba(255,255,255,0.1)" }} />
      </div>
      <EmailAuthButton onAuth={onAuth} mode={mode} onSwitchModal={onSwitchModal} />
    </>
  );
}

// ── Login modal ("Welcome Back") ──────────────────────────────────────────────
function LoginModal({ onClose, onLogin, onSwitchToSignUp }: { onClose: () => void; onLogin: () => void; onSwitchToSignUp: () => void }) {
  const done = () => { onLogin(); onClose(); };
  return (
    <ModalBackdrop onClose={onClose}>
      <div className="relative w-full max-w-sm rounded-2xl p-8 flex flex-col items-center gap-5 shadow-2xl border" style={{ backgroundColor: "#1a1a24", borderColor: "rgba(255,255,255,0.1)" }}>
        <button onClick={onClose} className="absolute top-4 right-4 w-7 h-7 rounded-full flex items-center justify-center transition-colors hover:bg-white/10" style={{ color: C.paraColor }}>
          <X size={15} />
        </button>
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-1" style={{ color: C.headerColor, fontFamily: "'DM Serif Display', serif" }}>Welcome Back</h2>
          <p className="text-sm" style={{ color: C.paraColor }}>Sign in to continue chatting with your companions</p>
        </div>
        <AuthButtons onAuth={done} mode="login" onSwitchModal={onSwitchToSignUp} />
        <p className="text-[10px] text-center leading-relaxed" style={{ color: C.paraColor + "99" }}>
          By continuing you confirm that you are over 18 years old and agree to our{" "}
          <span className="underline cursor-pointer" style={{ color: C.paraColor }}>Terms of Service</span> and{" "}
          <span className="underline cursor-pointer" style={{ color: C.paraColor }}>Privacy Policy</span>.
        </p>
        <p className="text-xs" style={{ color: C.paraColor }}>
          {"Don't have an account? "}
          <button onClick={onSwitchToSignUp} className="font-semibold" style={{ color: C.primary }}>Sign up</button>
        </p>
      </div>
    </ModalBackdrop>
  );
}

// ── Join Free modal ("Sign Up for Free") ──────────────────────────────────────
function JoinFreeModal({ onClose, onLogin, onSwitchToLogin }: { onClose: () => void; onLogin: () => void; onSwitchToLogin: () => void }) {
  const done = () => { onLogin(); onClose(); };
  const features = [
    { emoji: "💬", label: "Roleplay Chat" },
    { emoji: "✨", label: "Free Custom Character" },
    { emoji: "⚡", label: "200 Free Moments" },
    { emoji: "🖼️", label: "Custom Images" },
  ];
  return (
    <ModalBackdrop onClose={onClose}>
      <div className="relative w-full max-w-sm rounded-2xl p-8 flex flex-col items-center gap-5 shadow-2xl border" style={{ backgroundColor: "#1a1a24", borderColor: "rgba(255,255,255,0.1)" }}>
        <button onClick={onClose} className="absolute top-4 right-4 w-7 h-7 rounded-full flex items-center justify-center transition-colors hover:bg-white/10" style={{ color: C.paraColor }}>
          <X size={15} />
        </button>
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-1" style={{ color: C.headerColor, fontFamily: "'DM Serif Display', serif" }}>Sign Up for Free</h2>
          <p className="text-sm" style={{ color: C.paraColor }}>1,000,000+ AI companions are waiting for you.</p>
        </div>
        <AuthButtons onAuth={done} mode="signup" onSwitchModal={onSwitchToLogin} />
        <div className="w-full grid grid-cols-4 gap-2 pt-1">
          {features.map((f) => (
            <div key={f.label} className="flex flex-col items-center gap-1.5">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ backgroundColor: "rgba(168,85,247,0.15)" }}>{f.emoji}</div>
              <span className="text-[10px] text-center leading-tight" style={{ color: C.paraColor }}>{f.label}</span>
            </div>
          ))}
        </div>
        <p className="text-[10px] text-center leading-relaxed" style={{ color: C.paraColor + "99" }}>
          By continuing you confirm that you are over 18 years old and agree to our{" "}
          <span className="underline cursor-pointer" style={{ color: C.paraColor }}>Terms of Service</span> and{" "}
          <span className="underline cursor-pointer" style={{ color: C.paraColor }}>Privacy Policy</span>.
        </p>
        <p className="text-xs" style={{ color: C.paraColor }}>
          Already have an account?{" "}
          <button onClick={onSwitchToLogin} className="font-semibold" style={{ color: C.primary }}>Sign in</button>
        </p>
      </div>
    </ModalBackdrop>
  );
}

function LoginButton({ onLogin }: { onLogin: () => void }) {
  const [modal, setModal] = useState<"none" | "login" | "signup">("none");
  return (
    <>
      <button onClick={() => setModal("login")} className="h-9 px-6 rounded-xl text-sm font-semibold border transition-colors hover:bg-white/5" style={{ color: C.headerColor, borderColor: "rgba(255,255,255,0.3)", backgroundColor: "transparent" }}>
        Log In
      </button>
      {modal === "login" && (
        <LoginModal
          onClose={() => setModal("none")}
          onLogin={onLogin}
          onSwitchToSignUp={() => setModal("signup")}
        />
      )}
      {modal === "signup" && (
        <JoinFreeModal
          onClose={() => setModal("none")}
          onLogin={onLogin}
          onSwitchToLogin={() => setModal("login")}
        />
      )}
    </>
  );
}

function JoinFreeButton({ onLogin }: { onLogin: () => void }) {
  const [modal, setModal] = useState<"none" | "signup" | "login">("none");
  return (
    <>
      <button onClick={() => setModal("signup")} className="h-9 px-6 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90" style={{ backgroundColor: "#7c3aed", color: "#fff" }}>
        Join Free
      </button>
      {modal === "signup" && (
        <JoinFreeModal
          onClose={() => setModal("none")}
          onLogin={onLogin}
          onSwitchToLogin={() => setModal("login")}
        />
      )}
      {modal === "login" && (
        <LoginModal
          onClose={() => setModal("none")}
          onLogin={onLogin}
          onSwitchToSignUp={() => setModal("signup")}
        />
      )}
    </>
  );
}

// ─── Avatar popup menu ───────────────────────────────────────────────────────
function AvatarMenu({ onLogout }: { onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"balance" | "notifications">("balance");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  return (
    <div ref={ref} className="relative">
      {/* Avatar button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold focus:outline-none"
        style={{ backgroundColor: "#2a2a2a", color: C.headerColor }}
      >
        K
      </button>

      {/* Dropdown */}
      {open && (
        <div
          className="absolute right-0 top-[calc(100%+10px)] w-72 rounded-2xl overflow-hidden shadow-2xl z-50 border"
          style={{ backgroundColor: "#1a1424", borderColor: "rgba(168,85,247,0.2)" }}
        >
          {/* User row */}
          <div className="flex items-center gap-3 px-4 pt-4 pb-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0" style={{ background: C.gradient, color: "#fff" }}>
              K
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold" style={{ color: C.headerColor }}>Madhuresh</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: C.gradient, color: "#fff" }}>FREE</span>
              </div>
              <p className="text-xs truncate" style={{ color: C.paraColor }}>madhuresh91394@gmail.com</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b px-4" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
            {(["balance", "notifications"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className="pb-2 pt-1 mr-5 text-sm font-medium capitalize transition-colors border-b-2"
                style={{
                  color: tab === t ? C.headerColor : C.paraColor,
                  borderColor: tab === t ? C.primary : "transparent",
                }}
              >
                {t === "balance" ? "Balance" : "Notifications"}
              </button>
            ))}
          </div>

          {tab === "balance" && (
            <div className="px-4 py-3 space-y-2">
              {/* Total balance */}
              <div
                className="flex items-center justify-between px-3 py-3 rounded-xl border"
                style={{ backgroundColor: "#221830", borderColor: "rgba(168,85,247,0.15)" }}
              >
                <div className="flex items-center gap-2">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path d="M21 5H3a1 1 0 00-1 1v4a2 2 0 010 4v4a1 1 0 001 1h18a1 1 0 001-1v-4a2 2 0 010-4V6a1 1 0 00-1-1z" stroke="#a855f7" strokeWidth="1.8" strokeLinejoin="round"/>
                    <path d="M9 9l6 6M9 15l6-6" stroke="#a855f7" strokeWidth="1.8" strokeLinecap="round"/>
                  </svg>
                  <span className="text-xl font-bold" style={{ color: C.headerColor }}>0</span>
                </div>
                <span className="text-xs font-medium" style={{ color: C.paraColor }}>Total Balance</span>
              </div>

              {/* Top-Up Moments */}
              <div
                className="flex items-center justify-between px-3 py-2.5 rounded-xl border"
                style={{ backgroundColor: "#221830", borderColor: "rgba(168,85,247,0.15)" }}
              >
                <span className="text-xs flex items-center gap-2" style={{ color: C.paraColor }}>
                  <span>⚡</span> Top-Up Moments
                </span>
                <span className="text-sm font-semibold" style={{ color: C.headerColor }}>0</span>
              </div>

              {/* Upgrade plan */}
              <div
                className="px-3 py-3 rounded-xl border space-y-2"
                style={{ backgroundColor: "#221830", borderColor: "rgba(168,85,247,0.15)" }}
              >
                <div className="flex items-center gap-2">
                  <span>✦</span>
                  <span className="text-sm font-semibold" style={{ color: C.headerColor }}>Upgrade your plan</span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: C.paraColor }}>
                  Get monthly subscription moments and exclusive features
                </p>
                <button
                  className="w-full py-2 rounded-full text-sm font-semibold text-white hover:opacity-90 transition-opacity"
                  style={{ background: C.gradient }}
                >
                  View Plans
                </button>
              </div>

              {/* Get More Moments */}
              <button
                className="w-full py-2.5 rounded-xl text-sm font-medium border transition-colors hover:bg-white/5 flex items-center justify-center gap-2"
                style={{ borderColor: "rgba(255,255,255,0.1)", color: C.paraColor }}
              >
                <ShoppingCart size={14} />
                Get More Moments
              </button>
            </div>
          )}

          {tab === "notifications" && (
            <div className="px-4 py-6 text-center">
              <p className="text-sm" style={{ color: C.paraColor }}>No notifications yet</p>
            </div>
          )}

          {/* Divider + menu links */}
          <div className="border-t mx-4 mb-1" style={{ borderColor: "rgba(255,255,255,0.08)" }} />
          <div className="px-2 pb-3 space-y-0.5">
            {[
              { icon: UserCircle,      label: "My Personas" },
              { icon: Settings,        label: "Profile Settings" },
              { icon: HeadphonesIcon,  label: "Support Chat" },
              { icon: LogOut,          label: "Logout" },
            ].map(({ icon: Icon, label }) => (
              <button
                key={label}
                onClick={label === "Logout" ? () => { setOpen(false); onLogout(); } : undefined}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors hover:bg-white/5 text-left"
                style={{ color: label === "Logout" ? C.primary : C.paraColor }}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [activeNav, setActiveNav] = useState("explore");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [savedTools, setSavedTools] = useState<Set<number>>(new Set([1, 5]));
  const [loggedIn, setLoggedIn] = useState(true);

  const toggleSave = (id: number) => {
    setSavedTools((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const currentLabel = NAV_ITEMS.find((n) => n.id === activeNav)?.label ?? "Explore";

  const BOTTOM_NAV = [
    { id: "explore",    label: "Browse",    icon: Compass },
    { id: "chat",       label: "Chat",      icon: MessageSquare },
    { id: "characters", label: "Custom",    icon: Users },
    { id: "profile",    label: "Profile",   icon: User },
    { id: "upgrade",    label: "Upgrade",   icon: Sparkles },
  ];

  return (
    <div className="h-screen w-full flex overflow-hidden" style={{ backgroundColor: C.customBlack, fontFamily: "'Geist', sans-serif" }}>

      {/* Sidebar — desktop only */}
      <div className="hidden lg:flex">
        <Sidebar
          open={sidebarOpen}
          activeNav={activeNav}
          setActiveNav={setActiveNav}
          onToggle={() => setSidebarOpen((v) => !v)}
        />
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* ── Header ── */}
        <header
          className="h-14 lg:h-16 shrink-0 flex items-center gap-3 px-4 lg:px-6 border-b"
          style={{ backgroundColor: C.customBlack, borderColor: "rgba(255,255,255,0.08)" }}
        >
          {/* Mobile: hamburger */}
          <MobileMenuButton
            loggedIn={loggedIn}
            onLogin={() => setLoggedIn(true)}
            activeNav={activeNav}
            setActiveNav={setActiveNav}
          />

          {/* Logo — mobile script / desktop page label */}
          <span
            className="lg:hidden text-2xl"
            style={{ fontFamily: "'Pacifico', cursive", color: C.primary }}
          >
            Aether AI
          </span>
          <h2
            className="hidden lg:block text-base font-semibold"
            style={{ fontFamily: "'DM Serif Display', serif", color: C.headerColor }}
          >
            {currentLabel}
          </h2>

          <div className="ml-auto flex items-center gap-2">
            {loggedIn ? (
              <>
                {/* Icon buttons — desktop only */}
                <div className="hidden lg:flex items-center gap-2">
                  {/* Coupon / coins */}
                  <div className="flex items-center gap-1.5 px-3 h-9 rounded-full" style={{ backgroundColor: "#1e1e1e" }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                      <path d="M21 5H3a1 1 0 00-1 1v4a2 2 0 010 4v4a1 1 0 001 1h18a1 1 0 001-1v-4a2 2 0 010-4V6a1 1 0 00-1-1z" stroke="#a855f7" strokeWidth="1.8" strokeLinejoin="round"/>
                      <path d="M9 9l6 6M9 15l6-6" stroke="#a855f7" strokeWidth="1.8" strokeLinecap="round"/>
                    </svg>
                    <span className="text-sm font-semibold" style={{ color: C.headerColor }}>0</span>
                  </div>
                  <button className="relative w-9 h-9 flex items-center justify-center rounded-full transition-colors hover:bg-white/5" style={{ backgroundColor: "#1e1e1e" }}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" stroke="#9ca3af" strokeWidth="1.8" strokeLinejoin="round"/><path d="M3 6h18M16 10a4 4 0 01-8 0" stroke="#9ca3af" strokeWidth="1.8" strokeLinecap="round"/></svg>
                  </button>
                  <button className="relative w-9 h-9 flex items-center justify-center rounded-full transition-colors hover:bg-white/5" style={{ backgroundColor: "#1e1e1e" }}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" stroke="#9ca3af" strokeWidth="1.8" strokeLinejoin="round"/></svg>
                  </button>
                  <button className="relative w-9 h-9 flex items-center justify-center rounded-full transition-colors hover:bg-white/5" style={{ backgroundColor: "#1e1e1e" }}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none"><path d="M3 18v-6a9 9 0 0118 0v6" stroke="#9ca3af" strokeWidth="1.8" strokeLinecap="round"/><path d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3v5zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3v5z" stroke="#9ca3af" strokeWidth="1.8"/></svg>
                    <span className="absolute -top-1.5 -right-1.5 text-[9px] font-bold px-1.5 py-px rounded-full text-white leading-none" style={{ background: C.gradient }}>NEW</span>
                  </button>
                  <button className="relative w-9 h-9 flex items-center justify-center rounded-full transition-colors hover:bg-white/5" style={{ backgroundColor: "#1e1e1e" }}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none"><rect x="2" y="7" width="20" height="4" rx="1" stroke="#9ca3af" strokeWidth="1.8"/><path d="M22 11v9a2 2 0 01-2 2H4a2 2 0 01-2-2v-9" stroke="#9ca3af" strokeWidth="1.8"/><path d="M12 7v15M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z" stroke="#9ca3af" strokeWidth="1.8" strokeLinecap="round"/></svg>
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full" style={{ backgroundColor: "#a855f7" }} />
                  </button>
                </div>

                {/* Avatar — always visible */}
                <div className="p-px rounded-full" style={{ background: C.gradient }}>
                  <AvatarMenu onLogout={() => setLoggedIn(false)} />
                </div>
              </>
            ) : (
              <>
                {/* Mobile: just Join Free */}
                <div className="lg:hidden">
                  <JoinFreeButton onLogin={() => setLoggedIn(true)} />
                </div>
                {/* Desktop: Log In + Join Free */}
                <div className="hidden lg:flex items-center gap-2">
                  <LoginButton onLogin={() => setLoggedIn(true)} />
                  <JoinFreeButton onLogin={() => setLoggedIn(true)} />
                </div>
              </>
            )}
          </div>
        </header>

        {/* ── Page content ── */}
        <div
          className="flex-1 overflow-hidden flex flex-col pb-16 lg:pb-0"
          style={{ backgroundColor: C.bodyColor }}
        >
          {activeNav === "explore" && <ExploreView savedTools={savedTools} toggleSave={toggleSave} onChatOpen={() => setActiveNav("chat")} />}
          {activeNav === "chat" && (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="px-6 py-5 border-b shrink-0" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
                <p className="text-xs" style={{ color: C.paraColor }}>Ask your AI assistant anything</p>
              </div>
              <ChatView />
            </div>
          )}
          {activeNav === "characters" && <div className="flex-1 overflow-y-auto"><CreateCharactersView /></div>}
          {activeNav === "profile" && <div className="flex-1 overflow-y-auto"><ProfileView savedTools={savedTools} /></div>}
        </div>

        {/* ── Mobile bottom nav ── */}
        <nav
          className="lg:hidden fixed bottom-0 left-0 right-0 flex items-center border-t z-40"
          style={{ backgroundColor: C.customBlack, borderColor: "rgba(255,255,255,0.08)", height: 64 }}
        >
          {BOTTOM_NAV.map(({ id, label, icon: Icon }) => {
            const active = activeNav === id;
            const isUpgrade = id === "upgrade";
            return (
              <button
                key={id}
                onClick={() => !isUpgrade && setActiveNav(id)}
                className="flex-1 flex flex-col items-center justify-center gap-1 h-full transition-colors"
              >
                {/* Icon with pill background when active */}
                <div
                  className="flex items-center justify-center rounded-xl transition-all"
                  style={{
                    width: 44,
                    height: 32,
                    backgroundColor: isUpgrade && active
                      ? "rgba(217,119,6,0.25)"
                      : active
                      ? "rgba(255,255,255,0.12)"
                      : "transparent",
                  }}
                >
                  <Icon
                    size={18}
                    strokeWidth={active ? 2.2 : 1.8}
                    style={{
                      color: isUpgrade
                        ? active ? "#f59e0b" : "#9ca3af"
                        : active ? "#ffffff" : "#9ca3af",
                    }}
                  />
                </div>
                <span
                  className="text-[10px] font-medium"
                  style={{
                    color: isUpgrade
                      ? active ? "#f59e0b" : "#9ca3af"
                      : active ? "#ffffff" : "#9ca3af",
                  }}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
