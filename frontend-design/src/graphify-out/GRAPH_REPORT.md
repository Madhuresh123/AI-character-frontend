# Graph Report - frontend-design\src  (2026-06-24)

## Corpus Check
- 168 files · ~238,137 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 892 nodes · 1089 edges · 115 communities (101 shown, 14 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `47b1926c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 47|Community 47]]
- [[_COMMUNITY_Community 53|Community 53]]
- [[_COMMUNITY_Community 62|Community 62]]
- [[_COMMUNITY_Community 67|Community 67]]
- [[_COMMUNITY_Community 68|Community 68]]
- [[_COMMUNITY_Community 69|Community 69]]
- [[_COMMUNITY_Community 72|Community 72]]
- [[_COMMUNITY_Community 73|Community 73]]
- [[_COMMUNITY_Community 74|Community 74]]
- [[_COMMUNITY_Community 77|Community 77]]

## God Nodes (most connected - your core abstractions)
1. `useAppSelector` - 19 edges
2. `useAppDispatch` - 15 edges
3. `useCredits()` - 11 edges
4. `ChatView()` - 8 edges
5. `Message` - 8 edges
6. `queryKeys` - 7 edges
7. `Navbar()` - 6 edges
8. `Character` - 6 edges
9. `useCarousel()` - 5 edges
10. `useFormField()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `NewChatPage()` --calls--> `useAppSelector`  [EXTRACTED]
  app/(main)/chat/new/[characterId]/page.tsx → store/hooks.ts
- `AuthGuard()` --calls--> `useAppDispatch`  [EXTRACTED]
  components/auth/AuthGuard.tsx → store/hooks.ts
- `AuthGuard()` --calls--> `useAppSelector`  [EXTRACTED]
  components/auth/AuthGuard.tsx → store/hooks.ts
- `GuestSessionProvider()` --calls--> `useAppDispatch`  [EXTRACTED]
  components/auth/GuestSessionProvider.tsx → store/hooks.ts
- `GuestSessionProvider()` --calls--> `useAppSelector`  [EXTRACTED]
  components/auth/GuestSessionProvider.tsx → store/hooks.ts

## Import Cycles
- 3-file cycle: `components/chat/ChatView.tsx -> components/chat/MessageList.tsx -> components/chat/MessageErrorIndicator.tsx -> components/chat/ChatView.tsx`

## Communities (115 total, 14 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (40): AuthGuard(), NewChatPage(), CharacterCard(), CharacterCardProps, truncateDescription(), CharacterGrid(), CharacterGridProps, getErrorMessage() (+32 more)

### Community 1 - "Community 1"
Cohesion: 0.08
Nodes (28): ChatView(), ChatViewProps, MessageError, MessageErrorType, getErrorMessage(), MessageErrorIndicator(), MessageErrorIndicatorProps, MessageInput (+20 more)

### Community 2 - "Community 2"
Cohesion: 0.08
Nodes (8): Sidebar(), SidebarContext, SidebarContextProps, SidebarMenuButton(), sidebarMenuButtonVariants, SidebarRail(), SidebarTrigger(), useSidebar()

### Community 3 - "Community 3"
Cohesion: 0.08
Nodes (8): Sidebar(), SidebarContext, SidebarContextProps, SidebarMenuButton(), sidebarMenuButtonVariants, SidebarRail(), SidebarTrigger(), useSidebar()

### Community 4 - "Community 4"
Cohesion: 0.08
Nodes (7): C, CATEGORIES, CHARACTERS, HERO_SLIDES, NAV_ITEMS, SORT_OPTIONS, TOOLS

### Community 5 - "Community 5"
Cohesion: 0.21
Nodes (12): useAuth(), LoadingBar(), LoadingState, MobileDrawer(), navItems, Navbar(), NavbarProps, navItems (+4 more)

### Community 6 - "Community 6"
Cohesion: 0.18
Nodes (13): AuthGuardProps, getMe(), authSlice, initialState, AuthState, GuestResponse, LoginRequest, LoginResponse (+5 more)

### Community 13 - "Community 13"
Cohesion: 0.16
Nodes (9): LoginForm(), LoginFormProps, RegisterFormProps, login(), register(), validateLoginForm(), validateMessageContent(), validateRegistrationForm() (+1 more)

### Community 14 - "Community 14"
Cohesion: 0.19
Nodes (12): CarouselApi, CarouselContent(), CarouselContext, CarouselContextProps, CarouselItem(), CarouselNext(), CarouselOptions, CarouselPlugin (+4 more)

### Community 15 - "Community 15"
Cohesion: 0.19
Nodes (12): CarouselApi, CarouselContent(), CarouselContext, CarouselContextProps, CarouselItem(), CarouselNext(), CarouselOptions, CarouselPlugin (+4 more)

### Community 16 - "Community 16"
Cohesion: 0.17
Nodes (8): isNetworkError(), SessionRehydrator(), SessionRehydratorProps, apiClient, ApiClientError, requestQueue, shouldRetry(), store

### Community 18 - "Community 18"
Cohesion: 0.23
Nodes (9): FormControl(), FormDescription(), FormFieldContext, FormFieldContextValue, FormItemContext, FormItemContextValue, FormLabel(), FormMessage() (+1 more)

### Community 20 - "Community 20"
Cohesion: 0.23
Nodes (9): FormControl(), FormDescription(), FormFieldContext, FormFieldContextValue, FormItemContext, FormItemContextValue, FormLabel(), FormMessage() (+1 more)

### Community 21 - "Community 21"
Cohesion: 0.22
Nodes (7): ChartConfig, ChartContext, ChartContextProps, ChartLegendContent(), ChartTooltipContent(), THEMES, useChart()

### Community 26 - "Community 26"
Cohesion: 0.22
Nodes (7): ChartConfig, ChartContext, ChartContextProps, ChartLegendContent(), ChartTooltipContent(), THEMES, useChart()

### Community 33 - "Community 33"
Cohesion: 0.24
Nodes (6): metadata, GuestSessionProvider(), GuestSessionProviderProps, createGuestSession(), StoreProvider(), StoreProviderProps

### Community 44 - "Community 44"
Cohesion: 0.32
Nodes (5): initialState, uiSlice, UiState, AppDispatch, RootState

### Community 45 - "Community 45"
Cohesion: 0.38
Nodes (6): AUTH_COOKIES, config, hasAuthCookie(), isProtectedRoute(), middleware(), PROTECTED_ROUTES

## Knowledge Gaps
- **76 isolated node(s):** `C`, `NAV_ITEMS`, `CATEGORIES`, `SORT_OPTIONS`, `TOOLS` (+71 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useAppSelector` connect `Community 5` to `Community 0`, `Community 33`, `Community 1`, `Community 6`, `Community 44`, `Community 16`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Why does `useAppDispatch` connect `Community 5` to `Community 0`, `Community 33`, `Community 1`, `Community 6`, `Community 44`, `Community 13`, `Community 16`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Why does `apiClient` connect `Community 16` to `Community 0`, `Community 6`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **What connects `C`, `NAV_ITEMS`, `CATEGORIES` to the rest of the system?**
  _76 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.0629399585921325 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.07616892911010557 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.08465608465608465 - nodes in this community are weakly interconnected._