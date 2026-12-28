"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { Activity, ArrowLeft, Plus, Share2, Wifi, WifiOff } from "lucide-react";
import { api } from "@/lib/apiClient";
import { boardKey, cardsInColumn, computePosition } from "@/lib/boardState";
import { moveMutationOptions } from "@/lib/moveMutation";
import { cn } from "@/lib/utils";
import { useBoardEvents } from "@/hooks/useBoardEvents";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { ActivityList } from "@/components/board/activity-list";
import { CardDialog } from "@/components/board/card-dialog";
import { CardView } from "@/components/board/card-view";
import { Column } from "@/components/board/column";
import { ColumnSettings } from "@/components/board/column-settings";
import { MobileBoard } from "@/components/board/mobile-board";
import { ShareDialog } from "@/components/board/share-dialog";

const HEARTBEAT_MS = 10_000;

export function BoardCanvas({ boardId, initialData, me }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { toast } = useToast();

  // The cache is the single source of truth: remote events and mutations both write to it.
  const { data } = useQuery({
    queryKey: boardKey(boardId),
    queryFn: () => api.getBoard(boardId),
    initialData,
    staleTime: 30_000,
  });

  const { presence, status } = useBoardEvents(boardId, {
    onGone: (reason) => {
      toast({
        variant: "info",
        title: reason === "deleted" ? "This board was deleted" : "You no longer have access to this board",
      });
      router.replace("/dashboard");
    },
  });

  const move = useMutation(moveMutationOptions({ queryClient: qc, boardId, notify: toast }));

  const { board, columns, cards, members, activities, role } = data;
  const isOwner = role === "owner";
  const byColumn = useMemo(() => {
    const m = new Map();
    for (const c of columns) m.set(c.id, cardsInColumn(cards, c.id));
    return m;
  }, [columns, cards]);

  const [activeId, setActiveId] = useState(null);
  const [openCardId, setOpenCardId] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [addColumnOpen, setAddColumnOpen] = useState(false);
  const [name, setName] = useState(board.name);
  const heartbeat = useRef(null);
  const lockFailed = useRef(false);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const findCard = useCallback((id) => cards.find((c) => c.id === id), [cards]);
  const columnName = (id) => columns.find((c) => c.id === id)?.name ?? "column";

  const stopHeartbeat = () => {
    clearInterval(heartbeat.current);
    heartbeat.current = null;
  };
  const release = (cardId) => api.lockCard(cardId, "release").catch(() => {});

  /** Shared by drag-and-drop (desktop) and the "Move to…" select (mobile). */
  const requestMove = (card, columnId, siblings, index) => {
    const target = columns.find((c) => c.id === columnId);
    if (!target) return release(card.id);
    if (columnId !== card.columnId && target.wipLimit && siblings.length >= target.wipLimit) {
      toast({ variant: "error", title: "WIP limit reached", description: `“${target.name}” can hold ${target.wipLimit} cards.` });
      return release(card.id);
    }
    const position = computePosition(siblings, index);
    move.mutate(
      { cardId: card.id, columnId, position, version: card.version },
      { onSettled: () => release(card.id) },
    );
  };

  const handleDragStart = ({ active }) => {
    setActiveId(active.id);
    lockFailed.current = false;
    // Server-side lock: other clients see "<you> is moving this…" and the API rejects their moves.
    api.lockCard(active.id, "acquire").catch((e) => {
      lockFailed.current = true;
      toast({ variant: "error", title: "Can't move this card", description: e.message });
    });
    heartbeat.current = setInterval(() => api.lockCard(active.id, "heartbeat").catch(() => {}), HEARTBEAT_MS);
  };

  const handleDragCancel = () => {
    stopHeartbeat();
    if (activeId) release(activeId);
    setActiveId(null);
  };

  const handleDragEnd = ({ active, over }) => {
    stopHeartbeat();
    setActiveId(null);
    const card = findCard(active.id);
    const failed = lockFailed.current;
    lockFailed.current = false;
    if (!card || failed) return;
    if (!over || over.id === active.id) return release(card.id);

    let columnId;
    let siblings;
    let index;
    if (over.data.current?.type === "column") {
      columnId = over.id;
      siblings = (byColumn.get(columnId) ?? []).filter((c) => c.id !== card.id);
      index = siblings.length;
    } else {
      const overCard = findCard(over.id);
      if (!overCard) return release(card.id);
      columnId = overCard.columnId;
      const full = byColumn.get(columnId) ?? [];
      siblings = full.filter((c) => c.id !== card.id);
      const overIdx = siblings.findIndex((c) => c.id === overCard.id);
      if (columnId === card.columnId) {
        const from = full.findIndex((c) => c.id === card.id);
        const to = full.findIndex((c) => c.id === overCard.id);
        index = to > from ? overIdx + 1 : overIdx;
        if (index === from) return release(card.id); // dropped where it already was
      } else {
        const t = active.rect.current.translated;
        const below = t && t.top + t.height / 2 > over.rect.top + over.rect.height / 2;
        index = overIdx + (below ? 1 : 0);
      }
    }
    requestMove(card, columnId, siblings, index);
  };

  const mobileMove = (cardId, columnId) => {
    const card = findCard(cardId);
    if (!card) return;
    const siblings = byColumn.get(columnId) ?? [];
    requestMove(card, columnId, siblings, siblings.length);
  };

  const announcements = {
    onDragStart: ({ active }) => `Picked up card ${findCard(active.id)?.title ?? ""}.`,
    onDragOver: ({ active, over }) => {
      if (!over) return `Card ${findCard(active.id)?.title ?? ""} is not over a drop area.`;
      const oc = findCard(over.id);
      return oc
        ? `Card ${findCard(active.id)?.title} is over ${oc.title} in column ${columnName(oc.columnId)}.`
        : `Card ${findCard(active.id)?.title} is over column ${columnName(over.id)}.`;
    },
    onDragEnd: ({ active, over }) => {
      if (!over) return `Card ${findCard(active.id)?.title} was dropped outside a column.`;
      const oc = findCard(over.id);
      return `Card ${findCard(active.id)?.title} was dropped in column ${oc ? columnName(oc.columnId) : columnName(over.id)}.`;
    },
    onDragCancel: ({ active }) => `Moving card ${findCard(active.id)?.title} was cancelled.`,
  };

  const rename = useMutation({
    mutationFn: (n) => api.renameBoard(boardId, n),
    onError: (e) => {
      setName(board.name);
      toast({ variant: "error", title: "Couldn't rename", description: e.message });
    },
  });

  const activeCard = activeId ? findCard(activeId) : null;
  const openCard = openCardId ? findCard(openCardId) : null;
  const shown = presence.slice(0, 5);

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center gap-2 border-b border-border bg-surface/80 px-3 py-2.5 backdrop-blur sm:gap-3 sm:px-5">
        <Link href="/dashboard" className="rounded-lg p-1.5 text-muted hover:bg-black/5" aria-label="Back to boards">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        {isOwner ? (
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => {
              const n = name.trim();
              if (!n) setName(board.name);
              else if (n !== board.name) rename.mutate(n);
            }}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            maxLength={80}
            aria-label="Board name"
            className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1 text-lg font-bold tracking-tight hover:bg-black/5 focus:bg-white sm:flex-none sm:w-80"
          />
        ) : (
          <h1 className="min-w-0 flex-1 truncate px-2 text-lg font-bold tracking-tight sm:flex-none">{board.name}</h1>
        )}

        <span
          className={cn(
            "hidden items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold sm:inline-flex",
            status === "live" ? "bg-eucalyptus/50 text-[#3d4a39]" : "bg-peony text-[#8a3b2a]",
          )}
          role="status"
        >
          {status === "live" ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
          {status === "live" ? "Live" : status === "offline" ? "Offline" : "Reconnecting…"}
        </span>

        <div className="ml-auto flex items-center gap-2">
          <div className="flex -space-x-2" aria-label={`${presence.length} people on this board`}>
            {shown.map((u) => (
              <Avatar key={u.id} user={u} size={30} ring />
            ))}
            {presence.length > shown.length && (
              <span className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-full bg-parchment text-xs font-semibold ring-2 ring-surface">
                +{presence.length - shown.length}
              </span>
            )}
          </div>
          <Button variant="outline" size="sm" className="xl:hidden" onClick={() => setActivityOpen(true)} aria-label="Activity">
            <Activity className="h-4 w-4" />
          </Button>
          <Button size="sm" onClick={() => setShareOpen(true)}>
            <Share2 className="h-4 w-4" /> <span className="hidden sm:inline">Share</span>
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <main className="min-w-0 flex-1">
          <div className="hidden h-full md:block">
            <DndContext
              id={`board-${boardId}`}
              sensors={sensors}
              collisionDetection={closestCorners}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragCancel={handleDragCancel}
              accessibility={{
                announcements,
                screenReaderInstructions: {
                  draggable:
                    "To pick up a card, press space or enter. Use the arrow keys to move it, space to drop it, or escape to cancel.",
                },
              }}
            >
              <div className="scroll-thin flex h-full items-start gap-3 overflow-x-auto p-4">
                {columns.map((col, i) => (
                  <Column
                    key={col.id}
                    boardId={boardId}
                    column={col}
                    index={i}
                    cards={byColumn.get(col.id) ?? []}
                    meId={me.id}
                    onOpenCard={setOpenCardId}
                  />
                ))}
                <button
                  onClick={() => setAddColumnOpen(true)}
                  className="flex h-12 w-72 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-stone/70 text-sm font-medium text-muted hover:bg-porcelain"
                >
                  <Plus className="h-4 w-4" /> Add column
                </button>
              </div>
              <DragOverlay>{activeCard ? <CardView card={activeCard} overlay className="w-72" /> : null}</DragOverlay>
            </DndContext>
          </div>

          <div className="h-full md:hidden">
            <MobileBoard
              boardId={boardId}
              columns={columns}
              cards={cards}
              meId={me.id}
              onOpenCard={setOpenCardId}
              onMove={mobileMove}
            />
          </div>
        </main>

        <aside className="hidden w-72 shrink-0 overflow-y-auto border-l border-border bg-surface/60 p-4 xl:block">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Activity</h2>
          <ActivityList activities={activities} meId={me.id} />
        </aside>
      </div>

      {openCard && <CardDialog key={openCard.id} boardId={boardId} card={openCard} onClose={() => setOpenCardId(null)} />}
      <ShareDialog
        boardId={boardId}
        members={members}
        me={me}
        isOwner={isOwner}
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        onChanged={() => qc.invalidateQueries({ queryKey: boardKey(boardId) })}
      />
      <Modal open={activityOpen} onClose={() => setActivityOpen(false)} title="Activity">
        <ActivityList activities={activities} meId={me.id} />
      </Modal>
      <ColumnSettings boardId={boardId} column={null} open={addColumnOpen} onClose={() => setAddColumnOpen(false)} />
    </div>
  );
}
