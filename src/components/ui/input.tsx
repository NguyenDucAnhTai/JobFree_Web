import { forwardRef } from "react";
import type { InputHTMLAttributes } from "react";
import { cn } from "../../utils/cn.util";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = "text", ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        "flex h-9 w-full min-w-0 rounded-[var(--admin-radius-control)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-1.5 text-sm text-[var(--admin-foreground)] placeholder:text-[var(--admin-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-focus)] disabled:cursor-not-allowed disabled:bg-[var(--admin-disabled)] disabled:text-[var(--admin-disabled-foreground)] aria-invalid:border-[var(--admin-danger-foreground)] aria-invalid:ring-1 aria-invalid:ring-[var(--admin-danger-foreground)]",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";
