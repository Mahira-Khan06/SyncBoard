"use client";
import { UserAvatar } from "@/components/ui/avatar";

export function LockOverlay({ locker }) {
  if (!locker) return null;

  return (
    <div
      className="lock-overlay absolute inset-0 z-10 rounded-lg flex flex-col items-center justify-center gap-1.5"
      style={{
        background: "rgba(10, 12, 25, 0.75)",
        backdropFilter: "blur(2px)",
        border: "1px solid rgba(167, 139, 250, 0.3)",
      }}
    >
      <UserAvatar user={locker} size="sm" halo />
      <p className="text-xs font-medium text-violet-300 text-center px-2 leading-tight">
        {locker.name?.split(" ")[0]} is moving this...
      </p>
    </div>
  );
}
