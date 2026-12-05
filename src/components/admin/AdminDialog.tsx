import type { ReactNode } from "react";
import { X } from "lucide-react";
import { AlertDialog, Dialog } from "../ui/admin-controls";
import { Button } from "../ui/button";

export function AdminDialog({ open, onOpenChange, title, description, children, footer, dismissible = true }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  dismissible?: boolean;
}) {
  return <Dialog.Root open={open} onOpenChange={(nextOpen) => { if (dismissible || nextOpen) onOpenChange(nextOpen); }}>
    <Dialog.Content onEscapeKeyDown={(event) => { if (!dismissible) event.preventDefault(); }} onPointerDownOutside={(event) => { if (!dismissible) event.preventDefault(); }} className="max-w-2xl p-0">
      <header className="flex items-start justify-between gap-4 border-b border-[var(--admin-border)] p-4 sm:p-5">
        <div><Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>{description && <Dialog.Description className="mt-1 text-sm text-[var(--admin-muted)]">{description}</Dialog.Description>}</div>
        <Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Đóng hộp thoại" disabled={!dismissible}><X aria-hidden="true" size={18} /></Button></Dialog.Close>
      </header>
      {children && <div className="max-h-[65dvh] overflow-y-auto p-4 sm:p-5">{children}</div>}
      {footer && <footer className="border-t border-[var(--admin-border)] p-4 sm:p-5">{footer}</footer>}
    </Dialog.Content>
  </Dialog.Root>;
}

export function AdminConfirmDialog({ open, onOpenChange, title, description, confirmLabel, cancelLabel = "Hủy", destructive = false, pending = false, dismissibleWhilePending = false, errorMessage, onConfirm }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  pending?: boolean;
  dismissibleWhilePending?: boolean;
  errorMessage?: string;
  onConfirm: () => void;
}) {
  return <AlertDialog.Root open={open} onOpenChange={(nextOpen) => { if (!pending || nextOpen || dismissibleWhilePending) onOpenChange(nextOpen); }}>
    <AlertDialog.Content onEscapeKeyDown={(event) => { if (pending && !dismissibleWhilePending) event.preventDefault(); }}>
      <div className="space-y-2"><AlertDialog.Title className="text-lg font-semibold">{title}</AlertDialog.Title><AlertDialog.Description className="text-sm leading-5 text-[var(--admin-muted)]">{description}</AlertDialog.Description></div>
      {errorMessage && <p role="alert" className="mt-4 text-sm text-[var(--admin-danger-foreground)]">{errorMessage}</p>}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <AlertDialog.Cancel asChild><Button variant="outline" disabled={pending && !dismissibleWhilePending}>{cancelLabel}</Button></AlertDialog.Cancel>
        <Button variant={destructive ? "destructive" : "primary"} disabled={pending} aria-busy={pending} onClick={onConfirm}>{pending ? "Đang xử lý…" : confirmLabel}</Button>
      </div>
    </AlertDialog.Content>
  </AlertDialog.Root>;
}
