"use client";
import { useState } from "react";
import { KanbanColumn } from "./KanbanColumn";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function MobileBoard({
  columns,
  cards,
  currentUser,
  snapBackCards,
  onCardUpdate,
  onCardCreate,
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  const column = columns[activeIndex];
  if (!column) return null;

  const columnCards = cards
    .filter((c) => c.columnId === column._id)
    .sort((a, b) => a.position - b.position);

  return (
    <div className="flex flex-col h-full px-4 pt-4 pb-6">
      {/* Column navigation dots + arrows */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
          disabled={activeIndex === 0}
          className="p-2 rounded-lg disabled:opacity-30 transition-opacity"
          style={{ background: "hsl(222 47% 11%)", color: "hsl(213 31% 91%)" }}
        >
          <ChevronLeft size={18} />
        </button>

        {/* Dots */}
        <div className="flex gap-2 items-center">
          {columns.map((col, i) => (
            <button
              key={col._id}
              onClick={() => setActiveIndex(i)}
              className="transition-all rounded-full"
              style={{
                width: i === activeIndex ? 20 : 8,
                height: 8,
                background:
                  i === activeIndex
                    ? "hsl(263 70% 65%)"
                    : "hsl(216 34% 25%)",
              }}
              title={col.title}
            />
          ))}
        </div>

        <button
          onClick={() => setActiveIndex((i) => Math.min(columns.length - 1, i + 1))}
          disabled={activeIndex === columns.length - 1}
          className="p-2 rounded-lg disabled:opacity-30 transition-opacity"
          style={{ background: "hsl(222 47% 11%)", color: "hsl(213 31% 91%)" }}
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Single column */}
      <div className="flex-1 overflow-hidden">
        <KanbanColumn
          column={column}
          cards={columnCards}
          currentUserId={currentUser?.id}
          snapBackCards={snapBackCards}
          onCardUpdate={onCardUpdate}
          onCardCreate={onCardCreate}
        />
      </div>

      {/* Column progress indicator */}
      <div className="mt-3 text-center text-xs" style={{ color: "hsl(215 16% 50%)" }}>
        {column.title} · {activeIndex + 1} of {columns.length}
      </div>
    </div>
  );
}
