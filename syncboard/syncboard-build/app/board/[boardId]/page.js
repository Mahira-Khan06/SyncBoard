"use client";
import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PresenceProvider } from "@/components/presence/PresenceContext";
import { ToastProvider } from "@/components/ui/toast";
import { BoardHeader } from "@/components/board/BoardHeader";
import { BoardCanvas } from "@/components/board/BoardCanvas";
import { MobileBoard } from "@/components/board/MobileBoard";
import { ActivityLog } from "@/components/activity/ActivityLog";
import { useBoard } from "@/hooks/useBoard";
import { usePresenceSync } from "@/hooks/usePresenceSync";
import { getSocket } from "@/lib/socket";
import { Loader2 } from "lucide-react";

const queryClient = new QueryClient();

export default function BoardPageWrapper() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BoardPage />
      </ToastProvider>
    </QueryClientProvider>
  );
}

function BoardPage() {
  const { boardId } = useParams();
  const [currentUser, setCurrentUser] = useState(null);
  const [activityLog, setActivityLog] = useState([]);
  const [isMobile, setIsMobile] = useState(false);
  const [socket, setSocket] = useState(null);

  const { data, isLoading, isError } = useBoard(boardId);

  // Detect mobile
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Fetch session
  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((d) => {
        if (d?.user) setCurrentUser({ ...d.user, id: d.user.id ?? d.user.email });
      });
  }, []);

  // Socket setup
  useEffect(() => {
    if (!boardId || !currentUser) return;
    const s = getSocket();
    setSocket(s);
  }, [boardId, currentUser]);

  // Sync other users' moves into our TanStack Query cache
  usePresenceSync({ socket, boardId });

  // Activity log listeners
  const addActivity = useCallback((entry) => {
    setActivityLog((prev) => [
      ...prev.slice(-49),
      { id: Math.random().toString(36).slice(2), ...entry, timestamp: new Date() },
    ]);
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.on("card:moved:broadcast", (e) => {
      addActivity({ action: "moved", cardTitle: e.cardTitle, toColumn: e.toColumn, user: e.user });
    });
    socket.on("card:created:broadcast", (e) => {
      addActivity({ action: "created", cardTitle: e.cardTitle, user: e.user });
    });

    return () => {
      socket.off("card:moved:broadcast");
      socket.off("card:created:broadcast");
    };
  }, [socket, addActivity]);

  if (!currentUser || isLoading) return <LoadingScreen />;
  if (isError || !data) return <ErrorScreen />;

  const { board, columns, cards } = data;

  return (
    <PresenceProvider boardId={boardId} currentUser={currentUser}>
      <div className="flex flex-col h-screen overflow-hidden">
        <BoardHeader board={board} />

        {isMobile ? (
          /* Mobile: single column, no DnD */
          <div className="flex-1 overflow-hidden">
            <MobileBoard
              columns={columns}
              cards={cards}
              currentUser={currentUser}
              snapBackCards={[]}
              onCardUpdate={async (cardId, updates) => {
                await fetch(`/api/cards/${cardId}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(updates),
                });
              }}
              onCardCreate={async (columnId, title) => {
                await fetch("/api/cards", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ boardId, columnId, title, position: Date.now() }),
                });
              }}
            />
          </div>
        ) : (
          /* Desktop: full DnD board + activity log */
          <div className="flex flex-1 overflow-hidden gap-0">
            <div className="flex-1 overflow-hidden">
              <BoardCanvas
                board={board}
                columns={columns}
                cards={cards}
                currentUser={currentUser}
              />
            </div>
            <div className="py-4 pr-4">
              <ActivityLog entries={activityLog} />
            </div>
          </div>
        )}
      </div>
    </PresenceProvider>
  );
}

function LoadingScreen() {
  return (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center space-y-3">
        <Loader2 size={28} className="animate-spin mx-auto" style={{ color: "hsl(263 70% 65%)" }} />
        <p className="text-sm" style={{ color: "hsl(215 16% 57%)" }}>
          Loading board...
        </p>
      </div>
    </div>
  );
}

function ErrorScreen() {
  return (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center space-y-2">
        <p className="font-medium" style={{ color: "hsl(0 63% 65%)" }}>
          Board not found
        </p>
        <a href="/dashboard" className="text-sm hover:underline" style={{ color: "hsl(263 70% 65%)" }}>
          Back to dashboard
        </a>
      </div>
    </div>
  );
}
