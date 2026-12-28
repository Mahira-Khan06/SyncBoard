import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cards, columns } from "@/db/schema";
import { HttpError, parseBody, route } from "@/lib/api";
import { loadCard } from "@/lib/access";
import {
  assertNotLockedByOther,
  fetchCard,
  logActivity,
  rebalanceIfNeeded,
  trunc,
} from "@/lib/cards";
import { publish } from "@/lib/hub";

const schema = z.object({
  columnId: z.string().uuid(),
  // z.number() already rejects NaN; finite() rejects ±Infinity.
  position: z.number().finite().min(-1e12).max(1e12),
  version: z.number().int().min(1),
});

export const POST = route(async ({ req, params, user }) => {
  const { card } = await loadCard(params.cardId, user.id);
  const body = await parseBody(req, schema);

  const current = await fetchCard(card.id);
  assertNotLockedByOther(current, user.id);

  const result = await db.transaction(async (tx) => {
    // Lock the target column row: serialises concurrent moves into it, making the WIP check atomic.
    const [target] = await tx
      .select()
      .from(columns)
      .where(and(eq(columns.id, body.columnId), eq(columns.boardId, card.boardId)))
      .for("update");
    if (!target) throw new HttpError(400, "Target column does not exist on this board");

    if (target.id !== card.columnId && target.wipLimit != null) {
      const [{ count }] = await tx
        .select({ count: sql`count(*)::int` })
        .from(cards)
        .where(eq(cards.columnId, target.id));
      if (count >= target.wipLimit) {
        throw new HttpError(422, `“${target.name}” is at its WIP limit (${target.wipLimit})`);
      }
    }

    // Optimistic concurrency: the version in the WHERE clause is the whole trick.
    const moved = await tx
      .update(cards)
      .set({
        columnId: target.id,
        position: body.position,
        version: sql`${cards.version} + 1`,
        lockedBy: null,
        lockedAt: null,
        updatedAt: new Date(),
      })
      .where(and(eq(cards.id, card.id), eq(cards.version, body.version)))
      .returning({ id: cards.id });
    if (moved.length === 0) return { conflict: true, target };
    return { conflict: false, target };
  });

  if (result.conflict) {
    throw new HttpError(409, "Someone else moved or edited this card first. Your move was reverted.", {
      current: await fetchCard(card.id),
    });
  }

  const fresh = await fetchCard(card.id);
  // Broadcast only after the DB write has committed.
  publish(card.boardId, "card:moved", { card: fresh, fromColumnId: card.columnId });
  if (card.columnId !== fresh.columnId) {
    await logActivity(
      card.boardId,
      user,
      "move",
      `moved “${trunc(fresh.title)}” to ${result.target.name}`,
    );
  }
  await rebalanceIfNeeded(fresh.columnId, card.boardId);
  return { card: fresh };
});
