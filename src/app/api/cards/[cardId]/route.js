import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cards } from "@/db/schema";
import { HttpError, parseBody, route } from "@/lib/api";
import { loadCard } from "@/lib/access";
import { assertNotLockedByOther, fetchCard, logActivity, trunc } from "@/lib/cards";
import { publish } from "@/lib/hub";

const schema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().max(5000).optional(),
    version: z.number().int().min(1),
  })
  .refine((v) => v.title !== undefined || v.description !== undefined, "Nothing to update");

export const PATCH = route(async ({ req, params, user }) => {
  const { card } = await loadCard(params.cardId, user.id);
  const body = await parseBody(req, schema);
  assertNotLockedByOther(await fetchCard(card.id), user.id);

  // Optimistic concurrency: only succeeds if nobody changed the card since `version`.
  const updated = await db
    .update(cards)
    .set({
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      version: body.version + 1,
      updatedAt: new Date(),
    })
    .where(and(eq(cards.id, card.id), eq(cards.version, body.version)))
    .returning({ id: cards.id });

  if (updated.length === 0) {
    throw new HttpError(409, "Someone else edited this card first. Showing their version.", {
      current: await fetchCard(card.id),
    });
  }
  const fresh = await fetchCard(card.id);
  publish(card.boardId, "card:updated", { card: fresh });
  await logActivity(card.boardId, user, "card", `edited “${trunc(fresh.title)}”`);
  return { card: fresh };
});

export const DELETE = route(async ({ params, user }) => {
  const { card } = await loadCard(params.cardId, user.id);
  assertNotLockedByOther(await fetchCard(card.id), user.id);
  await db.delete(cards).where(eq(cards.id, card.id));
  publish(card.boardId, "card:deleted", { cardId: card.id });
  await logActivity(card.boardId, user, "card", `deleted “${trunc(card.title)}”`);
  return { ok: true };
});
