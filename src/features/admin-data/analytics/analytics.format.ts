// Hàm định dạng thuần cho màn analytics (tách khỏi file component để giữ fast refresh).
import { formatAdminMoney } from "../../../components/admin/admin-formatters.ts";
import type { MoneyDto } from "../../../api/admin/adminApi.types.ts";

export function formatMoney(value: MoneyDto | null | undefined): string {
  return formatAdminMoney(value).text;
}

/** Số tiền cho biểu đồ; null khi thiếu để không vẽ thành 0. */
export function moneyToNumber(value: MoneyDto | null | undefined): number | null {
  if (!value) return null;
  const amount = Number(value.amount);
  return Number.isFinite(amount) ? amount : null;
}

/** Định dạng giá trị KPI; giữ null để thẻ hiện "Chưa có dữ liệu" thay vì một con số. */
export function show<T>(value: T | null | undefined, format: (value: T) => string): string | null {
  return value === null || value === undefined ? null : format(value);
}
