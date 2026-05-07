# SyncBoard

> Real-time collaborative Kanban board with live presence indicators, optimistic UI, and atomic conflict resolution.

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb)
![Socket.io](https://img.shields.io/badge/Socket.io-Realtime-010101?style=flat-square&logo=socket.io)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06B6D4?style=flat-square&logo=tailwindcss)
![Vercel](https://img.shields.io/badge/Deployed-Vercel-black?style=flat-square&logo=vercel)

---

## What is SyncBoard?

SyncBoard is a specialized project management tool where multiple users manage tasks in a shared workspace simultaneously. Every action — dragging a card, editing a title, or adding a tag — is broadcast to all connected users instantly, without a page refresh.

It is built specifically to demonstrate **state synchronization**, **user presence**, and **race condition prevention** — high-level engineering challenges.

---

## Features

### Core
- **Real-time Drag & Drop** — Move cards between columns (To Do / In Progress / Done) with smooth animations powered by `@dnd-kit`
- **Live Presence Indicators** — Colored avatar halos appear when another user is active on the board
- **Card Lock Overlays** — When User A drags a card, all other users see a *"User A is moving this..."* overlay, preventing conflicting edits
- **Optimistic Updates** — Cards move instantly in the UI; if the server write fails, the card snaps back gracefully
- **Atomic DB Writes** — MongoDB `findOneAndUpdate` with a version field prevents race conditions when two users move the same card simultaneously

### Productivity
- **WIP Limits** — Columns turn amber/red when task count approaches or exceeds the configured Work-In-Progress limit (an Agile principle)
- **Activity Log** — Real-time side panel showing *"User X moved Task A to Done"* for every action on the board
- **Inline Card Editing** — Double-click any card to edit its title and description in place

### Access & Auth
- **Multi-User Auth** — Secure sign-in via GitHub or Google OAuth (NextAuth.js v5)
- **Protected Routes** — All board routes are server-side protected via Next.js middleware

### Quality
- **Keyboard Accessible DnD** — Full keyboard navigation for drag and drop via `@dnd-kit` (WCAG compliant)
- **Responsive Design** — Column swipe navigation on mobile; full multi-column layout on desktop and 4K

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Framework | Next.js 16 (App Router) | Server components, routing, middleware |
| UI | React 19 | Component model |
| Styling | Tailwind CSS v4 | Utility-first styling |
| Components | shadcn/ui | Accessible, production-grade UI primitives |
| Real-time | Socket.io | WebSocket presence and event broadcasting |
| Database | MongoDB Atlas + Mongoose | Persistent storage with atomic operations |
| Auth | NextAuth.js v5 | GitHub + Google OAuth |
| Drag & Drop | @dnd-kit/core | Accessible, modern DnD engine |
| Data Fetching | TanStack Query | Caching, optimistic updates, revert logic |
| Deployment | Vercel | CI/CD and edge hosting |

---

## Architecture Highlights

### Optimistic UI + Revert Pattern
When a user drags a card, the UI updates **immediately** before the API call resolves. TanStack Query's `onMutate` snapshots the previous state. If the server returns an error (e.g. a 409 conflict), `onError` calls `setQueryData(snapshot)` and the card snaps back — the user sees a clean failure with zero loading spinners.

### Atomic Updates & Race Condition Prevention
Two users dragging the same card simultaneously would both read `position: 3`, compute a new position, and last-write-wins — corrupting board state. SyncBoard prevents this with:
1. A `version` field on every card (optimistic concurrency control)
2. MongoDB `findOneAndUpdate` — the read and write happen in a single atomic operation
3. If versions mismatch, the server returns `409 Conflict`, the losing client reverts

### Presence & Card Locking
Each card document has a `lockedBy` field (null or userId). On `dragStart`, a `card:locked` event is broadcast via Socket.io to all users in the board room. Locked cards render a semi-transparent overlay with the locking user's avatar and disable pointer events for everyone else. On `dragEnd` or socket disconnect, `card:unlocked` is broadcast and the overlay disappears.

### LexoRank Ordering
Card positions are stored as floats, not integers. Inserting a card between positions `1` and `2` yields `1.5` — no sibling updates required. This is O(1) vs O(n) for naive integer reordering.

---

## Local Development

### Prerequisites
- Node.js 20+
- MongoDB Atlas account (free tier works)
- GitHub or Google OAuth app credentials

### Setup

```bash
# 1. Clone the repo
git clone https://github.com/Walker71619/syncboard.git
cd syncboard

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env.local
# Fill in your values (see Environment Variables below)

# 4. Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables

Create a `.env.local` file in the project root:

```env
# MongoDB
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/syncboard

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-here

# GitHub OAuth
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

> **Never commit `.env.local`** — it is already in `.gitignore`.

---

## Project Structure

```
syncboard/
├── app/
│   ├── layout.jsx          # Root layout, dark mode, fonts
│   ├── page.jsx            # Landing / sign-in page
│   ├── board/
│   │   └── [boardId]/
│   │       └── page.jsx    # Main Kanban board view
│   └── api/
│       ├── auth/           # NextAuth route handler
│       ├── boards/         # Board CRUD
│       ├── columns/        # Column CRUD
│       └── cards/          # Card CRUD + move endpoint
├── components/
│   ├── ui/                 # shadcn/ui primitives
│   ├── board/              # Board, Column, Card components
│   ├── presence/           # Avatar halos, lock overlays
│   └── activity/           # Activity log panel
├── lib/
│   ├── db.js               # MongoDB singleton connection
│   ├── socket.js           # Socket.io client instance
│   └── utils.js            # cn() and helpers
├── models/
│   ├── Board.js
│   ├── Column.js
│   └── Card.js
├── hooks/
│   ├── useBoard.js         # TanStack Query board fetcher
│   ├── usePresence.js      # Socket.io presence state
│   └── useOptimisticMove.js # Drag mutation + revert logic
└── server.js               # Custom Next.js + Socket.io server
```

---

## Deployment

SyncBoard is deployed on **Vercel** with **MongoDB Atlas**.

```bash
# Build locally to catch errors before pushing
npm run build

# Deploy via Vercel CLI
vercel --prod
```

Set all environment variables in your Vercel project dashboard under **Settings → Environment Variables**.

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run lint:fix` | Auto-fix ESLint errors |
| `npm run format` | Format all files with Prettier |
| `npm run format:check` | Check formatting without writing |

---
