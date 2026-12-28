import { randomBytes } from "node:crypto";
import { db } from "@/db";
import { boardInvites } from "@/db/schema";
import { route, uuid } from "@/lib/api";
import { requireOwner } from "@/lib/access";

const WEEK = 7 * 24 * 60 * 60 * 1000;

export const POST = route(
  async ({ params, user }) => {
    const boardId = uuid(params.boardId);
    await requireOwner(boardId, user.id);
    const token = randomBytes(24).toString("base64url");
    await db.insert(boardInvites).values({
      boardId,
      token,
      createdBy: user.id,
      expiresAt: new Date(Date.now() + WEEK),
    });
    return { token, path: `/invite/${token}`, expiresInDays: 7 };
  },
  { max: 20, rateKey: "invite" },
);
