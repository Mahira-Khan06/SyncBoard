import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-primary text-primary-foreground hover:bg-[#ad5d45] shadow-sm",
  secondary: "bg-peony text-foreground hover:bg-[#dfb5af]",
  ghost: "bg-transparent text-foreground hover:bg-black/5",
  outline: "border border-border bg-surface text-foreground hover:bg-porcelain",
  danger: "bg-danger text-white hover:bg-[#92392d]",
};
const sizes = {
  sm: "h-8 px-3 text-sm gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-base gap-2",
  icon: "h-8 w-8 justify-center",
};

export function Button({ className, variant = "primary", size = "md", type = "button", ...props }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex cursor-pointer items-center rounded-xl font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
