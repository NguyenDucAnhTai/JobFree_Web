import { z } from "zod";
import { INTERNAL_ROLE } from "../../models/internal-role.model.ts";

const sessionContextDataSchema = z.object({
  actorId: z.string().uuid(),
  authSubject: z.string().uuid(),
  sessionId: z.string().uuid(),
  displayName: z.string(),
  email: z.string().email(),
  status: z.literal("ACTIVE"),
  roles: z.array(z.string()),
  capabilities: z.array(z.string()),
  sessionNotAfter: z.string().datetime({ offset: true }).nullable(),
}).strict();

const roleMap = {
  admin_system: INTERNAL_ROLE.ADMIN_SYSTEM,
  admin_data: INTERNAL_ROLE.ADMIN_DATA,
  staff: INTERNAL_ROLE.CUSTOMER_SUPPORT,
} as const;

export const adminSessionContextEnvelopeSchema = z.object({
  data: sessionContextDataSchema,
  meta: z.object({
    traceId: z.string(),
    generatedAt: z.string().datetime({ offset: true }),
  }).strict(),
}).strict().superRefine(({ data }, context) => {
  if (data.roles.length !== 1 || !Object.hasOwn(roleMap, data.roles[0] ?? "")) {
    context.addIssue({ code: "custom", path: ["data", "roles"], message: "Expected exactly one supported internal role." });
  }
  if (data.sessionNotAfter && Date.parse(data.sessionNotAfter) <= Date.now()) {
    context.addIssue({ code: "custom", path: ["data", "sessionNotAfter"], message: "Session context is expired." });
  }
}).transform(({ data, meta }) => {
  const roleCode = data.roles[0] as keyof typeof roleMap;
  return {
    principal: {
      id: data.actorId,
      authSubject: data.authSubject,
      sessionId: data.sessionId,
      name: data.displayName,
      email: data.email,
      status: data.status,
      role: roleMap[roleCode as keyof typeof roleMap],
      capabilities: data.capabilities,
      sessionNotAfter: data.sessionNotAfter,
    },
    meta,
  };
});

export type VerifiedAdminPrincipal = z.infer<typeof adminSessionContextEnvelopeSchema>["principal"];
