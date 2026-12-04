import * as React from "react";
import type { HTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import * as AvatarPrimitive from "@radix-ui/react-avatar";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import * as LabelPrimitive from "@radix-ui/react-label";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import * as SelectPrimitive from "@radix-ui/react-select";
import * as SeparatorPrimitive from "@radix-ui/react-separator";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "../../utils/cn.util";
import { getAdminTabStopIndex, resolveAdminTabSelection } from "../admin/admin-tabs";

const controlClass = "min-h-9 w-full rounded-[var(--admin-radius-control)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm text-[var(--admin-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-focus)] disabled:cursor-not-allowed disabled:bg-[var(--admin-disabled)] disabled:text-[var(--admin-disabled-foreground)]";

function AdminPortalScope({ children }: { children: ReactNode }) {
  return <div data-admin-console className="admin-portal-scope">{children}</div>;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(controlClass, "min-h-24 resize-y", className)} />;
}

export function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return <LabelPrimitive.Root {...props} className={cn("text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-60", className)} />;
}

export function Select({
  value,
  onValueChange,
  options,
  placeholder = "Chọn một mục",
  disabled,
  className,
  "aria-label": ariaLabel,
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: readonly { value: string; label: string; disabled?: boolean }[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  return <SelectPrimitive.Root value={value} onValueChange={onValueChange} disabled={disabled}>
    <SelectPrimitive.Trigger aria-label={ariaLabel} className={cn(controlClass, "inline-flex items-center justify-between gap-2 text-left", className)}>
      <SelectPrimitive.Value placeholder={placeholder} /><SelectPrimitive.Icon asChild><ChevronDown aria-hidden="true" size={16} /></SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
    <SelectPrimitive.Portal><AdminPortalScope><SelectPrimitive.Content position="popper" sideOffset={4} className="z-[100] max-h-[var(--radix-select-content-available-height)] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-foreground)] shadow-lg">
      <SelectPrimitive.ScrollUpButton className="flex h-7 items-center justify-center"><ChevronUp size={14} /></SelectPrimitive.ScrollUpButton>
      <SelectPrimitive.Viewport className="p-1">{options.map((option) => <SelectPrimitive.Item key={option.value} value={option.value} disabled={option.disabled} className="relative flex min-h-9 cursor-default select-none items-center rounded px-8 pr-3 text-sm outline-none data-[highlighted]:bg-[var(--admin-secondary)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50">
        <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText><SelectPrimitive.ItemIndicator className="absolute left-2"><Check size={14} /></SelectPrimitive.ItemIndicator>
      </SelectPrimitive.Item>)}</SelectPrimitive.Viewport>
      <SelectPrimitive.ScrollDownButton className="flex h-7 items-center justify-center"><ChevronDown size={14} /></SelectPrimitive.ScrollDownButton>
    </SelectPrimitive.Content></AdminPortalScope></SelectPrimitive.Portal>
  </SelectPrimitive.Root>;
}

export function Checkbox({ className, checked, onCheckedChange, disabled, id, "aria-label": ariaLabel, "aria-labelledby": ariaLabelledBy }: {
  className?: string;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}) {
  return <CheckboxPrimitive.Root id={id} aria-label={ariaLabel} aria-labelledby={ariaLabelledBy} checked={checked} onCheckedChange={(value) => onCheckedChange?.(value === true)} disabled={disabled} className={cn("grid size-4 shrink-0 place-items-center rounded-[3px] border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-primary-foreground)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-focus)] disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-[var(--admin-primary)] data-[state=checked]:bg-[var(--admin-primary)]", className)}><CheckboxPrimitive.Indicator><Check size={12} strokeWidth={3} /></CheckboxPrimitive.Indicator></CheckboxPrimitive.Root>;
}

export function RadioGroup({ label, value, options, onChange, name, orientation = "vertical" }: {
  label: string;
  value: string;
  options: readonly { value: string; label: string; disabled?: boolean }[];
  onChange: (value: string) => void;
  name?: string;
  orientation?: "vertical" | "horizontal";
}) {
  const id = React.useId();
  return <fieldset className="grid gap-2"><legend className="text-sm font-medium">{label}</legend><RadioGroupPrimitive.Root name={name} value={value} onValueChange={onChange} orientation={orientation} className={cn("flex gap-3", orientation === "vertical" && "flex-col")}>
    {options.map((option, index) => <Label key={option.value} htmlFor={`${id}-${index}`} className="inline-flex min-h-9 cursor-pointer items-center gap-2 font-normal"><RadioGroupPrimitive.Item id={`${id}-${index}`} value={option.value} disabled={option.disabled} className="grid size-4 place-items-center rounded-full border border-[var(--admin-border)] bg-[var(--admin-surface)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-focus)] disabled:opacity-50 data-[state=checked]:border-[var(--admin-primary)]"><RadioGroupPrimitive.Indicator className="size-2 rounded-full bg-[var(--admin-primary-foreground)]" /></RadioGroupPrimitive.Item>{option.label}</Label>)}
  </RadioGroupPrimitive.Root></fieldset>;
}

export function Switch({ checked, onCheckedChange, label, disabled }: { checked: boolean; onCheckedChange: (checked: boolean) => void; label: string; disabled?: boolean }) {
  const id = React.useId();
  return <div className={cn("inline-flex min-h-9 items-center gap-2 text-sm", disabled && "opacity-60")}><SwitchPrimitive.Root id={id} checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} className="relative h-5 w-9 rounded-full bg-[var(--admin-border)] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--admin-focus)] data-[state=checked]:bg-[var(--admin-primary)]"><SwitchPrimitive.Thumb className="block size-4 translate-x-0.5 rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-[18px] motion-reduce:transition-none" /></SwitchPrimitive.Root><Label htmlFor={id}>{label}</Label></div>;
}

export function Badge({ className, variant = "default", ...props }: HTMLAttributes<HTMLSpanElement> & { variant?: "default" | "outline" | "warning" | "success" | "danger" | "info" }) {
  const styles = {
    default: "border-[var(--admin-border)] bg-[var(--admin-secondary)] text-[var(--admin-foreground)]",
    outline: "border-[var(--admin-border)] bg-transparent text-[var(--admin-muted)]",
    warning: "border-transparent bg-[var(--admin-primary-soft)] text-[#713f12]",
    success: "border-transparent bg-[var(--admin-success-background)] text-[var(--admin-success)]",
    danger: "border-transparent bg-[var(--admin-danger)] text-[var(--admin-danger-foreground)]",
    info: "border-transparent bg-[var(--admin-info-background)] text-[var(--admin-info)]",
  };
  return <span {...props} className={cn("inline-flex min-h-6 items-center rounded border px-2 text-xs font-medium", styles[variant], className)} />;
}

export function Separator({ orientation = "horizontal", className }: { orientation?: "horizontal" | "vertical"; className?: string }) {
  return <SeparatorPrimitive.Root decorative className={cn("shrink-0 bg-[var(--admin-border)]", orientation === "horizontal" ? "h-px w-full" : "h-full w-px", className)} orientation={orientation} />;
}

export function Tooltip({ label, children }: { label: string; children: ReactNode }) {
  return <TooltipPrimitive.Provider delayDuration={350}><TooltipPrimitive.Root><TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger><TooltipPrimitive.Portal><AdminPortalScope><TooltipPrimitive.Content sideOffset={5} className="z-[110] rounded-md bg-[var(--admin-foreground)] px-2 py-1 text-xs text-white shadow-md">{label}<TooltipPrimitive.Arrow className="fill-[var(--admin-foreground)]" /></TooltipPrimitive.Content></AdminPortalScope></TooltipPrimitive.Portal></TooltipPrimitive.Root></TooltipPrimitive.Provider>;
}

// Radix parts are intentionally grouped for the compound-component API.
// eslint-disable-next-line react-refresh/only-export-components
export const Popover = {
  Root: PopoverPrimitive.Root,
  Trigger: PopoverPrimitive.Trigger,
  Anchor: PopoverPrimitive.Anchor,
  Portal: PopoverPrimitive.Portal,
  Close: PopoverPrimitive.Close,
  Content: (props: React.ComponentProps<typeof PopoverPrimitive.Content>) => <PopoverPrimitive.Portal><AdminPortalScope><PopoverPrimitive.Content {...props} className={cn("z-[100] rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3 text-[var(--admin-foreground)] shadow-lg outline-none", props.className)} /></AdminPortalScope></PopoverPrimitive.Portal>,
};

// eslint-disable-next-line react-refresh/only-export-components
export const DropdownMenu = {
  Root: DropdownMenuPrimitive.Root,
  Trigger: DropdownMenuPrimitive.Trigger,
  Portal: DropdownMenuPrimitive.Portal,
  Content: (props: React.ComponentProps<typeof DropdownMenuPrimitive.Content>) => <DropdownMenuPrimitive.Portal><AdminPortalScope><DropdownMenuPrimitive.Content {...props} className={cn("z-[100] min-w-48 rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] p-1 text-[var(--admin-foreground)] shadow-md outline-none", props.className)} /></AdminPortalScope></DropdownMenuPrimitive.Portal>,
  Item: (props: React.ComponentProps<typeof DropdownMenuPrimitive.Item>) => <DropdownMenuPrimitive.Item {...props} className={cn("flex min-h-9 cursor-default items-center rounded px-2 text-sm outline-none focus:bg-[var(--admin-secondary)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50", props.className)} />,
  Separator: DropdownMenuPrimitive.Separator,
};

// eslint-disable-next-line react-refresh/only-export-components
export const Dialog = {
  Root: DialogPrimitive.Root,
  Trigger: DialogPrimitive.Trigger,
  Portal: DialogPrimitive.Portal,
  Close: DialogPrimitive.Close,
  Overlay: (props: React.ComponentProps<typeof DialogPrimitive.Overlay>) => <DialogPrimitive.Overlay {...props} className={cn("fixed inset-0 z-[90] bg-black/45 transition-opacity data-[state=open]:opacity-100 data-[state=closed]:opacity-0 motion-reduce:transition-none", props.className)} />,
  Content: (props: React.ComponentProps<typeof DialogPrimitive.Content>) => <DialogPrimitive.Portal><AdminPortalScope><DialogPrimitive.Overlay className="fixed inset-0 z-[90] bg-black/45 data-[state=closed]:opacity-0 data-[state=open]:opacity-100 motion-reduce:transition-none" /><DialogPrimitive.Content {...props} className={cn("fixed left-1/2 top-1/2 z-[100] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-foreground)] shadow-lg outline-none", props.className)} /></AdminPortalScope></DialogPrimitive.Portal>,
  Title: DialogPrimitive.Title,
  Description: DialogPrimitive.Description,
};

// eslint-disable-next-line react-refresh/only-export-components
export const AlertDialog = {
  Root: AlertDialogPrimitive.Root,
  Trigger: AlertDialogPrimitive.Trigger,
  Portal: AlertDialogPrimitive.Portal,
  Overlay: (props: React.ComponentProps<typeof AlertDialogPrimitive.Overlay>) => <AlertDialogPrimitive.Overlay {...props} className={cn("fixed inset-0 z-[90] bg-black/45 transition-opacity data-[state=open]:opacity-100 data-[state=closed]:opacity-0 motion-reduce:transition-none", props.className)} />,
  Content: (props: React.ComponentProps<typeof AlertDialogPrimitive.Content>) => <AlertDialogPrimitive.Portal><AdminPortalScope><AlertDialogPrimitive.Overlay className="fixed inset-0 z-[90] bg-black/45 data-[state=closed]:opacity-0 data-[state=open]:opacity-100 motion-reduce:transition-none" /><AlertDialogPrimitive.Content {...props} className={cn("fixed left-1/2 top-1/2 z-[100] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 text-[var(--admin-foreground)] shadow-lg outline-none", props.className)} /></AdminPortalScope></AlertDialogPrimitive.Portal>,
  Title: AlertDialogPrimitive.Title,
  Description: AlertDialogPrimitive.Description,
  Cancel: AlertDialogPrimitive.Cancel,
  Action: AlertDialogPrimitive.Action,
};

// eslint-disable-next-line react-refresh/only-export-components
export const Avatar = {
  Root: AvatarPrimitive.Root,
  Image: AvatarPrimitive.Image,
  Fallback: (props: React.ComponentProps<typeof AvatarPrimitive.Fallback>) => <AvatarPrimitive.Fallback {...props} className={cn("grid size-8 place-items-center overflow-hidden rounded-full bg-[var(--admin-secondary)] text-xs font-bold text-[var(--admin-foreground)]", props.className)} />,
};

export function Tabs({ label, value, onValueChange, tabs }: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  tabs: readonly { value: string; label: string; content: ReactNode; disabled?: boolean }[];
}) {
  const activeIndex = resolveAdminTabSelection(tabs, value);
  const tabStopIndex = getAdminTabStopIndex(tabs, activeIndex);
  return <TabsPrimitive.Root value={tabs[activeIndex]?.value ?? ""} onValueChange={onValueChange}>
    <TabsPrimitive.List aria-label={label} className="flex gap-1 border-b border-[var(--admin-border)]">
      {tabs.map((tab, index) => <TabsPrimitive.Trigger key={tab.value} value={tab.value} disabled={tab.disabled} tabIndex={tabStopIndex === index ? 0 : -1} className="min-h-10 border-b-2 border-transparent px-3 text-sm text-[var(--admin-muted)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-focus)] data-[state=active]:border-[var(--admin-primary)] data-[state=active]:font-semibold data-[state=active]:text-[var(--admin-foreground)] disabled:opacity-50">{tab.label}</TabsPrimitive.Trigger>)}
    </TabsPrimitive.List>
    {tabs.map((tab) => <TabsPrimitive.Content key={tab.value} value={tab.value} tabIndex={0} className="pt-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-focus)]">{tab.content}</TabsPrimitive.Content>)}
  </TabsPrimitive.Root>;
}

