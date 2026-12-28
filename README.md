<div align="center">

# SyncBoard

**Real-time collaborative Kanban board**

A full-stack task management application with live board updates, concurrent editing, drag-and-drop interactions and conflict resolution.

<br>

[![Live Demo](https://img.shields.io/badge/Live_Demo-440200?style=for-the-badge&logo=vercel&logoColor=F6EDD2)](YOUR_VERCEL_URL)
[![Next.js](https://img.shields.io/badge/Next.js_16-260B08?style=for-the-badge&logo=nextdotjs&logoColor=F6EDD2)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React_19-552228?style=for-the-badge&logo=react&logoColor=F6EDD2)](https://react.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-593C33?style=for-the-badge&logo=postgresql&logoColor=F6EDD2)](https://www.postgresql.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-895C47?style=for-the-badge&logo=tailwindcss&logoColor=F6EDD2)](https://tailwindcss.com/)

</div>

---

## Overview

SyncBoard provides a shared workspace for organising tasks, managing workflows and tracking team activity. Board updates are distributed through Server-Sent Events (SSE), while optimistic mutations keep interactions responsive during server requests.

## Core Features

| Feature | Implementation |
|:---|:---|
| **Real-time collaboration** | Event-driven synchronisation of cards, columns and board activity. |
| **Live presence** | Displays active members on a shared board. |
| **Drag and drop** | Reorder cards within and across columns using dnd-kit. |
| **Card locking** | Temporary ownership prevents conflicting drag operations. |
| **Optimistic updates** | Immediate UI updates with targeted rollback on failure. |
| **Conflict resolution** | Version-based concurrency control for simultaneous updates. |
| **Work-in-progress limits** | Configurable column capacity enforced through database transactions. |
| **Board sharing** | Member management and time-limited invitation links. |
| **Activity history** | Persistent records of board activity and task movement. |
| **Responsive interface** | Mobile-specific navigation and task movement controls. |

## Technology Stack

| Layer | Technologies |
|:---|:---|
| Frontend | Next.js 16, React 19, Tailwind CSS |
| Backend | Next.js Route Handlers, Node.js |
| Database | PostgreSQL, Neon, Drizzle ORM |
| State Management | TanStack Query |
| Real-time Communication | Server-Sent Events, EventSource API |
| Authentication | Auth.js (NextAuth v5), JWT sessions |
| Interactions | dnd-kit, Lucide React |
| Validation & Testing | Zod, Vitest |
| Deployment | Vercel |

## Concurrency & Synchronisation

### Optimistic Mutations

Card movements update the client-side cache immediately. Successful mutations reconcile the local state with the server response. Failed mutations restore the affected card while preserving changes received for other cards.

### Card Locking

Active drag operations acquire a temporary server-side lock. Locks are renewed every 10 seconds and expire after 30 seconds of inactivity, preventing abandoned interactions from blocking other members indefinitely.

### Version Control

Each card maintains a version number that increments on successful updates. Incoming mutations are checked against the stored version before being committed.

| HTTP Status | Behaviour |
|:---|:---|
| `409 Conflict` | Rejects stale updates and returns the current card state. |
| `422 Unprocessable Entity` | Prevents moves that exceed column capacity. |
| `423 Locked` | Rejects operations on cards locked by another member. |
| `429 Too Many Requests` | Enforces request rate limits. |

### Fractional Ordering

Card positions are calculated using the midpoint between adjacent cards, reducing unnecessary database writes during reordering. Positions are periodically rebalanced when gaps become too small.

## Access Control

- Board-level membership and ownership checks.
- Server-side session validation.
- Expiring invitation tokens with a seven-day validity period.
- Request validation, rate limiting and same-origin checks.
- Content Security Policy and HTTP security headers.

## Testing

Unit tests cover optimistic mutations, selective rollback, stale version handling, concurrent updates, card ordering and lock-related failures.

## Deployment Notes

The hosted demo uses passwordless, unverified email sign-in and is intended for sample data. Live event broadcasting and presence tracking currently operate in memory, with synchronisation scoped to individual server instances.

---

<div align="center">

**SyncBoard**

[Live Application](YOUR_VERCEL_URL) · [GitHub](https://github.com/Mahira-Khan06) · [Report an Issue](https://github.com/Mahira-Khan06/SyncBoard/issues)

</div>
