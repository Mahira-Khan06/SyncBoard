import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { BoardCanvas } from "@/components/board/board-canvas";
import { getBoardSnapshot } from "@/lib/cards";

export const dynamic = "force-dynamic";

export default async function BoardPage({ params }) {
  const { boardId } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect(`/signin?callbackUrl=/board/${encodeURIComponent(boardId)}`);
  if (!z.string().uuid().safeParse(boardId).success) notFound();

  const snapshot = await getBoardSnapshot(boardId, session.user.id);
  if (!snapshot) notFound();

  const me = { id: session.user.id, name: session.user.name, image: session.user.image ?? null };
  return <BoardCanvas boardId={boardId} initialData={snapshot} me={me} />;
}
