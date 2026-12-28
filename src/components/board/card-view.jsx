import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";

/** Presentational card. Used in columns, the drag overlay and the mobile list. */
export function CardView({ card, lockedByOther, dragging, overlay, className, children }) {
  return (
    <div
      className={cn(
        "relative rounded-2xl border border-border bg-surface p-3 text-left shadow-sm",
        dragging && "opacity-40",
        overlay && "rotate-1 shadow-xl ring-2 ring-haze",
        lockedByOther && "border-haze/60",
        className,
      )}
    >
      <p className="break-words text-sm font-semibold leading-snug">{card.title}</p>
      {card.description && <p className="mt-1 line-clamp-2 break-words text-xs text-muted">{card.description}</p>}
      {children}
      {lockedByOther && (
        <div
          className="absolute inset-0 flex animate-[pulse-ring_1.6s_ease-in-out_infinite] items-center justify-center gap-1.5 rounded-2xl bg-haze/55 px-2 text-center text-xs font-semibold text-[#26363f] backdrop-blur-[1px]"
          role="status"
        >
          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="truncate">{card.lock.name} is moving this…</span>
        </div>
      )}
    </div>
  );
}
