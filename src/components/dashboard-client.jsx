"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { LayoutGrid, Plus, Trash2, Users } from "lucide-react";
import { api } from "@/lib/apiClient";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export function DashboardClient({ userName }) {
  const qc = useQueryClient();
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState("");

  const { data, isLoading, error } = useQuery({ queryKey: ["boards"], queryFn: api.listBoards });

  const create = useMutation({
    mutationFn: () => api.createBoard(name.trim()),
    onSuccess: ({ board }) => {
      setName("");
      qc.invalidateQueries({ queryKey: ["boards"] });
      router.push(`/board/${board.id}`);
    },
    onError: (e) => toast({ variant: "error", title: "Couldn't create board", description: e.message }),
  });

  const remove = useMutation({
    mutationFn: (id) => api.deleteBoard(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["boards"] });
      toast({ variant: "success", title: "Board deleted" });
    },
    onError: (e) => toast({ variant: "error", title: "Couldn't delete", description: e.message }),
  });

  const boards = data?.boards ?? [];

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Hi {userName?.split(" ")[0] ?? "there"} 👋</h1>
      <p className="mb-6 text-muted">Pick a board or start a new one.</p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) create.mutate();
        }}
        className="mb-8 flex flex-col gap-2 rounded-2xl border border-border bg-surface p-3 sm:flex-row"
      >
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New board name, e.g. Q3 launch"
          maxLength={80}
          aria-label="New board name"
        />
        <Button type="submit" disabled={!name.trim() || create.isPending} className="justify-center">
          <Plus className="h-4 w-4" /> {create.isPending ? "Creating…" : "Create board"}
        </Button>
      </form>

      {isLoading && <p className="text-muted">Loading boards…</p>}
      {error && <p className="text-danger">Couldn’t load boards: {error.message}</p>}
      {!isLoading && boards.length === 0 && !error && (
        <div className="rounded-3xl border border-dashed border-stone p-10 text-center text-muted">
          <LayoutGrid className="mx-auto mb-2 h-8 w-8 text-rosewood" />
          No boards yet — create your first one above.
        </div>
      )}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {boards.map((b, i) => (
          <li
            key={b.id}
            className="group relative overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="h-2" style={{ background: ["#C4A69B", "#A3AE9A", "#8FA1B2", "#E8C5C0", "#BAB8A2"][i % 5] }} />
            <Link href={`/board/${b.id}`} className="block p-4">
              <h2 className="truncate pr-8 text-lg font-semibold">{b.name}</h2>
              <p className="mt-1 text-xs text-muted">Created {formatDistanceToNow(new Date(b.createdAt), { addSuffix: true })}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Badge tone="neutral">{b.cardCount} cards</Badge>
                <Badge tone="info">
                  <Users className="h-3 w-3" /> {b.memberCount}
                </Badge>
                {b.role === "owner" ? <Badge tone="warn">Owner</Badge> : <Badge tone="ok">Member</Badge>}
              </div>
            </Link>
            {b.role === "owner" && (
              <button
                onClick={() => {
                  if (confirm(`Delete “${b.name}” and all its cards? This can't be undone.`)) remove.mutate(b.id);
                }}
                className="absolute right-2 top-5 cursor-pointer rounded-lg p-1.5 text-muted opacity-0 hover:bg-peony hover:text-danger focus:opacity-100 group-hover:opacity-100"
                aria-label={`Delete ${b.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
