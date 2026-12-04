import type { AdminApiError } from "../../api/admin/adminApiClient";
import type { ReactNode } from "react";
import { Button } from "../ui/button";

export type AdminAsyncKind = "loading" | "background-refresh" | "empty" | "no-results" | "stale" | "partial" | "forbidden" | "authentication-required" | "not-found" | "unsupported" | "service-unavailable" | "validation-error" | "conflict";

type AdminAsyncStateProps =
  | { kind: Exclude<AdminAsyncKind, "service-unavailable">; description?: string; loadingView?: ReactNode }
  | { kind: "service-unavailable"; description?: string; onRetry?: () => void }
  | { kind: "error"; error: AdminApiError; onRetry?: () => void };

const stateCopy: Record<AdminAsyncKind, { title: string; description: string }> = {
  loading: { title: "Đang tải dữ liệu", description: "Vui lòng chờ trong giây lát." },
  "background-refresh": { title: "Đang cập nhật", description: "Dữ liệu đang được làm mới; giá trị hiện tại có thể chưa mới nhất." },
  empty: { title: "Chưa có dữ liệu", description: "Yêu cầu đã hoàn tất nhưng chưa có bản ghi." },
  "no-results": { title: "Không tìm thấy kết quả", description: "Thử điều chỉnh bộ lọc hoặc từ khóa tìm kiếm." },
  stale: { title: "Dữ liệu có thể đã cũ", description: "Hãy xác minh độ mới trước khi dùng dữ liệu cho quyết định vận hành." },
  partial: { title: "Dữ liệu chưa đầy đủ", description: "Một phần dữ liệu chưa khả dụng; không xem kết quả là toàn bộ." },
  forbidden: { title: "Không có quyền truy cập", description: "Tài khoản hiện tại không được phép xem nội dung này." },
  "authentication-required": { title: "Cần xác thực lại", description: "Không thể xác nhận phiên truy cập hiện tại." },
  "not-found": { title: "Không tìm thấy bản ghi", description: "Bản ghi không tồn tại hoặc nằm ngoài phạm vi được phép xem." },
  unsupported: { title: "Chưa được hỗ trợ", description: "Chức năng này chưa được kết nối với dữ liệu đã xác minh." },
  "service-unavailable": { title: "Dịch vụ tạm thời không khả dụng", description: "Không thể xác minh dữ liệu lúc này." },
  "validation-error": { title: "Thông tin chưa hợp lệ", description: "Kiểm tra lại dữ liệu đã nhập." },
  conflict: { title: "Dữ liệu đã thay đổi", description: "Tải lại dữ liệu trước khi tiếp tục." },
};

function errorPresentation(error: AdminApiError) {
  if (error.kind === "authentication") return stateCopy["authentication-required"];
  if (error.kind === "forbidden") return stateCopy.forbidden;
  if (error.kind === "dependency-unavailable") {
    return stateCopy["service-unavailable"];
  }
  if (error.kind === "network" || error.kind === "timeout") {
    return { title: "Không thể kết nối", description: "Kiểm tra kết nối rồi thử lại nếu thao tác này hỗ trợ." };
  }
  if (error.kind === "rate-limited") {
    return { title: "Đang có quá nhiều yêu cầu", description: "Chờ một lúc trước khi yêu cầu lại." };
  }
  if (error.kind === "not-found") return stateCopy["not-found"];
  if (error.kind === "conflict") return stateCopy.conflict;
  if (error.kind === "validation") return stateCopy["validation-error"];
  return { title: "Không thể tải dữ liệu", description: "Yêu cầu không hoàn tất. Dữ liệu chưa được xác nhận." };
}

export function AdminAsyncState(props: AdminAsyncStateProps) {
  const isError = props.kind === "error";
  const presentation = isError ? errorPresentation(props.error) : stateCopy[props.kind];
  const traceId = isError ? props.error.traceId : undefined;
  const onRetry = isError || props.kind === "service-unavailable" ? props.onRetry : undefined;
  const role = isError || props.kind === "forbidden" || props.kind === "authentication-required" ? "alert" : "status";

  return (
    <div role={role} aria-live={role === "status" ? "polite" : undefined} className="space-y-2 py-8 text-center">
      <h2 className="text-base font-semibold">{presentation.title}</h2>
      {props.kind === "loading" && props.loadingView ? props.loadingView : <p className="mx-auto max-w-xl text-sm text-[var(--admin-muted)]">{isError ? presentation.description : props.description ?? presentation.description}</p>}
      {traceId && <p className="text-xs text-[var(--admin-muted)]">Mã tra cứu: <code>{traceId}</code></p>}
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>Thử lại</Button>
      )}
    </div>
  );
}
