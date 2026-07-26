import { NextResponse } from "next/server";
import { getSession } from "@/lib/getSession";
import { connectDB } from "@/lib/db";
import Column from "@/models/Column";
import Card from "@/models/Card";

export async function PATCH(request, { params }) {
  const session = await getSession(request);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { columnId } = await params;
  const updates = await request.json();

  const allowed = ["title", "wipLimit", "color"];
  const safeUpdates = {};
  for (const key of allowed) {
    if (key in updates) safeUpdates[key] = updates[key];
  }

  await connectDB();

  const column = await Column.findByIdAndUpdate(
    columnId,
    { $set: safeUpdates },
    { new: true, runValidators: true }
  ).lean();

  if (!column) {
    return NextResponse.json({ error: "Column not found" }, { status: 404 });
  }

  return NextResponse.json({
    ...column,
    _id: column._id.toString(),
    boardId: column.boardId.toString(),
  });
}

export async function DELETE(request, { params }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { columnId } = await params;
  await connectDB();

  const column = await Column.findByIdAndDelete(columnId).lean();
  if (!column) {
    return NextResponse.json({ error: "Column not found" }, { status: 404 });
  }

  await Card.deleteMany({ columnId });

  return NextResponse.json({ success: true });
}
