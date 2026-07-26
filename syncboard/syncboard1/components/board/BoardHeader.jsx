"use client";
import { AvatarStack } from "@/components/ui/avatar";
import { usePresence } from "@/components/presence/PresenceContext";

export function BoardHeader({ board }) {
  const { activeUsers } = usePresence();

  return (
    <header
      className="flex items-center gap-4 px-6 py-3 shrink-0"
      style={{
        background: "hsl(224 71% 5%)",
        borderBottom: "1px solid hsl(216 34% 17%)",
      }}
    >
      {/* Logo mark */}
      <div className="flex items-center gap-2 mr-2">
        <span className="text-lg font-bold" style={{ color: "hsl(213 31% 91%)" }}>
          Sync<span style={{ color: "hsl(263 70% 65%)" }}>Board</span>
        </span>
      </div>

      {/* Board title */}
      <div className="flex items-center gap-2">
        <span style={{ color: "hsl(216 34% 40%)" }}>/</span>
        <h1 className="text-sm font-medium" style={{ color: "hsl(213 31% 91%)" }}>
          {board?.name ?? "Loading..."}
        </h1>
      </div>

      <div className="flex-1" />

      {/* Live presence */}
      {activeUsers.length > 0 && (
        <div className="flex items-center gap-2">
          <span className="text-xs" style={{ color: "hsl(215 16% 50%)" }}>
            {activeUsers.length} online
          </span>
          <AvatarStack users={activeUsers} max={5} />
        </div>
      )}

      {/* Connection status dot */}
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
        style={{ background: "hsl(222 47% 11%)", border: "1px solid hsl(216 34% 17%)" }}>
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-xs" style={{ color: "hsl(215 16% 57%)" }}>Live</span>
      </div>
    </header>
  );
}
