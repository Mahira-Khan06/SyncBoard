"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Pencil } from "lucide-react";
import { CardView } from "@/components/board/card-view";

export function SortableCard({ card, meId, onOpen }) {
  const lockedByOther = !!card.lock && card.lock.userId !== meId;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
    data: { type: "card", columnId: card.columnId },
    disabled: lockedByOther,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      aria-label={`Card: ${card.title}. Press space to pick up, arrow keys to move.`}
      onClick={() => !isDragging && onOpen(card.id)}
      className="group/card cursor-grab touch-manipulation rounded-2xl active:cursor-grabbing"
    >
      <CardView card={card} lockedByOther={lockedByOther} dragging={isDragging}>
        <button
          type="button"
          aria-label={`Edit ${card.title}`}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onOpen(card.id);
          }}
          className="absolute right-2 top-2 cursor-pointer rounded-md p-1 text-muted opacity-0 hover:bg-black/5 focus:opacity-100 group-hover/card:opacity-100"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      </CardView>
    </div>
  );
}
