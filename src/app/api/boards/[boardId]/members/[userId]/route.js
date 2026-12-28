import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { boardMembers, users } from "@/db/schema";
import { HttpError, route, uuid } from "@/lib/api";
import { requireMember } from "@/lib/access";
import { logActivity, releaseUserLocks } from "@/lib/cards";
import { kick, publish } from "@/lib/hub";

/** Owner removes anyone; a member can remove themselves (leave). The owner can't be removed. */
export const DELETE = route(async ({ params, user }) => {
  const boardId = uuid(params.boardId);
  const targetId = uuid(params.userId);
  const role = await requireMember(boardId, user.id);
  if (targetId !== user.id && role !== "owner") throw new HttpError(403, "Only the owner can remove members");

  const [target] = await db
    .select({ role: boardMembers.role, name: users.name })
    .from(boardMembers)
    .innerJoin(users, eq(users.id, boardMembers.userId))
    .where(and(eq(boardMembers.boardId, boardId), eq(boardMembers.userId, targetId)))
    .limit(1);
  if (!target) throw new HttpError(404, "Member not found");
  if (target.role === "owner") throw new HttpError(400, "The owner can't leave their own board");

  await db.delete(boardMembers).where(and(eq(boardMembers.boardId, boardId), eq(boardMembers.userId, targetId)));
  await releaseUserLocks(boardId, targetId);
  kick(boardId, targetId);
  publish(boardId, "members:changed", {});
  await logActivity(boardId, user, "member", targetId === user.id ? "left the board" : `removed ${target.name}`);
  return { ok: true };
});
