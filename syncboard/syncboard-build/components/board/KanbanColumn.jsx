"use client";
import { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { cn } from "@/lib/utils";
import { KanbanCard } from "./KanbanCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, X, AlertTriangle } from "lucide-react";

export function KanbanColumn({
  column,
  cards = [],
  currentUserId,
  snapBackCards = [],
  onCardUpdate,
  onCardCreate,
  onCardDelete,
}) {
  const [addingCard, setAddingCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState("");

  const cardCount = cards.length;
  const wipLimit = column.wipLimit ?? null;
  const wipPercent = wipLimit ? (cardCount / wipLimit) * 100 : 0;
  const isOverLimit = wipLimit && cardCount >= wipLimit;
  const isNearLimit = wipLimit && wipPercent >= 80 && !isOverLimit;

  const { setNodeRef, isOver } = useDroppable({
    id: column._id,
    data: { column },
    disabled: !!isOverLimit,
  });

  function handleAddCard() {
    if (!newCardTitle.trim()) return;
    onCardCreate?.(column._id, newCardTitle.trim());
    setNewCardTitle("");
    setAddingCard(false);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") handleAddCard();
    if (e.key === "Escape") { setAddingCard(false); setNewCardTitle(""); }
  }

  const accentColor = isOverLimit
    ? "hsl(0 63% 45%)"
    : isNearLimit
    ? "hsl(38 92% 50%)"
    : "hsl(216 34% 25%)";

  return (
    <div
      className="flex flex-col rounded-xl shrink-0 w-72"
      style={{
        background: "hsl(224 71% 5%)",
        border: `1px solid ${isOver ? "hsl(263 70% 50%)" : accentColor}`,
        transition: "border-color 0.15s",
        maxHeight: "calc(100vh - 130px)",
      }}
    >
      {/* Column header */}
      <div className="flex items-center gap-2 px-3 py-2.5 shrink-0"
        style={{ borderBottom: `1px solid ${accentColor}` }}>
        <div
          className="w-2 h-2 rounded-full shrink-0"
          style={{ background: accentColor }}
        />
        <h2 className="text-sm font-semibold flex-1 truncate" style={{ color: "hsl(213 31% 91%)" }}>
          {column.title}
        </h2>

        {/* Card count / WIP badge */}
        <div className="flex items-center gap-1">
          {isOverLimit && <AlertTriangle size={12} className="text-red-400" />}
          {isNearLimit && <AlertTriangle size={12} className="text-amber-400" />}
          <Badge
            variant={isOverLimit ? "destructive" : isNearLimit ? "warning" : "outline"}
            className="text-[10px] px-1.5 py-0 font-mono"
          >
            {cardCount}{wipLimit ? `/${wipLimit}` : ""}
          </Badge>
        </div>
      </div>

      {/* WIP warning banner */}
      {(isOverLimit || isNearLimit) && (
        <div
          className="px-3 py-1.5 text-xs flex items-center gap-1.5"
          style={{
            background: isOverLimit ? "hsl(0 63% 45% / 0.1)" : "hsl(38 92% 50% / 0.1)",
            color: isOverLimit ? "hsl(0 80% 70%)" : "hsl(38 92% 60%)",
          }}
        >
          <AlertTriangle size={11} />
          {isOverLimit
            ? `WIP limit reached (${wipLimit}). Move a card before adding more.`
            : `Approaching WIP limit (${cardCount}/${wipLimit})`}
        </div>
      )}

      {/* Cards list */}
      <div
        ref={setNodeRef}
        className={cn(
          "flex-1 overflow-y-auto px-2 py-2 space-y-2 min-h-[80px]",
          isOver && !isOverLimit && "bg-violet-500/5"
        )}
      >
        <SortableContext
          items={cards.map((c) => c._id)}
          strategy={verticalListSortingStrategy}
        >
          {cards.map((card) => (
            <KanbanCard
              key={card._id}
              card={card}
              currentUserId={currentUserId}
              snapBack={snapBackCards.includes(card._id)}
              onUpdate={onCardUpdate}
            />
          ))}
        </SortableContext>

        {cards.length === 0 && !isOver && (
          <div className="flex items-center justify-center h-16 rounded-lg border border-dashed"
            style={{ borderColor: "hsl(216 34% 20%)", color: "hsl(215 16% 40%)" }}>
            <p className="text-xs">Drop cards here</p>
          </div>
        )}
      </div>

      {/* Add card section */}
      <div className="px-2 pb-2 pt-1 shrink-0">
        {addingCard ? (
          <div className="space-y-1.5">
            <textarea
              autoFocus
              value={newCardTitle}
              onChange={(e) => setNewCardTitle(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Card title..."
              rows={2}
              className="w-full text-sm px-3 py-2 rounded-lg resize-none outline-none"
              style={{
                background: "hsl(224 71% 8%)",
                border: "1px solid hsl(263 70% 50%)",
                color: "hsl(213 31% 91%)",
              }}
            />
            <div className="flex gap-1.5">
              <Button size="sm" onClick={handleAddCard} disabled={!newCardTitle.trim()}>
                Add card
              </Button>
              <Button
                size="sm" variant="ghost"
                onClick={() => { setAddingCard(false); setNewCardTitle(""); }}>
                <X size={14} />
              </Button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => !isOverLimit && setAddingCard(true)}
            disabled={!!isOverLimit}
            className="flex items-center gap-1.5 w-full px-2 py-1.5 rounded-lg text-xs transition-colors
              disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ color: "hsl(215 16% 50%)" }}
            onMouseEnter={(e) => { if (!isOverLimit) e.currentTarget.style.color = "hsl(263 70% 65%)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "hsl(215 16% 50%)"; }}
          >
            <Plus size={13} />
            Add a card
          </button>
        )}
      </div>
    </div>
  );
}
