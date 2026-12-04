import type { InternalRole } from "./internal-role.model.ts";

export interface InternalUser {
  id: string;
  authSubject: string;
  sessionId: string;
  name: string;
  email: string;
  status: "ACTIVE";
  role: InternalRole;
  capabilities: readonly string[];
  sessionNotAfter: string | null;
}
