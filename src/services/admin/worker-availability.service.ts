import { adminApi } from "../../api/admin/adminApi.config.ts";
import {
  workerAvailabilityResponseSchema,
  workerAvailabilityStreamEventSchema,
} from "../../api/admin/contracts/worker-availability.schema.ts";
import { AdminApiError } from "../../api/admin/adminApiClient.ts";
import type { WorkerAvailabilitySnapshot, WorkerAvailabilityStreamEvent } from "../../api/admin/contracts/worker-availability.schema.ts";

// RT-001 — GET /v1/internal/realtime/worker-availability.
export async function getWorkerAvailability(signal?: AbortSignal): Promise<WorkerAvailabilitySnapshot> {
  const response = await adminApi.request<unknown>("GET", "realtime/worker-availability", { signal });
  return workerAvailabilityResponseSchema.parse(response).data;
}

// RT-002 — GET /v1/internal/realtime/worker-availability/stream.
export async function openWorkerAvailabilityStream(signal: AbortSignal): Promise<Response> {
  const response = await adminApi.openStream("realtime/worker-availability/stream", { signal });
  if (!response.headers.get("content-type")?.toLowerCase().startsWith("text/event-stream") || !response.body) {
    await response.body?.cancel();
    throw new AdminApiError("Luồng dữ liệu trả về không đúng định dạng.", "invalid-response", response.status);
  }
  return response;
}

async function* readSseEvents(response: Response, signal: AbortSignal): AsyncGenerator<WorkerAvailabilityStreamEvent> {
  if (!response.body) throw new AdminApiError("Luồng dữ liệu không có nội dung.", "invalid-response");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let eventName = "";
  let eventId = "";
  let data: string[] = [];
  const dispatch = (): WorkerAvailabilityStreamEvent | undefined => {
    if (data.length === 0) { eventName = ""; return undefined; }
    let parsed: unknown;
    try { parsed = JSON.parse(data.join("\n")) as unknown; }
    catch { throw new AdminApiError("Luồng dữ liệu chứa sự kiện không hợp lệ.", "invalid-response"); }
    const event = workerAvailabilityStreamEventSchema.parse({ event: eventName, id: eventId, data: parsed });
    const sequence = event.event === "snapshot" ? event.data.sequence : event.event === "delta" ? event.data.sequence : Number(event.id);
    if (!Number.isSafeInteger(Number(event.id)) || Number(event.id) !== sequence) {
      throw new AdminApiError("Mốc dữ liệu trong luồng không hợp lệ.", "invalid-response");
    }
    eventName = ""; eventId = ""; data = [];
    return event;
  };
  const processLine = (line: string): WorkerAvailabilityStreamEvent | undefined => {
    if (!line) return dispatch();
    if (line.startsWith(":")) return undefined;
    const separator = line.indexOf(":");
    const field = separator < 0 ? line : line.slice(0, separator);
    const value = separator < 0 ? "" : line.slice(separator + 1).replace(/^ /, "");
    if (field === "event") eventName = value;
    else if (field === "id" && !value.includes("\0")) eventId = value;
    else if (field === "data") {
      if (data.reduce((size, line) => size + line.length, value.length) > 65_536) {
        throw new AdminApiError("Sự kiện realtime vượt quá giới hạn cho phép.", "invalid-response");
      }
      data.push(value);
    }
    return undefined;
  };

  try {
    while (!signal.aborted) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      if (buffer.length > 65_536) throw new AdminApiError("Sự kiện realtime vượt quá giới hạn cho phép.", "invalid-response");
      let match: RegExpExecArray | null;
      while ((match = /[\r\n]/.exec(buffer)) !== null) {
        if (match[0] === "\r" && match.index === buffer.length - 1 && !done) break;
        const width = match[0] === "\r" && buffer[match.index + 1] === "\n" ? 2 : 1;
        const line = buffer.slice(0, match.index);
        buffer = buffer.slice(match.index + width);
        const event = processLine(line);
        if (event) yield event;
      }
      if (done) {
        if (buffer) processLine(buffer);
        break;
      }
    }
  } finally {
    try { await reader.cancel(); } catch { /* The stream may already be closed. */ }
    reader.releaseLock();
  }
}

function retryDelay(error: unknown, attempt: number): number {
  if (error instanceof AdminApiError && error.status === 429 && typeof error.responseHeaders === "object" && error.responseHeaders !== null) {
    const value = (error.responseHeaders as Record<string, unknown>)["retry-after"];
    if (typeof value === "string" && /^\d+$/.test(value)) return Math.min(30_000, Number(value) * 1000);
  }
  const ceiling = Math.min(10_000, 500 * 2 ** attempt);
  return Math.round(ceiling / 2 + Math.random() * ceiling / 2);
}

export async function subscribeWorkerAvailability({
  signal,
  onEvent,
  onStatus,
}: {
  signal: AbortSignal;
  onEvent: (event: WorkerAvailabilityStreamEvent) => void;
  onStatus: (status: "connecting" | "connected" | "syncing" | "stale" | "error" | "forbidden" | "authentication") => void;
}): Promise<void> {
  let failedConnections = 0;
  while (!signal.aborted) {
    onStatus(failedConnections ? "syncing" : "connecting");
    try {
      const response = await openWorkerAvailabilityStream(signal);
      let gotSnapshot = false;
      for await (const event of readSseEvents(response, signal)) {
        if (signal.aborted) return;
        if (event.event === "snapshot") { gotSnapshot = true; onStatus("connected"); }
        if (event.event === "delta") onStatus("syncing");
        onEvent(event);
      }
      if (signal.aborted) return;
      if (!gotSnapshot) throw new AdminApiError("Luồng đã đóng trước khi đồng bộ snapshot.", "invalid-response");
      throw new AdminApiError("Luồng cập nhật đã ngắt kết nối.", "network");
    } catch (error) {
      if (signal.aborted || (error instanceof AdminApiError && error.kind === "cancelled")) return;
      if (error instanceof AdminApiError && (error.status === 401 || error.status === 403 || error.kind === "authentication" || error.kind === "forbidden")) {
        onStatus(error.status === 403 || error.kind === "forbidden" ? "forbidden" : "authentication");
        return;
      }
      if (++failedConnections > 5) { onStatus("error"); return; }
      onStatus("stale");
      await new Promise<void>((resolve) => {
        const finish = () => { clearTimeout(timer); signal.removeEventListener("abort", finish); resolve(); };
        const timer = setTimeout(finish, retryDelay(error, failedConnections - 1));
        signal.addEventListener("abort", finish, { once: true });
      });
    }
  }
}
