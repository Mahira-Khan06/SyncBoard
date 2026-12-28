import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { boards } from "@/db/schema";
import { HttpError, parseBody, route, uuid } from "@/lib/api";
import { requireMember, requireOwner } from "@/lib/access";
import { getBoardSnapshot, logActivity } from "@/lib/cards";
import { kick, publish } from "@/lib/hub";

export const dynamic = "force-dynamic";

export const GET = route(async ({ params, user }) => {
  const boardId = uuid(params.boardId);
  await requireMember(boardId, user.id);
  const snap = await getBoardSnapshot(boardId, user.id);
  if (!snap) throw new HttpError(404, "Board not found");
  return snap;
});

const patchSchema = z.object({ name: z.string().trim().min(1).max(80) });

export const PATCH = route(async ({ req, params, user }) => {
  const boardId = uuid(params.boardId);
  await requireOwner(boardId, user.id);
  const { name } = await parseBody(req, patchSchema);
  await db.update(boards).set({ name }).where(eq(boards.id, boardId));
  publish(boardId, "board:refresh", { reason: "renamed" });
  await logActivity(boardId, user, "board", `renamed the board to “${name}”`);
  return { ok: true };
});

export const DELETE = route(async ({ params, user }) => {
  const boardId = uuid(params.boardId);
  await requireOwner(boardId, user.id);
  // Columns, cards, members, invites and activities are removed by ON DELETE CASCADE
  // inside this single statement, so a failure can't leave orphans behind.
  await db.delete(boards).where(eq(boards.id, boardId));
  publish(boardId, "board:deleted", {});
  kick(boardId);
  return { ok: true };
});
