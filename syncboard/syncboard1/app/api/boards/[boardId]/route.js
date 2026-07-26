import { NextResponse } from "next/server";
import { getSession } from "@/lib/getSession";
import { connectDB } from "@/lib/db";
import Board from "@/models/Board";
import Column from "@/models/Column";
import Card from "@/models/Card";

export async function GET(request, { params }) {
  const session = await getSession(request);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { boardId } = await params;
  await connectDB();

  const board = await Board.findOne({
    _id: boardId,
    $or: [{ ownerId: session.user.id }, { members: session.user.id }],
  }).lean();

  if (!board) {
    return NextResponse.json({ error: "Board not found" }, { status: 404 });
  }

  const [columns, cards] = await Promise.all([
    Column.find({ boardId }).sort({ position: 1 }).lean(),
    Card.find({ boardId })
      .sort({ columnId: 1, position: 1 })
      .populate("assigneeId", "name email image")
      .lean(),
  ]);

  const normalizedCards = cards.map((c) => ({
    ...c,
    _id: c._id.toString(),
    boardId: c.boardId.toString(),
    columnId: c.columnId.toString(),
    assignee: c.assigneeId
      ? {
          id: c.assigneeId._id.toString(),
          name: c.assigneeId.name,
          image: c.assigneeId.image,
        }
      : null,
  }));

  return NextResponse.json({
    board: { ...board, _id: board._id.toString() },
    columns: columns.map((col) => ({ ...col, _id: col._id.toString(), boardId: col.boardId.toString() })),
    cards: normalizedCards,
  });
}

export async function DELETE(request, { params }) {
  const session = await getSession(request);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { boardId } = await params;
  await connectDB();

  const board = await Board.findOne({ _id: boardId, ownerId: session.user.id });
  if (!board) {
    return NextResponse.json({ error: "Not found or not owner" }, { status: 404 });
  }

  // Cascade delete
  await Promise.all([
    Board.deleteOne({ _id: boardId }),
    Column.deleteMany({ boardId }),
    Card.deleteMany({ boardId }),
  ]);

  return NextResponse.json({ success: true });
}
