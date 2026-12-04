import type { CursorPage, NumberPage } from "../../api/admin/adminApi.types";
import { Button } from "../ui/button";

type PaginationProps =
  | { kind: "cursor"; page: CursorPage; onNext: (cursor: string) => void }
  | { kind: "numbered"; page: NumberPage; onPageChange: (page: number) => void };

export function AdminPagination(props: PaginationProps) {
  if (props.kind === "cursor") {
    const nextCursor = props.page.nextCursor;
    const canLoadNext = props.page.hasMore && nextCursor !== null;
    return (
      <nav aria-label="Phân trang kết quả" className="flex items-center justify-between gap-3">
        <span className="text-sm text-[var(--admin-muted)]">Tối đa {props.page.pageSize} mục mỗi lần tải</span>
        <Button variant="outline" disabled={!canLoadNext} onClick={() => nextCursor && props.onNext(nextCursor)}>
          Tải trang tiếp theo
        </Button>
      </nav>
    );
  }

  const { page } = props;
  return (
    <nav aria-label="Phân trang kết quả" className="flex items-center justify-between gap-3">
      <span className="text-sm text-[var(--admin-muted)]">
        Trang {page.page}{page.totalPages > 0 ? ` / ${page.totalPages}` : ""} · {page.totalCount} mục
      </span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={page.page <= 1} onClick={() => props.onPageChange(page.page - 1)}>
          Trang trước
        </Button>
        <Button variant="outline" size="sm" disabled={page.page >= page.totalPages} onClick={() => props.onPageChange(page.page + 1)}>
          Trang sau
        </Button>
      </div>
    </nav>
  );
}
