import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cards, columns } from "@/db/schema";
import { HttpError, parseBody, route } from "@/lib/api";
import { loadColumn } from "@/lib/access";
import { POSITION_STEP, fetchCard, logActivity, trunc } from "@/lib/cards";
import { publish } from "@/lib/hub";

const schema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional(),
});

export const POST = route(async ({ req, params, user }) => {
  const { column } = await loadColumn(params.columnId, user.id);
  const body = await parseBody(req, schema);

  const id = await db.transaction(async (tx) => {
    // Row lock on the column serialises concurrent creates/moves so the WIP check is race-free.
    const [col] = await tx.select().from(columns).where(eq(columns.id, column.id)).for("update");
    const [{ count, max }] = await tx
      .select({
        count: sql`count(*)::int`,
        max: sql`coalesce(max(${cards.position}), 0)`,
      })
      .from(cards)
      .where(eq(cards.columnId, column.id));
    if (col.wipLimit != null && count >= col.wipLimit) {
      throw new HttpError(422, `“${col.name}” is at its WIP limit (${col.wipLimit})`);
    }
    const [row] = await tx
      .insert(cards)
      .values({
        boardId: column.boardId,
        columnId: column.id,
        title: body.title,
        description: body.description ?? "",
        position: Number(max) + POSITION_STEP,
        createdBy: user.id,
      })
      .returning({ id: cards.id });
    return row.id;
  });

  const card = await fetchCard(id);
  publish(column.boardId, "card:created", { card });
  await logActivity(column.boardId, user, "card", `created “${trunc(card.title)}” in ${column.name}`);
  return { card };
});
