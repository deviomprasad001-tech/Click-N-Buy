export * from "./generated/api";

import * as zod from "zod";

export const AuthUserSchema = zod.object({
  id: zod.string(),
  email: zod.string().email().nullable(),
  firstName: zod.string().nullable(),
  lastName: zod.string().nullable(),
  profileImageUrl: zod.string().nullable(),
  role: zod.enum(["ADMIN", "CUSTOMER"]),
});

export type AuthUser = zod.infer<typeof AuthUserSchema>;
