"use client";
import { useState } from "react";
import { Trash2, ArrowRight, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";

export function BoardCard({ board, onOpen, onDelete }) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const created = new Date(board.createdAt);
  const dateStr = created.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  // Pick a deterministic gradient per board from its _id
  const gradients = [
    "from-violet-600/20 to-indigo-600/10",
    "from-emerald-600/20 to-teal-600/10",
    "from-orange-600/20 to-amber-600/10",
    "from-pink-600/20 to-rose-600/10",
    "from-sky-600/20 to-blue-600/10",
  ];
  const gradient = gradients[board._id?.charCodeAt(0) % gradients.length] ?? gradients[0];

  return (
    <div
      className="group relative rounded-xl flex flex-col cursor-pointer transition-all duration-150 overflow-hidden"
      style={{
        background: "hsl(224 71% 6%)",
        border: "1px solid hsl(216 34% 17%)",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "hsl(263 70% 50%)")}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "hsl(216 34% 17%)")}
      onClick={() => !confirmDelete && onOpen()}
    >
      {/* Gradient header */}
      <div className={`h-16 bg-gradient-to-br ${gradient} flex items-center px-4`}>
        <LayoutDashboard size={20} style={{ color: "hsl(263 70% 70%)" }} />
      </div>

      {/* Body */}
      <div className="flex-1 px-4 py-3">
        <h3 className="font-semibold text-sm truncate" style={{ color: "hsl(213 31% 91%)" }}>
          {board.name}
        </h3>
        <p className="text-xs mt-0.5" style={{ color: "hsl(215 16% 50%)" }}>
          Created {dateStr}
        </p>
      </div>

      {/* Footer actions */}
      <div
        className="flex items-center gap-2 px-3 pb-3"
        onClick={(e) => e.stopPropagation()}
      >
        {confirmDelete ? (
          <>
            <span className="text-xs text-red-400 flex-1">Delete this board?</span>
            <Button
              size="sm"
              variant="destructive"
              onClick={onDelete}
              className="text-xs h-7 px-2"
            >
              Yes, delete
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirmDelete(false)}
              className="text-xs h-7 px-2"
            >
              Cancel
            </Button>
          </>
        ) : (
          <>
            <Button
              size="sm"
              variant="ghost"
              onClick={onOpen}
              className="flex-1 gap-1.5 text-xs h-7 justify-start"
            >
              Open board
              <ArrowRight size={12} />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 text-muted-foreground hover:text-red-400"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 size={13} />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
