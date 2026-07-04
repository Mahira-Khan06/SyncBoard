import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Card from "@/models/Card";
import Board from "@/models/Board";

export async function POST(request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { boardId, columnId, title, position } = await request.json();

  if (!boardId || !columnId || !title?.trim()) {
    return NextResponse.json({ error: "boardId, columnId, and title are required" }, { status: 400 });
  }

  await connectDB();

  // Verify user has access to this board
  const board = await Board.findOne({
    _id: boardId,
    $or: [{ ownerId: session.user.id }, { members: session.user.id }],
  });
  if (!board) {
    return NextResponse.json({ error: "Board not found" }, { status: 404 });
  }

  const card = await Card.create({
    boardId,
    columnId,
    title: title.trim(),
    position: position ?? Date.now(),
    version: 0,
  });

  return NextResponse.json(
    {
      ...card.toObject(),
      _id: card._id.toString(),
      boardId: card.boardId.toString(),
      columnId: card.columnId.toString(),
    },
    { status: 201 }
  );
}
