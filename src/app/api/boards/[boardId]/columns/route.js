import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { columns } from "@/db/schema";
import { parseBody, route, uuid } from "@/lib/api";
import { requireMember } from "@/lib/access";
import { POSITION_STEP, logActivity, trunc } from "@/lib/cards";
import { publish } from "@/lib/hub";

const schema = z.object({
  name: z.string().trim().min(1).max(60),
  wipLimit: z.number().int().min(1).max(99).nullable().optional(),
});

export const POST = route(async ({ req, params, user }) => {
  const boardId = uuid(params.boardId);
  await requireMember(boardId, user.id);
  const body = await parseBody(req, schema);
  const [{ max }] = await db
    .select({ max: sql`coalesce(max(${columns.position}), 0)` })
    .from(columns)
    .where(eq(columns.boardId, boardId));
  const [col] = await db
    .insert(columns)
    .values({
      boardId,
      name: body.name,
      wipLimit: body.wipLimit ?? null,
      position: Number(max) + POSITION_STEP,
    })
    .returning();
  const column = { id: col.id, boardId, name: col.name, position: col.position, wipLimit: col.wipLimit };
  publish(boardId, "column:created", { column });
  await logActivity(boardId, user, "column", `added the column “${trunc(col.name)}”`);
  return { column };
});
