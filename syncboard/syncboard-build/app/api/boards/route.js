import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Board from "@/models/Board";
import Column from "@/models/Column";

/**
 * GET /api/boards — list all boards the current user owns or is a member of
 * POST /api/boards — create a new board with default columns
 */

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const boards = await Board.find({
    $or: [
      { ownerId: session.user.id },
      { members: session.user.id },
    ],
  })
    .sort({ createdAt: -1 })
    .lean();

  return NextResponse.json(boards);
}

export async function POST(request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name } = await request.json();
  if (!name?.trim()) {
    return NextResponse.json({ error: "Board name is required" }, { status: 400 });
  }

  await connectDB();

  // Create board
  const board = await Board.create({
    name: name.trim(),
    ownerId: session.user.id,
    members: [],
  });

  await Column.insertMany([
    { boardId: board._id, title: "To Do",       position: 1000, wipLimit: null },
    { boardId: board._id, title: "In Progress", position: 2000, wipLimit: 3 },
    { boardId: board._id, title: "Done",        position: 3000, wipLimit: null },
  ]);

  return NextResponse.json(board, { status: 201 });
}
