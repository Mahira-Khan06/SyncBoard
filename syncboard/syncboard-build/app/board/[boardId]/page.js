"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { PresenceProvider } from "@/components/presence/PresenceContext";
import { ToastProvider } from "@/components/ui/toast";
import { BoardHeader } from "@/components/board/BoardHeader";
import { BoardCanvas } from "@/components/board/BoardCanvas";
import { ActivityLog } from "@/components/activity/ActivityLog";
import { getSocket } from "@/lib/socket";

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

  // Fetch session / current user
  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((data) => {
        if (data?.user) setCurrentUser({ ...data.user, id: data.user.email });
      });
  }, []);

  // Fetch board data (columns + cards)
  const { data, isLoading, isError } = useQuery({
    queryKey: ["board", boardId],
    queryFn: () => fetch(`/api/boards/${boardId}`).then((r) => r.json()),
    enabled: !!boardId,
    staleTime: 30000,
  });

  // Listen for real-time card:moved events
  useEffect(() => {
    if (!boardId || !currentUser) return;
    const socket = getSocket();

    socket.on("card:moved:broadcast", (event) => {
      setActivityLog((prev) => [
        ...prev.slice(-49), // keep last 50
        {
          id: Math.random().toString(36).slice(2),
          action: "moved",
          cardTitle: event.cardTitle,
          toColumn: event.toColumn,
          user: event.user,
          timestamp: new Date(),
        },
      ]);
    });

    socket.on("card:created:broadcast", (event) => {
      setActivityLog((prev) => [
        ...prev.slice(-49),
        {
          id: Math.random().toString(36).slice(2),
          action: "created",
          cardTitle: event.cardTitle,
          user: event.user,
          timestamp: new Date(),
        },
      ]);
    });

    return () => {
      socket.off("card:moved:broadcast");
      socket.off("card:created:broadcast");
    };
  }, [boardId, currentUser]);

  if (!currentUser || isLoading) {
    return <LoadingScreen />;
  }

  if (isError || !data) {
    return <ErrorScreen />;
  }

  const { board, columns, cards } = data;

  return (
    <PresenceProvider boardId={boardId} currentUser={currentUser}>
      <div className="flex flex-col h-screen overflow-hidden">
        <BoardHeader board={board} />
        <div className="flex flex-1 overflow-hidden gap-4 pr-4">
          <div className="flex-1 overflow-hidden">
            <BoardCanvas
              board={board}
              columns={columns}
              cards={cards}
              currentUser={currentUser}
            />
          </div>
          <div className="py-4">
            <ActivityLog entries={activityLog} />
          </div>
        </div>
      </div>
    </PresenceProvider>
  );
}

function LoadingScreen() {
  return (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center space-y-3">
        <div className="w-8 h-8 rounded-full border-2 border-violet-500 border-t-transparent animate-spin mx-auto" />
        <p className="text-sm" style={{ color: "hsl(215 16% 57%)" }}>Loading board...</p>
      </div>
    </div>
  );
}

function ErrorScreen() {
  return (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center space-y-2">
        <p className="text-red-400 font-medium">Board not found</p>
        <a href="/" className="text-sm text-violet-400 hover:underline">Back to home</a>
      </div>
    </div>
  );
}
