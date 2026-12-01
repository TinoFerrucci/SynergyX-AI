import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "accent" | "green" | "amber" | "orange" | "red" | "blue" | "violet" | "cyan";

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  dot?: boolean;
}

/**
 * Restrained tag. Color is semantic only; the semantic variants stay muted and
 * collapsed onto the three status tones used across the product.
 */
const styles: Record<BadgeVariant, string> = {
  default: "border border-border/80 bg-bg-subtle text-text-secondary",
  accent: "border border-accent/20 bg-accent-subtle text-accent-text",
  green: "border border-green/20 bg-green-subtle text-green",
  amber: "border border-amber/20 bg-amber-subtle text-amber",
  orange: "border border-amber/20 bg-amber-subtle text-amber",
  red: "border border-red/20 bg-red-subtle text-red",
  blue: "border border-border/80 bg-bg-subtle text-text-secondary",
  violet: "border border-border/80 bg-bg-subtle text-text-secondary",
  cyan: "border border-accent/20 bg-accent-subtle text-accent-text",
};

export function Badge({ children, variant = "default", className, dot }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium leading-relaxed",
        styles[variant],
        className
      )}
    >
      {dot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />}
      {children}
    </span>
  );
}
