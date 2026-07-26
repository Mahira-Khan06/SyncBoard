# SyncBoard — Setup Guide

## Step 1 — Install dependencies

```bash
npm install
```

## Step 2 — Set up environment variables

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in:

### MongoDB Atlas
1. Go to [cloud.mongodb.com](https://cloud.mongodb.com)
2. Create a free cluster (M0)
3. Create a database user under **Database Access**
4. Allow access from anywhere under **Network Access** (0.0.0.0/0)
5. Click **Connect** → **Drivers** → copy the connection string
6. Replace `<password>` with your DB user's password
7. Paste as `MONGODB_URI`

### NextAuth Secret
```bash
# Run this and paste the output as NEXTAUTH_SECRET
openssl rand -base64 32
```

### GitHub OAuth
1. Go to [github.com/settings/developers](https://github.com/settings/developers)
2. New OAuth App
3. Homepage URL: `http://localhost:3000`
4. Callback URL: `http://localhost:3000/api/auth/callback/github`
5. Copy Client ID and Client Secret

### Google OAuth
1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a project → APIs & Services → Credentials
3. Create OAuth 2.0 Client ID (Web application)
4. Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google`
5. Copy Client ID and Client Secret

## Step 3 — Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Step 4 — Seed demo data (optional)

```bash
node lib/seed.js
```

This creates a demo board with pre-filled cards.
The console will print the board URL to open directly.

## Step 5 — Deploy to Vercel

### Important: Socket.io on Vercel

Vercel runs serverless functions — they **cannot** hold WebSocket connections.
For full real-time functionality you need a separate Socket.io server.

**Option A (Recommended for portfolio) — Railway**
1. Push your repo to GitHub
2. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub
3. Set all your env vars in Railway dashboard
4. Railway will run `node server.js` and give you a public URL
5. Set `NEXT_PUBLIC_SOCKET_URL` to that Railway URL

**Option B — Split deploy (Next.js on Vercel, Socket.io on Railway)**
1. Deploy Next.js to Vercel normally (it'll work without real-time)
2. Deploy a minimal Socket.io server to Railway
3. Point `NEXT_PUBLIC_SOCKET_URL` at the Railway URL

**Deploying to Vercel:**
```bash
npm install -g vercel
vercel login
vercel --prod
```

Add all env vars in **Vercel Dashboard → Settings → Environment Variables**.
For production, update OAuth callback URLs to your Vercel domain.

## Updating OAuth URLs for production

**GitHub:** `https://yourdomain.vercel.app/api/auth/callback/github`
**Google:** `https://yourdomain.vercel.app/api/auth/callback/google`
**NEXTAUTH_URL:** `https://yourdomain.vercel.app`

## Project structure recap

```
syncboard/
├── app/
│   ├── page.jsx                    ← Landing / sign-in (redirects if authed)
│   ├── dashboard/page.jsx          ← Board list + create
│   ├── board/[boardId]/page.jsx    ← Main Kanban board
│   └── api/                        ← All REST endpoints
├── components/
│   ├── board/                      ← BoardCanvas, KanbanCard, KanbanColumn, MobileBoard
│   ├── presence/                   ← PresenceContext, LockOverlay
│   ├── activity/                   ← ActivityLog
│   ├── dashboard/                  ← BoardCard, CreateBoardModal
│   └── ui/                         ← Button, Badge, Avatar, Toast, Input
├── hooks/
│   ├── useBoard.js                 ← TanStack Query board fetcher
│   └── usePresenceSync.js          ← Socket.io → Query cache sync
├── lib/
│   ├── db.js                       ← MongoDB singleton
│   ├── auth.js                     ← NextAuth v5 config
│   ├── socket.js                   ← Socket.io client singleton
│   ├── utils.js                    ← cn(), getPresenceColor(), getMidPosition()
│   └── seed.js                     ← Demo data script
├── models/                         ← Mongoose schemas (User, Board, Column, Card)
├── server.js                       ← Custom Next.js + Socket.io server
├── middleware.js                   ← Edge auth guard
└── .env.example                    ← All required env vars
```
