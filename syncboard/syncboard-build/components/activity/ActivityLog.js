"use client";
import { useEffect, useRef } from "react";
import { UserAvatar } from "@/components/ui/avatar";
import { formatActivityTime } from "@/lib/utils";

/**
 * ActivityLog — side panel showing last 50 board events in real-time.
 * Entries slide in from the right via CSS animation.
 */
export function ActivityLog({ entries = [] }) {
  const bottomRef = useRef(null);

  // Auto-scroll to newest entry
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries.length]);

  return (
    <aside
      className="flex flex-col w-72 shrink-0 rounded-xl overflow-hidden"
      style={{
        background: "hsl(224 71% 6%)",
        border: "1px solid hsl(216 34% 17%)",
        height: "calc(100vh - 120px)",
      }}
    >
      {/* Header */}
      <div className="px-4 py-3 flex items-center gap-2"
        style={{ borderBottom: "1px solid hsl(216 34% 17%)" }}>
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        <h2 className="text-sm font-medium" style={{ color: "hsl(213 31% 91%)" }}>
          Activity
        </h2>
        <span className="ml-auto text-xs" style={{ color: "hsl(215 16% 57%)" }}>
          {entries.length} events
        </span>
      </div>

      {/* Entries */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        {entries.length === 0 && (
          <p className="text-xs text-center py-8" style={{ color: "hsl(215 16% 40%)" }}>
            Activity will appear here as your team works
          </p>
        )}
        {entries.map((entry) => (
          <ActivityEntry key={entry.id} entry={entry} />
        ))}
        <div ref={bottomRef} />
      </div>
    </aside>
  );
}

function ActivityEntry({ entry }) {
  const actionColors = {
    moved:   "text-violet-400",
    created: "text-emerald-400",
    deleted: "text-red-400",
    edited:  "text-sky-400",
  };

  return (
    <div className="activity-entry flex items-start gap-2 px-2 py-2 rounded-lg hover:bg-white/5 transition-colors">
      <UserAvatar user={entry.user} size="xs" className="mt-0.5 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-xs leading-relaxed" style={{ color: "hsl(215 16% 57%)" }}>
          <span className="font-medium" style={{ color: "hsl(213 31% 91%)" }}>
            {entry.user?.name?.split(" ")[0]}
          </span>{" "}
          <span className={actionColors[entry.action] ?? "text-muted-foreground"}>
            {entry.action}
          </span>{" "}
          <span className="font-medium truncate" style={{ color: "hsl(213 31% 80%)" }}>
            &ldquo;{entry.cardTitle}&rdquo;
          </span>
          {entry.toColumn && (
            <> → <span style={{ color: "hsl(263 70% 65%)" }}>{entry.toColumn}</span></>
          )}
        </p>
        <p className="text-[10px] mt-0.5" style={{ color: "hsl(215 16% 40%)" }}>
          {formatActivityTime(entry.timestamp)}
        </p>
      </div>
    </div>
  );
}
