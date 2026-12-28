"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { cardsInColumn } from "@/lib/boardState";
import { AddCard } from "@/components/board/add-card";
import { CardView } from "@/components/board/card-view";
import { wipState } from "@/components/board/column";

/**
 * Single-column mobile view. It deliberately uses NO dnd-kit components (they need a
 * DndContext); cards move through a plain "Move to…" select that calls the same mutation.
 */
export function MobileBoard({ boardId, columns, cards, meId, onOpenCard, onMove }) {
  const [activeId, setActiveId] = useState(columns[0]?.id);
  const column = columns.find((c) => c.id === activeId) ?? columns[0];
  if (!column) return <p className="p-4 text-muted">This board has no columns yet.</p>;
  const list = cardsInColumn(cards, column.id);
  const wip = wipState(column, list.length);

  return (
    <div className="flex h-full flex-col">
      <div role="tablist" className="scroll-thin flex gap-2 overflow-x-auto px-3 py-2">
        {columns.map((c) => {
          const n = cards.filter((x) => x.columnId === c.id).length;
          return (
            <button
              key={c.id}
              role="tab"
              aria-selected={c.id === column.id}
              onClick={() => setActiveId(c.id)}
              className={cn(
                "shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-sm font-medium",
                c.id === column.id ? "bg-clay text-primary-foreground" : "bg-porcelain",
              )}
            >
              {c.name} <span className="opacity-70">{n}{c.wipLimit ? `/${c.wipLimit}` : ""}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto px-3 pb-6">
        {list.map((card) => {
          const lockedByOther = !!card.lock && card.lock.userId !== meId;
          return (
            <CardView key={card.id} card={card} lockedByOther={lockedByOther}>
              <div className="mt-3 flex items-center justify-between gap-2">
                <button onClick={() => onOpenCard(card.id)} className="cursor-pointer text-xs font-medium text-clay underline">
                  Edit
                </button>
                <label className="flex items-center gap-1.5 text-xs text-muted">
                  Move to
                  <select
                    value=""
                    disabled={lockedByOther}
                    aria-label={`Move ${card.title} to another column`}
                    onChange={(e) => e.target.value && onMove(card.id, e.target.value)}
                    className="rounded-lg border border-border bg-surface px-2 py-1 text-xs text-foreground"
                  >
                    <option value="">Choose…</option>
                    {columns
                      .filter((c) => c.id !== card.columnId)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </label>
              </div>
            </CardView>
          );
        })}
        {list.length === 0 && <p className="py-8 text-center text-sm text-muted">No cards in this column.</p>}
        {(wip === "full" || wip === "over") && <p className="text-xs font-medium text-[#8a3b2a]">WIP limit reached</p>}
        <AddCard boardId={boardId} column={column} full={wip === "full" || wip === "over"} />
      </div>
    </div>
  );
}
