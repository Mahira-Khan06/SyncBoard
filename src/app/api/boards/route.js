import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { activities, boardMembers, boards, columns } from "@/db/schema";
import { parseBody, route } from "@/lib/api";
import { POSITION_STEP } from "@/lib/cards";

export const dynamic = "force-dynamic";

export const GET = route(async ({ user }) => {
  const rows = await db
    .select({
      id: boards.id,
      name: boards.name,
      ownerId: boards.ownerId,
      createdAt: boards.createdAt,
      role: boardMembers.role,
      memberCount: sql`(select count(*)::int from board_members bm where bm.board_id = ${boards.id})`,
      cardCount: sql`(select count(*)::int from cards c where c.board_id = ${boards.id})`,
    })
    .from(boardMembers)
    .innerJoin(boards, eq(boards.id, boardMembers.boardId))
    .where(eq(boardMembers.userId, user.id))
    .orderBy(desc(boards.createdAt));
  return { boards: rows };
});

const createSchema = z.object({ name: z.string().trim().min(1).max(80) });

export const POST = route(
  async ({ req, user }) => {
    const { name } = await parseBody(req, createSchema);
    // Board + owner membership + default columns + first activity commit together or not at all.
    const board = await db.transaction(async (tx) => {
      const [b] = await tx.insert(boards).values({ name, ownerId: user.id }).returning();
      await tx.insert(boardMembers).values({ boardId: b.id, userId: user.id, role: "owner" });
      await tx.insert(columns).values([
        { boardId: b.id, name: "To do", position: POSITION_STEP },
        { boardId: b.id, name: "In progress", position: POSITION_STEP * 2, wipLimit: 3 },
        { boardId: b.id, name: "Done", position: POSITION_STEP * 3 },
      ]);
      await tx.insert(activities).values({
        boardId: b.id,
        userId: user.id,
        type: "board",
        message: `created the board “${name}”`,
      });
      return b;
    });
    return { board: { id: board.id, name: board.name } };
  },
  { max: 20, rateKey: "board-create" },
);
