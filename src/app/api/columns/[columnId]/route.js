import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cards, columns } from "@/db/schema";
import { parseBody, route } from "@/lib/api";
import { loadColumn } from "@/lib/access";
import { logActivity, trunc } from "@/lib/cards";
import { publish } from "@/lib/hub";

const schema = z
  .object({
    name: z.string().trim().min(1).max(60).optional(),
    wipLimit: z.number().int().min(1).max(99).nullable().optional(),
  })
  .refine((v) => v.name !== undefined || v.wipLimit !== undefined, "Nothing to update");

export const PATCH = route(async ({ req, params, user }) => {
  const { column } = await loadColumn(params.columnId, user.id);
  const body = await parseBody(req, schema);
  const [row] = await db
    .update(columns)
    .set({
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.wipLimit !== undefined ? { wipLimit: body.wipLimit } : {}),
    })
    .where(eq(columns.id, column.id))
    .returning();
  const out = {
    id: row.id,
    boardId: row.boardId,
    name: row.name,
    position: row.position,
    wipLimit: row.wipLimit,
  };
  publish(row.boardId, "column:updated", { column: out });
  await logActivity(row.boardId, user, "column", `updated the column “${trunc(row.name)}”`);
  return { column: out };
});

export const DELETE = route(async ({ params, user }) => {
  const { column } = await loadColumn(params.columnId, user.id);
  // Cards go with the column via ON DELETE CASCADE in the same statement.
  const removed = await db.transaction(async (tx) => {
    const gone = await tx.delete(cards).where(eq(cards.columnId, column.id)).returning({ id: cards.id });
    await tx.delete(columns).where(eq(columns.id, column.id));
    return gone;
  });
  publish(column.boardId, "column:deleted", { columnId: column.id, cardIds: removed.map((r) => r.id) });
  await logActivity(
    column.boardId,
    user,
    "column",
    `deleted the column “${trunc(column.name)}” (${removed.length} cards)`,
  );
  return { ok: true };
});
