import * as React from "react";
import { cn } from "@/lib/utils";

const badgeBaseClasses = [
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full border font-semibold",
  "transition-colors duration-150 [&>svg]:pointer-events-none [&>svg]:size-3 [&>svg]:shrink-0",
  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
].join(" ");

const badgeVariantClasses = {
  default: "border-transparent bg-primary text-primary-foreground shadow-xs [a&]:hover:bg-primary/90",
  secondary: "border-transparent bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/80",
  outline: "border-border bg-transparent text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
  destructive: "border-destructive/20 bg-destructive/10 text-destructive [a&]:hover:bg-destructive/15",
  success:
    "border-emerald-600/20 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/25 dark:text-emerald-400",
  warning:
    "border-amber-600/20 bg-amber-500/10 text-amber-700 dark:border-amber-400/25 dark:text-amber-400",
  info: "border-sky-600/20 bg-sky-500/10 text-sky-700 dark:border-sky-400/25 dark:text-sky-400",
} as const;

const badgeSizeClasses = {
  sm: "px-2 py-px text-[11px]",
  md: "px-2.5 py-0.5 text-xs",
  lg: "px-3 py-1 text-sm [&>svg]:size-3.5",
} as const;

type BadgeVariant = keyof typeof badgeVariantClasses;
type BadgeSize = keyof typeof badgeSizeClasses;

const badgeVariants = ({ variant = "default", size = "md" }: { variant?: BadgeVariant; size?: BadgeSize } = {}) =>
  [badgeBaseClasses, badgeVariantClasses[variant], badgeSizeClasses[size]].join(" ");

type BadgeProps = React.ComponentProps<"span"> &
  {
    variant?: BadgeVariant;
    size?: BadgeSize;
    /** Small leading status dot in the badge's text colour. */
    dot?: boolean;
    /** Makes the dot pulse — use sparingly, e.g. for "Live" or "Processing". */
    pulse?: boolean;
  };

export function Badge({ className, variant, size, dot, pulse, children, ...props }: BadgeProps) {
  return (
    <span data-slot="badge" className={cn(badgeVariants({ variant, size }), className)} {...props}>
      {dot && (
        <span aria-hidden className="relative flex size-1.5">
          {pulse && (
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-60 motion-reduce:animate-none" />
          )}
          <span className="relative inline-flex size-1.5 rounded-full bg-current" />
        </span>
      )}
      {children}
    </span>
  );
}

export { badgeVariants };