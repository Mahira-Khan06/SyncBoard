import { cn } from "@/lib/utils";
import { getInitials, getPresenceColor } from "@/lib/utils";

export function UserAvatar({ user, size = "md", halo = false, className }) {
  const color = getPresenceColor(user?.id ?? user?._id ?? "x");
  const initials = getInitials(user?.name);

  const sizes = {
    xs: "w-6 h-6 text-[10px]",
    sm: "w-7 h-7 text-xs",
    md: "w-8 h-8 text-sm",
    lg: "w-10 h-10 text-base",
  };

  return (
    <div
      className={cn(
        "relative rounded-full flex items-center justify-center font-semibold shrink-0 select-none",
        sizes[size],
        halo && "presence-halo",
        className
      )}
      style={{
        background: user?.image ? undefined : `${color}22`,
        color,
        "--halo-color": color,
        border: `2px solid ${color}`,
      }}
      title={user?.name}
    >
      {user?.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={user.image}
          alt={user.name}
          className="w-full h-full rounded-full object-cover"
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
}

export function AvatarStack({ users = [], max = 4 }) {
  const visible = users.slice(0, max);
  const overflow = users.length - max;

  return (
    <div className="flex items-center">
      {visible.map((user, i) => (
        <div key={user.id ?? user._id ?? i} style={{ marginLeft: i === 0 ? 0 : -8 }}>
          <UserAvatar user={user} size="sm" halo />
        </div>
      ))}
      {overflow > 0 && (
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium"
          style={{
            marginLeft: -8,
            background: "hsl(222 47% 11%)",
            color: "hsl(215 16% 57%)",
            border: "2px solid hsl(216 34% 17%)",
          }}
        >
          +{overflow}
        </div>
      )}
    </div>
  );
}
