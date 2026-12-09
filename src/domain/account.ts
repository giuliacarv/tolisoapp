import { z } from "zod";

export const ACCOUNT_TERMS_VERSION = "2026-12-01";
export const ACCOUNT_ACTIVATION_DAYS = 7;

export const whatsappSchema = z
  .string()
  .trim()
  .max(24)
  .regex(/^\+?[\d ()-]+$/, "Informe um número de WhatsApp válido.")
  .transform((value) => value.replace(/\D/g, ""))
  .pipe(z.string().regex(/^[1-9]\d{9,14}$/, "Informe o DDD e o número do WhatsApp."));

export const emailLinkTokenSchema = z.string().regex(/^[a-zA-Z0-9_-]{32,128}$/);

export function accountActivation(
  account: {
    created_at: string;
    app_metadata: Record<string, unknown>;
  },
  now = Date.now(),
) {
  if (account.app_metadata?.activation_required !== true) return null;
  const started = account.app_metadata.activation_started_at;
  const deadline =
    Date.parse(typeof started === "string" ? started : account.created_at) +
    ACCOUNT_ACTIVATION_DAYS * 86_400_000;
  const activated = account.app_metadata.activated_at;
  const activatedAt = typeof activated === "string" ? Date.parse(activated) : NaN;
  return {
    deadline: new Date(deadline).toISOString(),
    pending: !Number.isFinite(activatedAt),
    overdue: !Number.isFinite(activatedAt) && now > deadline,
    rewardEarned: Number.isFinite(activatedAt) && activatedAt <= deadline,
  };
}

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
