import * as React from "react";
// Fallback Slot implementation if '@radix-ui/react-slot' is unavailable
const Slot = React.forwardRef(function Slot({ children, ...props }: React.HTMLAttributes<HTMLElement>, ref: React.Ref<HTMLElement>) {
  return React.cloneElement(React.Children.only(children) as React.ReactElement<any>, { ref, ...props });
});
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonBaseClasses = [
    "relative inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium",
    "transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-out",
    "active:scale-[0.98] motion-reduce:active:scale-100",
    "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:ring-offset-0",
    "disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress",
    "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ];

const buttonVariantClasses = {
  default:
    "bg-primary text-primary-foreground shadow-sm shadow-primary/20 ring-1 ring-inset ring-white/10 hover:bg-primary/90 hover:shadow-md hover:shadow-primary/25",
  destructive:
    "bg-destructive text-white shadow-sm shadow-destructive/20 hover:bg-destructive/90 focus-visible:ring-destructive/30",
  outline:
    "border border-input bg-background shadow-xs hover:border-foreground/20 hover:bg-accent hover:text-accent-foreground dark:bg-input/30 dark:hover:bg-input/50",
  secondary: "bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80",
  ghost: "text-foreground/80 hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
  link: "h-auto px-0 text-primary underline-offset-4 hover:underline active:scale-100",
} as const;

const buttonSizeClasses = {
  default: "h-10 px-4 has-[>svg]:px-3.5",
  sm: "h-8 gap-1.5 rounded-md px-3 text-[13px] has-[>svg]:px-2.5",
  lg: "h-11 rounded-xl px-6 text-[15px] has-[>svg]:px-5",
  icon: "size-9 p-0",
  "icon-sm": "size-8 rounded-md p-0",
  "icon-lg": "size-11 rounded-xl p-0",
} as const;

type ButtonVariantProps = {
  variant?: keyof typeof buttonVariantClasses;
  size?: keyof typeof buttonSizeClasses;
};

const buttonVariants = ({ variant = "default", size = "default" }: ButtonVariantProps = {}) =>
  cn(buttonBaseClasses, buttonVariantClasses[variant], buttonSizeClasses[size]);

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  ButtonVariantProps & {
    /** Render the styles onto the single child instead (e.g. a Next.js <Link>). */
    asChild?: boolean;
    /** Shows a spinner, disables the button and sets aria-busy. Ignored with asChild. */
    loading?: boolean;
    /** Optional text to show while loading (defaults to the button's own children). */
    loadingText?: React.ReactNode;
  };

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, type = "button", asChild = false, loading = false, loadingText, disabled, children, ...props },
  ref,
) {
  const classes = cn(buttonVariants({ variant, size }), className);

  if (asChild) {
    return (
      <Slot ref={ref} data-slot="button" className={classes} {...props}>
        {children}
      </Slot>
    );
  }

  const isIcon = size === "icon" || size === "icon-sm" || size === "icon-lg";

  return (
    <button
      ref={ref}
      type={type}
      data-slot="button"
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        isIcon ? (
          <Loader2 className="animate-spin" aria-hidden />
        ) : (
          <>
            <Loader2 className="animate-spin" aria-hidden />
            {loadingText ?? children}
          </>
        )
      ) : (
        children
      )}
    </button>
  );
});

export { Button, buttonVariants };
export type { ButtonProps };