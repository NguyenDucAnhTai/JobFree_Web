import { z } from "zod";

const instantSchema = z.iso.datetime({ offset: true });
const regionSchema = z.object({
  regionId: z.string().uuid(),
  availableWorkers: z.number().int().nonnegative().safe(),
  busyWorkers: z.number().int().nonnegative().safe(),
}).strict();

export const workerAvailabilitySnapshotSchema = z.object({
  asOf: instantSchema,
  sequence: z.number().int().nonnegative().safe(),
  totalAvailable: z.number().int().nonnegative().safe(),
  regions: z.array(regionSchema).max(200),
  freshness: z.enum(["FRESH", "STALE", "UNKNOWN"]),
}).strict();

export const workerAvailabilityResponseSchema = z.object({
  data: workerAvailabilitySnapshotSchema,
  meta: z.object({ traceId: z.string(), generatedAt: instantSchema }).strict(),
}).strict();

export const workerAvailabilityStreamEventSchema = z.discriminatedUnion("event", [
  z.object({
    event: z.literal("snapshot"),
    id: z.string().regex(/^\d+$/),
    data: workerAvailabilitySnapshotSchema,
  }).strict(),
  z.object({
    event: z.literal("delta"),
    id: z.string().regex(/^\d+$/),
    data: z.object({
      sequence: z.number().int().nonnegative().safe(),
      regionId: z.string().uuid(),
      availableWorkers: z.number().int().nonnegative().safe(),
      busyWorkers: z.number().int().nonnegative().safe(),
    }).strict(),
  }).strict(),
  z.object({ event: z.literal("heartbeat"), id: z.string().regex(/^\d+$/), data: z.null() }).strict(),
]);

export type WorkerAvailabilitySnapshot = z.infer<typeof workerAvailabilitySnapshotSchema>;
export type WorkerAvailabilityStreamEvent = z.infer<typeof workerAvailabilityStreamEventSchema>;
