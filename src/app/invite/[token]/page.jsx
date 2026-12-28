import Link from "next/link";
import { and, eq, gt } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { boardInvites, boards, users } from "@/db/schema";
import { AppHeader } from "@/components/app-header";
import { AcceptInvite } from "@/components/accept-invite";

export const dynamic = "force-dynamic";

export default async function InvitePage({ params }) {
  const { token } = await params;
  const session = await auth();
  const [invite] = await db
    .select({ boardName: boards.name, inviter: users.name })
    .from(boardInvites)
    .innerJoin(boards, eq(boards.id, boardInvites.boardId))
    .innerJoin(users, eq(users.id, boardInvites.createdBy))
    .where(and(eq(boardInvites.token, token.slice(0, 100)), gt(boardInvites.expiresAt, new Date())))
    .limit(1);

  return (
    <div className="min-h-screen">
      <AppHeader user={session.user} />
      <main className="mx-auto flex max-w-md flex-col items-center px-5 py-16 text-center">
        {invite ? (
          <>
            <p className="text-sm text-muted">{invite.inviter} invited you to collaborate on</p>
            <h1 className="mb-6 mt-1 text-3xl font-bold">{invite.boardName}</h1>
            <AcceptInvite token={token} />
          </>
        ) : (
          <>
            <h1 className="mb-2 text-2xl font-bold">Invite not found</h1>
            <p className="mb-6 text-muted">This link is invalid or has expired. Ask the board owner for a new one.</p>
            <Link href="/dashboard" className="rounded-xl bg-primary px-4 py-2 text-primary-foreground">
              Go to dashboard
            </Link>
          </>
        )}
      </main>
    </div>
  );
}
