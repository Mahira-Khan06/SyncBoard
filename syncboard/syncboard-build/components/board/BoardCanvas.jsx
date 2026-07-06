"use client";
import { useState, useCallback } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCorners,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates, arrayMove } from "@dnd-kit/sortable";
import { useQueryClient } from "@tanstack/react-query";
import { KanbanColumn } from "./KanbanColumn";
import { usePresence } from "@/components/presence/PresenceContext";
import { useToast } from "@/components/ui/toast";
import { getMidPosition } from "@/lib/utils";

export function BoardCanvas({ board, columns, cards, currentUser }) {
  const queryClient = useQueryClient();
  const { lockCard, unlockCard, socket } = usePresence();
  const { toast } = useToast();

  const [activeCard, setActiveCard] = useState(null);
  const [snapBackCards, setSnapBackCards] = useState([]);

  // Optimistic local card state
  const [localCards, setLocalCards] = useState(cards);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function onDragStart({ active }) {
    const card = localCards.find((c) => c._id === active.id);
    setActiveCard(card ?? null);
    lockCard(active.id);
  }

  async function onDragEnd({ active, over }) {
    setActiveCard(null);
    unlockCard(active.id);

    if (!over) return;

    const draggedCard = localCards.find((c) => c._id === active.id);
    if (!draggedCard) return;

    const overCard = localCards.find((c) => c._id === over.id);
    const targetColumnId = overCard ? overCard.columnId : over.id;

    if (!targetColumnId) return;

    // Compute new position using getMidPosition (LexoRank-style float)
    const columnCards = localCards
      .filter((c) => c.columnId === targetColumnId && c._id !== active.id)
      .sort((a, b) => a.position - b.position);

    const overIndex = overCard ? columnCards.findIndex((c) => c._id === over.id) : columnCards.length;
    const before = columnCards[overIndex - 1]?.position ?? null;
    const after  = columnCards[overIndex]?.position ?? null;
    const newPosition = getMidPosition(before, after);
    const snapshot = [...localCards];

    setLocalCards((prev) =>
      prev.map((c) =>
        c._id === active.id
          ? { ...c, columnId: targetColumnId, position: newPosition }
          : c
      )
    );


    socket?.emit("card:moved", {
      boardId: board._id,
      cardId: active.id,
      columnId: targetColumnId,
      position: newPosition,
      user: currentUser,
      cardTitle: draggedCard.title,
      toColumn: columns.find((col) => col._id === targetColumnId)?.title,
    });

    try {
      const res = await fetch(`/api/cards/${active.id}/move`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          columnId: targetColumnId,
          position: newPosition,
          version: draggedCard.version,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `Server error ${res.status}`);
      }


      queryClient.invalidateQueries({ queryKey: ["board", board._id] });

    } catch (err) {

      setLocalCards(snapshot);

      setSnapBackCards((prev) => [...prev, active.id]);
      setTimeout(() => {
        setSnapBackCards((prev) => prev.filter((id) => id !== active.id));
      }, 400);

      toast({
        message: err.message?.includes("409")
          ? "Another user moved this card first — reverted."
          : "Couldn't save card position — reverted.",
        type: "error",
      });
    }
  }

  function cardsForColumn(columnId) {
    return localCards
      .filter((c) => c.columnId === columnId)
      .sort((a, b) => a.position - b.position);
  }

  async function handleCardCreate(columnId, title) {
    const lastCard = cardsForColumn(columnId).at(-1);
    const position = getMidPosition(lastCard?.position ?? null, null);

    const res = await fetch("/api/cards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ boardId: board._id, columnId, title, position }),
    });

    if (res.ok) {
      const newCard = await res.json();
      setLocalCards((prev) => [...prev, newCard]);
    } else {
      toast({ message: "Failed to create card.", type: "error" });
    }
  }

  async function handleCardUpdate(cardId, updates) {
    const res = await fetch(`/api/cards/${cardId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });

    if (res.ok) {
      const updated = await res.json();
      setLocalCards((prev) => prev.map((c) => (c._id === cardId ? updated : c)));
    } else {
      toast({ message: "Failed to update card.", type: "error" });
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
      <div className="flex gap-4 h-full overflow-x-auto pb-4 px-6 pt-4">
        {columns.map((col) => (
          <KanbanColumn
            key={col._id}
            column={col}
            cards={cardsForColumn(col._id)}
            currentUserId={currentUser.id}
            snapBackCards={snapBackCards}
            onCardUpdate={handleCardUpdate}
            onCardCreate={handleCardCreate}
          />
        ))}
      </div>

      <DragOverlay>
        {activeCard && (
          <div
            className="rounded-lg p-3 text-sm font-medium shadow-2xl rotate-1"
            style={{
              background: "hsl(224 71% 8%)",
              border: "1px solid hsl(263 70% 50%)",
              color: "hsl(213 31% 91%)",
              width: 280,
              boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
            }}
          >
            {activeCard.title}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
