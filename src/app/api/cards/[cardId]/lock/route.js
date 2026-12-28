import { and, eq, isNull, lt, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cards } from "@/db/schema";
import { HttpError, parseBody, route } from "@/lib/api";
import { loadCard } from "@/lib/access";
import { fetchCard, lockExpiry } from "@/lib/cards";
import { publish } from "@/lib/hub";

const schema = z.object({ action: z.enum(["acquire", "heartbeat", "release"]) });

/**
 * Server-side soft locks stored on the card. Acquire is a single atomic UPDATE, and
 * move/edit/delete reject (423) while someone else holds a fresh lock.
 */
export const POST = route(
  async ({ req, params, user }) => {
    const { card } = await loadCard(params.cardId, user.id);
    const { action } = await parseBody(req, schema);

    if (action === "release") {
      const rows = await db
        .update(cards)
        .set({ lockedBy: null, lockedAt: null })
        .where(and(eq(cards.id, card.id), eq(cards.lockedBy, user.id)))
        .returning({ id: cards.id });
      if (rows.length) publish(card.boardId, "lock", { cardId: card.id, lock: null });
      return { ok: true };
    }

    const rows = await db
      .update(cards)
      .set({ lockedBy: user.id, lockedAt: new Date() })
      .where(
        and(
          eq(cards.id, card.id),
          or(isNull(cards.lockedBy), eq(cards.lockedBy, user.id), lt(cards.lockedAt, lockExpiry())),
        ),
      )
      .returning({ id: cards.id });
    if (rows.length === 0) {
      const now = await fetchCard(card.id);
      throw new HttpError(423, `${now?.lock?.name ?? "Someone"} is moving this card`);
    }
    if (action === "acquire") {
      publish(card.boardId, "lock", { cardId: card.id, lock: { userId: user.id, name: user.name } });
    }
    return { ok: true };
  },
  { max: 600, rateKey: "lock" },
);
