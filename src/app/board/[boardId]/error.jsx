"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function BoardError({ error, reset }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-5 text-center">
      <h1 className="text-2xl font-bold">This board hit a snag</h1>
      <p className="max-w-sm text-muted">{error?.message ? "Something unexpected happened while rendering the board." : ""}</p>
      <div className="flex gap-2">
        <Button onClick={reset}>Reload board</Button>
        <Link href="/dashboard" className="inline-flex h-10 items-center rounded-xl border border-border px-4 text-sm font-medium hover:bg-porcelain">
          All boards
        </Link>
      </div>
    </main>
  );
}
