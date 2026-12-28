import { formatDistanceToNow } from "date-fns";

export function ActivityList({ activities, meId }) {
  if (activities.length === 0) return <p className="text-sm text-muted">No activity yet.</p>;
  return (
    <ol className="space-y-3" aria-label="Activity log">
      {activities.map((a) => (
        <li key={a.id} className="text-sm leading-snug">
          <span className="font-semibold">{a.userId === meId ? "You" : a.userName}</span>{" "}
          <span className="text-foreground/80">{a.message}</span>
          <time suppressHydrationWarning className="block text-xs text-muted" dateTime={a.createdAt}>
            {formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}
          </time>
        </li>
      ))}
    </ol>
  );
}
