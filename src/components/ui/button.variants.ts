import { cva } from "class-variance-authority";

export const buttonVariants = cva(
  "inline-flex min-h-9 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--admin-radius-control)] px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--admin-background)] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-[var(--admin-primary)] text-[var(--admin-primary-foreground)] hover:bg-[var(--admin-primary-strong)]",
        secondary: "bg-[var(--admin-secondary)] text-[var(--admin-foreground)] hover:bg-[#e4e4e7]",
        outline: "border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-foreground)] hover:bg-[var(--admin-secondary)]",
        ghost: "bg-transparent text-[var(--admin-foreground)] hover:bg-[var(--admin-secondary)]",
        destructive: "bg-[var(--admin-danger-action)] text-white hover:bg-[#991b1b]",
      },
      size: {
        default: "h-9",
        sm: "h-8 px-2.5 text-xs",
        icon: "size-9 px-0",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);
