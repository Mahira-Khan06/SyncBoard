import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { boardMembers, boards, cards, columns } from "@/db/schema";
import { HttpError, uuid } from "@/lib/api";

/** Returns "owner" | "member" | null. */
export async function getRole(boardId, userId) {
  const [m] = await db
    .select({ role: boardMembers.role })
    .from(boardMembers)
    .where(and(eq(boardMembers.boardId, boardId), eq(boardMembers.userId, userId)))
    .limit(1);
  return m?.role ?? null;
}

/** Non-members get 404 so board ids can't be probed. */
export async function requireMember(boardId, userId) {
  const role = await getRole(uuid(boardId), userId);
  if (!role) throw new HttpError(404, "Board not found");
  return role;
}

export async function requireOwner(boardId, userId) {
  const role = await requireMember(boardId, userId);
  if (role !== "owner") throw new HttpError(403, "Only the board owner can do that");
  return role;
}

export async function getBoardOrThrow(boardId) {
  const [b] = await db.select().from(boards).where(eq(boards.id, boardId)).limit(1);
  if (!b) throw new HttpError(404, "Board not found");
  return b;
}

/** Card lookup + membership check in one step; the fix for the card-id IDOR. */
export async function loadCard(cardId, userId) {
  const [card] = await db.select().from(cards).where(eq(cards.id, uuid(cardId))).limit(1);
  if (!card) throw new HttpError(404, "Card not found");
  const role = await getRole(card.boardId, userId);
  if (!role) throw new HttpError(404, "Card not found");
  return { card, role };
}

export async function loadColumn(columnId, userId) {
  const [col] = await db.select().from(columns).where(eq(columns.id, uuid(columnId))).limit(1);
  if (!col) throw new HttpError(404, "Column not found");
  const role = await getRole(col.boardId, userId);
  if (!role) throw new HttpError(404, "Column not found");
  return { column: col, role };
}
