import { and, eq, isNotNull, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { activities, boardMembers, boards, cards, columns, users } from "@/db/schema";
import { HttpError } from "@/lib/api";
import { publish } from "@/lib/hub";

export const LOCK_TTL_MS = 30_000;
export const POSITION_STEP = 1024;
const MIN_GAP = 1e-6;

export function lockExpiry() {
  return new Date(Date.now() - LOCK_TTL_MS);
}

function toCard(row) {
  const fresh = row.lockedBy && row.lockedAt && row.lockedAt.getTime() > Date.now() - LOCK_TTL_MS;
  return {
    id: row.id,
    boardId: row.boardId,
    columnId: row.columnId,
    title: row.title,
    description: row.description,
    position: row.position,
    version: row.version,
    createdBy: row.createdBy,
    updatedAt: row.updatedAt.toISOString(),
    lock: fresh ? { userId: row.lockedBy, name: row.lockerName ?? "Someone" } : null,
  };
}

const cardSelect = {
  id: cards.id,
  boardId: cards.boardId,
  columnId: cards.columnId,
  title: cards.title,
  description: cards.description,
  position: cards.position,
  version: cards.version,
  createdBy: cards.createdBy,
  updatedAt: cards.updatedAt,
  lockedBy: cards.lockedBy,
  lockedAt: cards.lockedAt,
  lockerName: users.name,
};

export async function fetchCard(cardId, executor = db) {
  const [row] = await executor
    .select(cardSelect)
    .from(cards)
    .leftJoin(users, eq(users.id, cards.lockedBy))
    .where(eq(cards.id, cardId))
    .limit(1);
  return row ? toCard(row) : null;
}

export async function fetchBoardCards(boardId) {
  const rows = await db
    .select(cardSelect)
    .from(cards)
    .leftJoin(users, eq(users.id, cards.lockedBy))
    .where(eq(cards.boardId, boardId))
    .orderBy(cards.position);
  return rows.map(toCard);
}

/** Single source for both the page (SSR) and GET /api/boards/:id. */
export async function getBoardSnapshot(boardId, userId) {
  const [board] = await db.select().from(boards).where(eq(boards.id, boardId)).limit(1);
  if (!board) return null;
  const [mine] = await db
    .select({ role: boardMembers.role })
    .from(boardMembers)
    .where(and(eq(boardMembers.boardId, boardId), eq(boardMembers.userId, userId)))
    .limit(1);
  if (!mine) return null;

  const actor = alias(users, "actor");
  const [cols, cardList, members, acts] = await Promise.all([
    db.select().from(columns).where(eq(columns.boardId, boardId)).orderBy(columns.position),
    fetchBoardCards(boardId),
    db
      .select({ id: users.id, name: users.name, image: users.image, role: boardMembers.role })
      .from(boardMembers)
      .innerJoin(users, eq(users.id, boardMembers.userId))
      .where(eq(boardMembers.boardId, boardId))
      .orderBy(boardMembers.joinedAt),
    db
      .select({
        id: activities.id,
        type: activities.type,
        message: activities.message,
        createdAt: activities.createdAt,
        userId: activities.userId,
        userName: actor.name,
      })
      .from(activities)
      .leftJoin(actor, eq(actor.id, activities.userId))
      .where(eq(activities.boardId, boardId))
      .orderBy(sql`${activities.id} desc`)
      .limit(50),
  ]);

  return {
    board: { id: board.id, name: board.name, ownerId: board.ownerId },
    role: mine.role,
    columns: cols.map((c) => ({
      id: c.id,
      boardId: c.boardId,
      name: c.name,
      position: c.position,
      wipLimit: c.wipLimit,
    })),
    cards: cardList,
    members,
    activities: acts.map(serializeActivity),
  };
}

export function serializeActivity(a) {
  return {
    id: a.id,
    type: a.type,
    message: a.message,
    userId: a.userId,
    userName: a.userName ?? "Someone",
    createdAt: (a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt)).toISOString(),
  };
}

/** Persist an activity (server-authored, so it can't be spoofed) and push it live. */
export async function logActivity(boardId, user, type, message) {
  const [row] = await db
    .insert(activities)
    .values({ boardId, userId: user.id, type, message: message.slice(0, 300) })
    .returning();
  publish(boardId, "activity", serializeActivity({ ...row, userName: user.name }));
}

export function trunc(s, n = 40) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

/** A card is locked for `userId` if someone else holds a non-expired lock. */
export function assertNotLockedByOther(card, userId) {
  if (card.lock && card.lock.userId !== userId) {
    throw new HttpError(423, `${card.lock.name} is moving this card`);
  }
}

/** Float positions shrink gaps over many inserts; renumber a column when they get too tight. */
export async function rebalanceIfNeeded(columnId, boardId) {
  const rows = await db
    .select({ position: cards.position })
    .from(cards)
    .where(eq(cards.columnId, columnId))
    .orderBy(cards.position);
  let tight = false;
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].position - rows[i - 1].position < MIN_GAP) tight = true;
  }
  if (!tight) return false;
  await db.execute(sql`
    UPDATE cards c SET position = r.rn * ${POSITION_STEP}
    FROM (SELECT id, row_number() OVER (ORDER BY position, created_at) AS rn
          FROM cards WHERE column_id = ${columnId}) r
    WHERE c.id = r.id`);
  publish(boardId, "board:refresh", { reason: "rebalance" });
  return true;
}

export async function releaseUserLocks(boardId, userId) {
  const rows = await db
    .update(cards)
    .set({ lockedBy: null, lockedAt: null })
    .where(and(eq(cards.boardId, boardId), eq(cards.lockedBy, userId), isNotNull(cards.lockedAt)))
    .returning({ id: cards.id });
  for (const r of rows) publish(boardId, "lock", { cardId: r.id, lock: null });
}
