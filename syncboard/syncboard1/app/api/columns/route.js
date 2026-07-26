import { NextResponse } from "next/server";
import { getSession } from "@/lib/getSession";
import { connectDB } from "@/lib/db";
import Column from "@/models/Column";
import Board from "@/models/Board";

export async function POST(request) {
  const session = await getSession(request);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { boardId, title, wipLimit } = await request.json();

  if (!boardId || !title?.trim()) {
    return NextResponse.json({ error: "boardId and title are required" }, { status: 400 });
  }

  await connectDB();

  const board = await Board.findOne({
    _id: boardId,
    $or: [{ ownerId: session.user.id }, { members: session.user.id }],
  });
  if (!board) {
    return NextResponse.json({ error: "Board not found" }, { status: 404 });
  }

  // Position: place after the last existing column
  const last = await Column.findOne({ boardId }).sort({ position: -1 }).lean();
  const position = (last?.position ?? 0) + 1000;

  const column = await Column.create({
    boardId,
    title: title.trim(),
    position,
    wipLimit: wipLimit ?? null,
  });

  return NextResponse.json(
    { ...column.toObject(), _id: column._id.toString(), boardId: column.boardId.toString() },
    { status: 201 }
  );
}
