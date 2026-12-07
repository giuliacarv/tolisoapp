import { normalizeAdminEmail } from "@/domain/admin/auth";

export const ADMIN_ALLOWED_EMAIL = "giuliajcarva@gmail.com";

export function isAllowedAdminEmail(email: string | null | undefined): boolean {
  if (typeof email !== "string") return false;
  return normalizeAdminEmail(email) === ADMIN_ALLOWED_EMAIL;
}
