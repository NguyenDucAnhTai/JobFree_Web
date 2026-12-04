import type { z } from "zod";
import { AdminApiError } from "../../../api/admin/adminApiClient.ts";

function traceIdOf(raw: unknown): string | undefined {
  if (typeof raw !== "object" || raw === null || !("meta" in raw)) return undefined;
  const meta = (raw as { meta: unknown }).meta;
  if (typeof meta !== "object" || meta === null || !("traceId" in meta)) return undefined;
  const traceId = (meta as { traceId: unknown }).traceId;
  return typeof traceId === "string" ? traceId : undefined;
}

/** Kiểm tra envelope theo hợp đồng; sai hình dạng thì ném AdminApiError("invalid-response"), không đoán dữ liệu. */
export function parseReportsResponse<T extends z.ZodTypeAny>(schema: T, raw: unknown): z.infer<T> {
  const parsed = schema.safeParse(raw);
  if (parsed.success) return parsed.data;
  const firstIssue = parsed.error.issues[0];
  const where = firstIssue ? firstIssue.path.join(".") || "(root)" : "(root)";
  return failInvalid(`Response does not match the API contract at ${where}.`, raw);
}

function failInvalid(message: string, raw: unknown): never {
  throw new AdminApiError(message, "invalid-response", 200, "ERR_CONTRACT_MISMATCH", undefined, undefined, undefined, traceIdOf(raw));
}
