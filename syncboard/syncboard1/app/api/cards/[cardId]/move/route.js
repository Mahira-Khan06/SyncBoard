import { NextResponse } from "next/server";
import { getSession } from "@/lib/getSession";
import { connectDB } from "@/lib/db";
import Card from "@/models/Card";

export async function PATCH(request, { params }) {
  const session = await getSession(request);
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
    const exists = await Card.exists({ _id: cardId });
    if (!exists) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }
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
