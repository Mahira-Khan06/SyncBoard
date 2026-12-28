"use client";

import { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { AddCard } from "@/components/board/add-card";
import { ColumnSettings } from "@/components/board/column-settings";
import { SortableCard } from "@/components/board/sortable-card";

const HEADER_TONES = ["bg-rosewood/45", "bg-olive/55", "bg-eucalyptus/55", "bg-haze/45", "bg-peony/80"];

export function wipState(column, count) {
  if (!column.wipLimit) return null;
  if (count > column.wipLimit) return "over";
  return count === column.wipLimit ? "full" : "ok";
}

export function Column({ boardId, column, index, cards, meId, onOpenCard }) {
  const [settings, setSettings] = useState(false);
  const { setNodeRef, isOver } = useDroppable({ id: column.id, data: { type: "column" } });
  const wip = wipState(column, cards.length);
  const full = wip === "full" || wip === "over";

  return (
    <section
      aria-label={`Column ${column.name}`}
      className={cn(
        "flex max-h-full w-72 shrink-0 flex-col rounded-3xl bg-column p-2 transition-colors",
        isOver && "bg-parchment",
      )}
    >
      <header className={cn("mb-2 flex items-center gap-2 rounded-2xl px-3 py-2", HEADER_TONES[index % HEADER_TONES.length])}>
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{column.name}</h2>
        <Badge tone={wip === "over" ? "full" : wip === "full" ? "warn" : "neutral"}>
          {cards.length}
          {column.wipLimit ? ` / ${column.wipLimit}` : ""}
        </Badge>
        <button
          onClick={() => setSettings(true)}
          className="cursor-pointer rounded-md p-1 text-foreground/70 hover:bg-black/10"
          aria-label={`Settings for ${column.name}`}
        >
          <Settings2 className="h-4 w-4" />
        </button>
      </header>

      <div ref={setNodeRef} className="scroll-thin min-h-16 flex-1 space-y-2 overflow-y-auto px-0.5 pb-1">
        <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
          {cards.map((card) => (
            <SortableCard key={card.id} card={card} meId={meId} onOpen={onOpenCard} />
          ))}
        </SortableContext>
        {cards.length === 0 && (
          <p className="rounded-2xl border border-dashed border-stone/70 px-3 py-6 text-center text-xs text-muted">
            Drop cards here
          </p>
        )}
      </div>

      {full && <p className="px-2 pt-1 text-xs font-medium text-[#8a3b2a]">WIP limit reached</p>}
      <AddCard boardId={boardId} column={column} full={full} />
      {settings && (
        <ColumnSettings key={column.id + column.name + column.wipLimit} boardId={boardId} column={column} open onClose={() => setSettings(false)} />
      )}
    </section>
  );
}
