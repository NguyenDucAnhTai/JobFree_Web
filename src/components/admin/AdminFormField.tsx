import { useId } from "react";
import type { ReactNode } from "react";

export interface AdminFieldControlProps {
  id: string;
  required: boolean;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
}

export function AdminFormField({
  label,
  description,
  error,
  required = false,
  renderControl,
}: {
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  renderControl: (props: AdminFieldControlProps) => ReactNode;
}) {
  const generatedId = useId();
  const descriptionId = description ? `${generatedId}-description` : undefined;
  const errorId = error ? `${generatedId}-error` : undefined;
  const describedBy = [descriptionId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="grid gap-1.5">
      <label htmlFor={generatedId} className="text-sm font-medium text-[var(--admin-foreground)]">
        {label}{required && <span aria-hidden="true" className="ml-1 text-[var(--admin-danger-foreground)]">*</span>}
      </label>
      {renderControl({ id: generatedId, required, "aria-invalid": Boolean(error), "aria-describedby": describedBy })}
      {description && <p id={descriptionId} className="text-xs text-[var(--admin-muted)]">{description}</p>}
      {error && <p id={errorId} className="text-xs font-medium text-[var(--admin-danger-foreground)]">{error}</p>}
    </div>
  );
}

export function AdminFormActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-col-reverse gap-2 border-t border-[var(--admin-border)] pt-4 sm:flex-row sm:justify-end">{children}</div>;
}

export function AdminFormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <fieldset className="grid gap-4 border-b border-[var(--admin-border)] pb-5"><legend className="text-base font-semibold">{title}</legend>{description && <p className="-mt-2 text-sm text-[var(--admin-muted)]">{description}</p>}{children}</fieldset>;
}
