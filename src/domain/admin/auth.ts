import { z } from "zod";

export function normalizeAdminEmail(value: string): string {
  return value.trim().toLowerCase();
}

export const adminLoginEmailSchema = z
  .string()
  .trim()
  .min(1, "Informe seu e-mail.")
  .email("Informe um e-mail válido.")
  .max(255, "O e-mail deve ter no máximo 255 caracteres.")
  .transform((value) => value.toLowerCase());

export const adminLoginTokenSchema = z
  .string()
  .trim()
  .regex(/^\d{6,8}$/, "Informe o código de 6 a 8 dígitos recebido por e-mail.");

export const adminLoginCodeSchema = z.object({
  email: adminLoginEmailSchema,
  token: adminLoginTokenSchema,
});

export type AdminLoginRequestResult =
  | { readonly ok: true; readonly message: string }
  | {
      readonly ok: false;
      readonly code: "validation" | "forbidden" | "unconfigured" | "rate_limited" | "unavailable";
      readonly message: string;
    };

export type AdminLoginVerifyResult =
  | { readonly ok: true; readonly redirectTo: "/admin" }
  | {
      readonly ok: false;
      readonly code: "validation" | "forbidden" | "invalid_code" | "unconfigured" | "unavailable";
      readonly message: string;
    };

export interface AdminLoginState {
  readonly configured: boolean;
  readonly localSandbox: boolean;
  readonly authenticated: boolean;
  readonly authorized: boolean;
  readonly email: string | null;
}
