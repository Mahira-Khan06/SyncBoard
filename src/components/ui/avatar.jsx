/* eslint-disable @next/next/no-img-element */
import { cn, colorFor, initials } from "@/lib/utils";

export function Avatar({ user, size = 28, className, ring = false }) {
  const style = { width: size, height: size, fontSize: Math.max(10, size * 0.4) };
  return user?.image ? (
    <img
      src={user.image}
      alt={user.name ?? ""}
      title={user.name}
      referrerPolicy="no-referrer"
      style={style}
      className={cn("rounded-full object-cover", ring && "ring-2 ring-surface", className)}
    />
  ) : (
    <span
      title={user?.name}
      aria-label={user?.name}
      style={{ ...style, background: colorFor(user?.id) }}
      className={cn(
        "inline-flex items-center justify-center rounded-full font-semibold text-white",
        ring && "ring-2 ring-surface",
        className,
      )}
    >
      {initials(user?.name)}
    </span>
  );
}
