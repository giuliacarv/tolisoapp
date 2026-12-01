import { afterEach, describe, expect, it } from "vitest";

import {
  COOKIE_CONSENT_STORAGE_KEY,
  COOKIE_CONSENT_VERSION,
  acceptAllConsent,
  defaultConsent,
  readConsent,
  writeConsent,
} from "@/lib/cookie-consent";
import { renderErrorPage } from "@/lib/error-page";

function mockWindowStorage() {
  const store = new Map<string, string>();
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
  Object.defineProperty(globalThis, "window", {
    value: { localStorage: storage },
    configurable: true,
    writable: true,
  });
  return store;
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
});

describe("cookie-consent", () => {
  it("mantém categorias não essenciais desativadas por padrão", () => {
    const consent = defaultConsent();
    expect(consent.essential).toBe(true);
    expect(consent.preferences).toBe(false);
    expect(consent.analytics).toBe(false);
    expect(consent.marketing).toBe(false);
    expect(consent.version).toBe(COOKIE_CONSENT_VERSION);
  });

  it("ignora JSON inválido ou versão antiga no localStorage", () => {
    const store = mockWindowStorage();

    expect(readConsent()).toBeNull();

    store.set(COOKIE_CONSENT_STORAGE_KEY, "{invalido");
    expect(readConsent()).toBeNull();

    store.set(
      COOKIE_CONSENT_STORAGE_KEY,
      JSON.stringify({ ...acceptAllConsent(), version: COOKIE_CONSENT_VERSION + 99 }),
    );
    expect(readConsent()).toBeNull();
  });

  it("grava e restaura consentimento preservando essenciais sempre ativos", () => {
    mockWindowStorage();

    writeConsent({
      ...defaultConsent(),
      preferences: true,
      analytics: false,
      marketing: false,
    });

    const loaded = readConsent();
    expect(loaded).not.toBeNull();
    expect(loaded?.essential).toBe(true);
    expect(loaded?.preferences).toBe(true);
    expect(loaded?.analytics).toBe(false);
    expect(loaded?.marketing).toBe(false);
  });
});

describe("renderErrorPage", () => {
  it("renderiza fallback 500 em pt-BR no visual Solaris com ações de recuperação", () => {
    const html = renderErrorPage();
    expect(html).toContain('lang="pt-BR"');
    expect(html).toContain("Não foi possível carregar esta página");
    expect(html).toContain("Tentar novamente");
    expect(html).toContain('href="/"');
  });
});
