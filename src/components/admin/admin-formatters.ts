import { MoneyDtoSchema, SignedMoneyDtoSchema } from "../../api/admin/adminApi.types.ts";

const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

const dateTimePartsFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const datePartsFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "UTC",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function formattedParts(formatter: Intl.DateTimeFormat, date: Date) {
  return Object.fromEntries(formatter.formatToParts(date).map(({ type, value }) => [type, value]));
}

export function formatAdminMoney(value: unknown): { kind: "missing" | "invalid" | "value"; text: string } {
  if (value === null || value === undefined) return { kind: "missing", text: "—" };
  const parsed = MoneyDtoSchema.safeParse(value);
  const signed = parsed.success ? undefined : SignedMoneyDtoSchema.safeParse(value);
  const amount = parsed.success ? parsed.data.amount : signed?.success ? signed.data.amount : undefined;
  if (amount === undefined) return { kind: "invalid", text: "Giá trị tiền không hợp lệ" };
  return { kind: "value", text: vndFormatter.format(BigInt(amount)) };
}

const timestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export function formatAdminDateTime(value: string | null | undefined): string {
  if (value == null || value === "") return "—";
  if (!timestampPattern.test(value)) return "Ngày giờ không hợp lệ";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Ngày giờ không hợp lệ";
  const parts = formattedParts(dateTimePartsFormatter, date);
  return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}`;
}

export function formatAdminDate(value: string | null | undefined): string {
  if (value == null || value === "") return "—";
  if (!datePattern.test(value)) return "Ngày không hợp lệ";
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return "Ngày không hợp lệ";
  const parts = formattedParts(datePartsFormatter, date);
  return `${parts.day}/${parts.month}/${parts.year}`;
}
