import { z } from "zod";

const MAX_SIGNED_INT64 = 9_223_372_036_854_775_807n;
const MIN_SIGNED_INT64 = -9_223_372_036_854_775_808n;

const amountString = (
  maxLength: number,
  pattern: RegExp,
  withinInt64: (value: bigint) => boolean,
) => z.string().min(1).max(maxLength).refine((value) => {
  if (value.length > maxLength || !pattern.test(value)) return false;
  try {
    return withinInt64(BigInt(value));
  } catch {
    return false;
  }
});

const unsignedAmount = amountString(19, /^(0|[1-9]\d*)$/, (value) => value <= MAX_SIGNED_INT64);
const signedAmount = amountString(20, /^(0|-?[1-9]\d*)$/, (value) => value >= MIN_SIGNED_INT64 && value <= MAX_SIGNED_INT64);

export const MoneyDtoSchema = z.object({ amount: unsignedAmount, currency: z.literal("VND") }).strict();
export const SignedMoneyDtoSchema = z.object({ amount: signedAmount, currency: z.literal("VND") }).strict();

export type MoneyDto = z.infer<typeof MoneyDtoSchema>;
export type SignedMoneyDto = z.infer<typeof SignedMoneyDtoSchema>;

export interface ApiMeta {
  traceId: string;
  generatedAt: string;
}

export interface ApiEnvelope<T> {
  data: T;
  meta: ApiMeta;
}

export interface CursorPage {
  nextCursor: string | null;
  hasMore: boolean;
  pageSize: number;
}

export interface NumberPage {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface ApiCursorEnvelope<T> extends ApiEnvelope<readonly T[]> {
  page: CursorPage;
}

export interface ApiPagedEnvelope<T> extends ApiEnvelope<readonly T[]> {
  page: NumberPage;
}

export interface BackendProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  code?: string;
  traceId?: string;
  errors?: Readonly<Record<string, readonly string[]>>;
  currentVersion?: number;
}
