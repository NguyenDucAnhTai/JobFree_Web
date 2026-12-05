export type ReportsTab = "types" | "schedules";

export interface ReportsUrlState {
  tab: ReportsTab;
  scheduleId: string | null;
}

// EX-007/EX-008 trả id lịch dạng UUID; giá trị khác trên URL bị bỏ qua thay vì gọi API.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function readReportsUrlState(searchParams: URLSearchParams): ReportsUrlState {
  const rawScheduleId = searchParams.get("scheduleId")?.trim() ?? "";
  const scheduleId = UUID.test(rawScheduleId) ? rawScheduleId : null;
  const requestedTab = searchParams.get("tab");
  const tab = scheduleId || requestedTab === "schedules" ? "schedules" : "types";
  return { tab, scheduleId };
}

export function withReportsTab(searchParams: URLSearchParams, tab: ReportsTab): URLSearchParams {
  const next = new URLSearchParams(searchParams);
  next.set("tab", tab);
  if (tab === "types") next.delete("scheduleId");
  return next;
}

export function withReportSchedule(searchParams: URLSearchParams, scheduleId: string | null): URLSearchParams {
  const next = new URLSearchParams(searchParams);
  if (scheduleId) {
    next.set("tab", "schedules");
    next.set("scheduleId", scheduleId);
  } else {
    next.delete("scheduleId");
  }
  return next;
}
