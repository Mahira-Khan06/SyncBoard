import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Card from "@/models/Card";

/**
 * PATCH /api/cards/:cardId/move
 *
 * The most important endpoint in SyncBoard — handles the drag-and-drop write.
 *
 * ─── Race Condition Prevention ────────────────────────────────────────────
 *
 * Problem: User A and User B both drag card X at the same moment.
 *   - Both read card X with version: 5
 *   - Both compute a new position
 *   - A's write arrives first → version bumped to 6
 *   - B's write arrives → it sends version: 5, but DB now has version: 6
 *   - findOneAndUpdate({ _id, version: 5 }) finds NOTHING → returns null
 *   - We return 409 Conflict
 *   - B's client reverts the card to its original position (optimistic revert)
 *
 * This is Optimistic Concurrency Control — no locks, no blocking.The "loser" of the race simply retries or reverts, the winner's state wins.
 */
export async function PATCH(request, { params }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { cardId } = await params;
  const { columnId, position, version } = await request.json();

  if (columnId === undefined || position === undefined || version === undefined) {
    return NextResponse.json(
      { error: "columnId, position, and version are required" },
      { status: 400 }
    );
  }

  await connectDB();

  /**
   * Atomic update:
   * - Filter: { _id: cardId, version: <client's version> }
   *   If another user already moved this card, the version won't match → null
   * - Update: set new position/column, increment version
   * - This entire read+write is atomic in MongoDB — no race possible
   */
  const updated = await Card.findOneAndUpdate(
    { _id: cardId, version: Number(version) },
    {
      $set: { columnId, position },
      $inc: { version: 1 },
    },
    { new: true, runValidators: true }
  ).lean();

  if (!updated) {
    // Either card doesn't exist OR version mismatch (race condition lost)
    const exists = await Card.exists({ _id: cardId });
    if (!exists) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }
    // Version mismatch — another user moved this card first
    return NextResponse.json(
      { error: "Version conflict — card was moved by another user" },
      { status: 409 }
    );
  }

  return NextResponse.json({
    ...updated,
    _id: updated._id.toString(),
    boardId: updated.boardId.toString(),
    columnId: updated.columnId.toString(),
  });
}
