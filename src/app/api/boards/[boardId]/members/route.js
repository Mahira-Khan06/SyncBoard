import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { boardMembers, users } from "@/db/schema";
import { HttpError, parseBody, route, uuid } from "@/lib/api";
import { requireOwner } from "@/lib/access";
import { logActivity } from "@/lib/cards";
import { publish } from "@/lib/hub";

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(200) });

/** Owner adds an existing user by e-mail. (For people who haven't signed up yet, use an invite link.) */
export const POST = route(
  async ({ req, params, user }) => {
    const boardId = uuid(params.boardId);
    await requireOwner(boardId, user.id);
    const { email } = await parseBody(req, schema);
    const [target] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    // Deliberately vague so the endpoint can't be used to enumerate accounts.
    if (!target) throw new HttpError(404, "No SyncBoard user with that e-mail has signed in yet. Share an invite link instead.");
    await db.insert(boardMembers).values({ boardId, userId: target.id }).onConflictDoNothing();
    publish(boardId, "members:changed", {});
    await logActivity(boardId, user, "member", `added ${target.name} to the board`);
    return { ok: true };
  },
  { max: 30, rateKey: "member-add" },
);
