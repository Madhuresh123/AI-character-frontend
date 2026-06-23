# Product Overview

AI Character Chat Platform — a web application where users browse virtual AI characters and engage in chat conversations with them.

## Core Functionality

- Character browsing: users explore a catalog of AI characters with personality profiles
- Chat interface: real-time message exchange with AI characters, with history stored and retrievable
- Credit system: guest users get 5 messages/day, free-tier registered users get 20 messages/day, credits reset daily
- Authentication: guest (cookie-based) and registered user (email/password with JWT) flows
- Profile: view account info and remaining credits

## User Types

- Guest users: unauthenticated visitors with limited credits
- Free-tier registered users: signed-up users with higher credit limits and session persistence
- Premium users (planned): upgrade path exists in UI

## Product Name

"Aether AI" — the branding used in the sidebar and navigation.

## Backend

FastAPI backend with RESTful endpoints. Key API routes:
- `/api/v1/auth/*` — login, register, logout, refresh, me
- `/api/v1/characters` — list/detail characters
- `/api/v1/chats` — create/list chat sessions
- `/api/v1/chats/{chat_id}/messages` — send/receive messages
- `/api/v1/credits` — check remaining credits
- `/api/v1/guest/session` — guest session management
