import { describe, expect, it, vi } from "vitest";

import { newsletterSignupSchema } from "@/domain/newsletter";
import { syncResendContact } from "@/services/newsletter.server";

describe("newsletterSignupSchema", () => {
  it("normaliza o e-mail e exige consentimento explícito", () => {
    const parsed = newsletterSignupSchema.parse({ email: "  Ana@Email.COM ", consent: true });
    expect(parsed).toMatchObject({ email: "ana@email.com", website: "", source: "site" });
    expect(
      newsletterSignupSchema.safeParse({ email: "ana@email.com", consent: false }).success,
    ).toBe(false);
  });

  it("recusa e-mail inválido e troca origem malformada por 'site'", () => {
    expect(newsletterSignupSchema.safeParse({ email: "ana", consent: true }).success).toBe(false);
    const parsed = newsletterSignupSchema.parse({
      email: "ana@email.com",
      consent: true,
      source: "<script>",
    });
    expect(parsed.source).toBe("site");
  });
});

describe("syncResendContact", () => {
  it("não chama o Resend sem chave configurada", async () => {
    const fetchImpl = vi.fn();
    await expect(syncResendContact("ana@email.com", {}, fetchImpl)).resolves.toBe("skipped");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("envia o contato ao segmento configurado", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, status: 201 });
    await expect(
      syncResendContact("ana@email.com", { apiKey: "re_test", segmentId: "seg_1" }, fetchImpl),
    ).resolves.toBe("synced");
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("https://api.resend.com/contacts");
    expect(JSON.parse(init.body)).toEqual({
      email: "ana@email.com",
      unsubscribed: false,
      segments: [{ id: "seg_1" }],
    });
  });

  it("não derruba a inscrição quando o Resend falha", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const rejected = vi.fn().mockResolvedValue({ ok: false, status: 422 });
    const offline = vi.fn().mockRejectedValue(new TypeError("offline"));
    await expect(syncResendContact("a@b.co", { apiKey: "k" }, rejected)).resolves.toBe("failed");
    await expect(syncResendContact("a@b.co", { apiKey: "k" }, offline)).resolves.toBe("failed");
    expect(warn.mock.calls.flat().join(" ")).not.toContain("a@b.co");
    warn.mockRestore();
  });
});
