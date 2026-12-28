import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { boardInvites, boardMembers } from "@/db/schema";
import { HttpError, route } from "@/lib/api";
import { logActivity } from "@/lib/cards";
import { publish } from "@/lib/hub";

export const POST = route(
  async ({ params, user }) => {
    const token = String(params.token ?? "");
    if (token.length < 16 || token.length > 100) throw new HttpError(404, "Invite not found or expired");
    const [invite] = await db
      .select()
      .from(boardInvites)
      .where(and(eq(boardInvites.token, token), gt(boardInvites.expiresAt, new Date())))
      .limit(1);
    if (!invite) throw new HttpError(404, "Invite not found or expired");

    const inserted = await db
      .insert(boardMembers)
      .values({ boardId: invite.boardId, userId: user.id })
      .onConflictDoNothing()
      .returning({ userId: boardMembers.userId });
    if (inserted.length) {
      publish(invite.boardId, "members:changed", {});
      await logActivity(invite.boardId, user, "member", "joined the board");
    }
    return { boardId: invite.boardId };
  },
  { max: 20, rateKey: "invite-accept" },
);
