import { cn } from "@/lib/utils";

const tones = {
  neutral: "bg-parchment/70 text-foreground",
  warn: "bg-peony text-[#8a3b2a]",
  full: "bg-clay text-primary-foreground",
  ok: "bg-eucalyptus/50 text-[#3d4a39]",
  info: "bg-haze/40 text-[#33454f]",
};

export function Badge({ className, tone = "neutral", ...props }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
