import { z } from "zod";

export const ACCOUNT_TERMS_VERSION = "2026-12-01";

export const emailSchema = z.string().trim().email("Informe um e-mail válido.").max(255);
export const passwordSchema = z.string().min(8, "Use pelo menos 8 caracteres.").max(128);
export const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Informe seu nome.")
    .max(100, "O nome deve ter no máximo 100 caracteres."),
});
export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(128) });
export const registrationSchema = loginSchema.extend({
  password: passwordSchema,
  fullName: profileSchema.shape.fullName,
  acceptTerms: z.literal(true),
});
export const registrationFormSchema = registrationSchema
  .extend({
    acceptTerms: z.boolean(),
    confirmPassword: z.string().min(1, "Confirme sua senha."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "As senhas precisam ser iguais.",
  })
  .refine((values) => values.acceptTerms, {
    path: ["acceptTerms"],
    message: "É necessário aceitar os termos para continuar.",
  });
export type RegistrationFormValues = z.infer<typeof registrationFormSchema>;
export const productIdSchema = z.string().trim().min(1).max(200);

/** Only internal paths can be used after login/confirmation. */
export function safeAccountReturn(value: unknown): string {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    Array.from(value).some((character) => character === "\\" || character.charCodeAt(0) <= 32)
  ) {
    return "/minha-conta";
  }
  try {
    const parsed = new URL(value, "https://internal.invalid");
    return parsed.origin === "https://internal.invalid"
      ? parsed.pathname + parsed.search + parsed.hash
      : "/minha-conta";
  } catch {
    return "/minha-conta";
  }
}

export const accountCodeSchema = z.object({
  email: emailSchema,
  token: z
    .string()
    .trim()
    .regex(/^\d{6,8}$/, "Informe o código de 6 a 8 dígitos recebido por e-mail."),
});
export const mfaFactorIdSchema = z.string().uuid("Fator de segurança inválido.");
export const mfaCodeSchema = z
  .string()
  .regex(/^\d{6}$/, "Informe o código de 6 dígitos do autenticador.");
export const resetPasswordSchema = accountCodeSchema.extend({
  password: passwordSchema,
  mfaCode: mfaCodeSchema.optional(),
});
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Informe sua senha atual.").max(128),
  password: passwordSchema,
});
export const changePasswordFormSchema = changePasswordSchema
  .extend({ confirmPassword: z.string().min(1, "Confirme a nova senha.").max(128) })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "As senhas precisam ser iguais.",
  });
export const mfaFactorCodeSchema = z.object({
  factorId: mfaFactorIdSchema,
  code: mfaCodeSchema,
});
export const accountDeletionSchema = z.object({
  token: z
    .string()
    .trim()
    .regex(/^\d{6,8}$/, "Informe o código de 6 a 8 dígitos recebido por e-mail."),
  confirmation: z.literal("EXCLUIR MINHA CONTA"),
});
export const emailChangeSchema = z.object({ email: emailSchema });
export const signOutScopeSchema = z.object({ scope: z.enum(["others", "global"]) });
