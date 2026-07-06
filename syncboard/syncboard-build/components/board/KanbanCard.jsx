"use client";
import { useState, useRef } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils";
import { usePresence } from "@/components/presence/PresenceContext";
import { LockOverlay } from "@/components/presence/LockOverlay";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/ui/avatar";
import { GripVertical, Pencil } from "lucide-react";

/**
 * KanbanCard — a single draggable task card.
 *
 * Key behaviours:
 *  - Calls lockCard / unlockCard via PresenceContext on drag start/end
 *  - Shows LockOverlay when another user has locked this card
 *  - Double-click enters inline edit mode
 *  - Accepts `snapBack` prop to trigger the CSS snap-back animation on revert
 */
export function KanbanCard({ card, currentUserId, onUpdate, snapBack = false }) {
  const { lockedCards, lockCard, unlockCard } = usePresence();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(card.title);
  const inputRef = useRef(null);

  const locker = lockedCards[card._id];
  const isLockedByOther = locker && locker.userId !== currentUserId;

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card._id,
    disabled: !!isLockedByOther || editing,
    data: { card, columnId: card.columnId },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  function handleDragStart() {
    lockCard(card._id);
  }

  // Note: actual unlock happens in the board-level onDragEnd handler
  // so the lock persists through the full drag operation.

  function handleDoubleClick() {
    if (isLockedByOther) return;
    setEditing(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function handleEditBlur() {
    setEditing(false);
    if (title.trim() && title !== card.title) {
      onUpdate?.(card._id, { title: title.trim() });
    } else {
      setTitle(card.title);
    }
  }

  function handleEditKeyDown(e) {
    if (e.key === "Enter") inputRef.current?.blur();
    if (e.key === "Escape") {
      setTitle(card.title);
      setEditing(false);
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "relative group rounded-lg p-3 text-sm select-none",
        "transition-shadow cursor-grab active:cursor-grabbing",
        isDragging && "dnd-ghost",
        snapBack && "snap-back",
        isLockedByOther && "cursor-not-allowed"
      )}
      {...(isLockedByOther ? {} : { ...attributes, ...listeners })}
      onDoubleClick={handleDoubleClick}
      // Fire lockCard on pointer down so it broadcasts before dnd-kit takes over
      onPointerDown={() => { if (!isLockedByOther && !editing) lockCard(card._id); }}
      onPointerUp={() => { if (!isDragging) unlockCard(card._id); }}
      style={{
        ...style,
        background: "hsl(224 71% 6%)",
        border: `1px solid ${isLockedByOther ? "hsl(263 70% 40%)" : "hsl(216 34% 17%)"}`,
        boxShadow: isDragging ? "0 8px 32px rgba(0,0,0,0.5)" : undefined,
      }}
    >
      {/* Lock overlay from another user */}
      {isLockedByOther && <LockOverlay locker={locker} />}

      {/* Drag handle (visible on hover) */}
      <div className={cn(
        "absolute left-1.5 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-40",
        "transition-opacity text-muted-foreground",
        isLockedByOther && "hidden"
      )}>
        <GripVertical size={14} />
      </div>

      {/* Card body */}
      <div className="pl-3">
        {editing ? (
          <input
            ref={inputRef}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleEditBlur}
            onKeyDown={handleEditKeyDown}
            className="w-full bg-transparent outline-none text-sm font-medium resize-none"
            style={{ color: "hsl(213 31% 91%)" }}
          />
        ) : (
          <p className="font-medium leading-snug" style={{ color: "hsl(213 31% 91%)" }}>
            {card.title}
          </p>
        )}

        {card.description && !editing && (
          <p className="text-xs mt-1 line-clamp-2" style={{ color: "hsl(215 16% 57%)" }}>
            {card.description}
          </p>
        )}

        {/* Footer row */}
        <div className="flex items-center gap-2 mt-2.5">
          {card.tags?.map((tag) => (
            <Badge key={tag} variant="outline" className="text-[10px] px-1.5 py-0">
              {tag}
            </Badge>
          ))}
          <div className="flex-1" />
          {card.assignee && (
            <UserAvatar user={card.assignee} size="xs" />
          )}
          {/* Edit hint */}
          {!isLockedByOther && (
            <Pencil
              size={11}
              className="opacity-0 group-hover:opacity-30 transition-opacity"
              style={{ color: "hsl(215 16% 57%)" }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
