"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CreateBoardModal } from "@/components/dashboard/CreateBoardModal";
import { BoardCard } from "@/components/dashboard/BoardCard";
import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Plus, LogOut, Layers, Loader2 } from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    // Fetch session
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((data) => {
        if (!data?.user) {
          router.replace("/");
          return;
        }
        setUser(data.user);
        return fetch("/api/boards");
      })
      .then((r) => r?.json())
      .then((data) => {
        if (Array.isArray(data)) setBoards(data);
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function handleCreateBoard(name) {
    setCreating(true);
    try {
      const res = await fetch("/api/boards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error("Failed");
      const board = await res.json();
      router.push(`/board/${board._id}`);
    } catch {
      setCreating(false);
    }
  }

  async function handleDeleteBoard(boardId) {
    await fetch(`/api/boards/${boardId}`, { method: "DELETE" });
    setBoards((prev) => prev.filter((b) => b._id !== boardId));
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="animate-spin text-violet-400" size={28} />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: "hsl(224 71% 4%)" }}>
      {/* Top nav */}
      <nav
        className="flex items-center gap-4 px-6 py-3 sticky top-0 z-10"
        style={{
          background: "hsl(224 71% 5%)",
          borderBottom: "1px solid hsl(216 34% 17%)",
        }}
      >
        <span className="text-lg font-bold">
          Sync<span style={{ color: "hsl(263 70% 65%)" }}>Board</span>
        </span>
        <div className="flex-1" />
        <div className="flex items-center gap-3">
          {user && <UserAvatar user={{ ...user, id: user.email }} size="sm" />}
          <span className="text-sm" style={{ color: "hsl(215 16% 57%)" }}>
            {user?.name}
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => fetch("/api/auth/signout", { method: "POST" }).then(() => router.replace("/"))}
            title="Sign out"
          >
            <LogOut size={16} />
          </Button>
        </div>
      </nav>

      {/* Main content */}
      <main className="max-w-6xl mx-auto px-6 py-10">
        {/* Header row */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "hsl(213 31% 91%)" }}>
              Your Boards
            </h1>
            <p className="text-sm mt-1" style={{ color: "hsl(215 16% 57%)" }}>
              {boards.length === 0
                ? "Create your first board to get started"
                : `${boards.length} board${boards.length !== 1 ? "s" : ""}`}
            </p>
          </div>
          <Button onClick={() => setShowCreate(true)} className="gap-2">
            <Plus size={16} />
            New Board
          </Button>
        </div>

        {/* Boards grid */}
        {boards.length === 0 ? (
          <EmptyState onCreateClick={() => setShowCreate(true)} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {boards.map((board) => (
              <BoardCard
                key={board._id}
                board={board}
                onOpen={() => router.push(`/board/${board._id}`)}
                onDelete={() => handleDeleteBoard(board._id)}
              />
            ))}
            {/* Create new board tile */}
            <button
              onClick={() => setShowCreate(true)}
              className="rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 h-36 transition-colors group"
              style={{ borderColor: "hsl(216 34% 22%)" }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = "hsl(263 70% 50%)")}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = "hsl(216 34% 22%)")}
            >
              <Plus size={22} style={{ color: "hsl(215 16% 50%)" }} className="group-hover:text-violet-400 transition-colors" />
              <span className="text-sm" style={{ color: "hsl(215 16% 50%)" }}>
                New board
              </span>
            </button>
          </div>
        )}
      </main>

      {/* Create board modal */}
      {showCreate && (
        <CreateBoardModal
          onClose={() => setShowCreate(false)}
          onCreate={handleCreateBoard}
          loading={creating}
        />
      )}
    </div>
  );
}

function EmptyState({ onCreateClick }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
        style={{ background: "hsl(263 70% 65% / 0.1)", border: "1px solid hsl(263 70% 65% / 0.2)" }}
      >
        <Layers size={28} style={{ color: "hsl(263 70% 65%)" }} />
      </div>
      <h2 className="text-lg font-semibold mb-2" style={{ color: "hsl(213 31% 91%)" }}>
        No boards yet
      </h2>
      <p className="text-sm mb-6 max-w-xs" style={{ color: "hsl(215 16% 57%)" }}>
        Create your first board to start organizing tasks with your team in real-time.
      </p>
      <Button onClick={onCreateClick} className="gap-2">
        <Plus size={16} />
        Create your first board
      </Button>
    </div>
  );
}
