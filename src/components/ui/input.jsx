import { cn } from "@/lib/utils";

const base =
  "w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground placeholder:text-muted/70 focus:border-haze focus:outline-none focus:ring-2 focus:ring-haze/40";

export function Input({ className, ...props }) {
  return <input className={cn(base, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }) {
  return <textarea className={cn(base, "py-2", className)} {...props} />;
}
