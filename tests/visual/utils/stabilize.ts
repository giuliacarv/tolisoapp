import type { Locator, Page } from "@playwright/test";

/**
 * CSS injetado antes da captura para tornar as screenshots determinísticas.
 *
 * Motivo: a home usa o ticker contínuo (`SolTicker`) e transições em hover.
 * Sem congelar esses elementos, cada execução produziria pixels diferentes.
 */
const DETERMINISTIC_CSS = `
  *, *::before, *::after {
    animation-play-state: paused !important;
    animation-delay: -0.0001s !important;
    animation-duration: 0.0001s !important;
    transition-duration: 0.0001s !important;
    transition-delay: 0s !important;
    caret-color: transparent !important;
    scroll-behavior: auto !important;
  }
  /* Marquee do ticker: fixa a posição inicial do trilho. */
  .marquee-track {
    transform: none !important;
  }
`;

const PAGE_LOAD_WAIT_TIMEOUT_MS = 2_000;
const NETWORK_IDLE_WAIT_TIMEOUT_MS = 2_000;
const FONT_READY_TIMEOUT_MS = 5_000;

/** Elementos voláteis que não devem influenciar a comparação de pixels. */
export function volatileRegions(page: Page): Locator[] {
  return [
    // Ano corrente no rodapé e qualquer conteúdo dependente de data/hora.
    page.locator("[data-visual-mask]"),
  ];
}

/**
 * Navega até a rota e estabiliza a página para captura visual.
 */
/**
 * Navega tolerando um reload precoce do Vite.
 *
 * Na primeira visita a uma rota o dev server pode reotimizar dependências e
 * recarregar a página, destruindo o contexto de execução no meio dos scripts
 * de estabilização. Uma segunda tentativa parte de um bundle já aquecido.
 */
async function gotoResilient(page: Page, path: string): Promise<void> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await page.goto(path, { waitUntil: "domcontentloaded", timeout: 15_000 });
      await page.waitForLoadState("load", { timeout: PAGE_LOAD_WAIT_TIMEOUT_MS }).catch(() => {});
      // Sonda barata: se o contexto sobreviver a isto, os scripts pesados
      // abaixo também sobrevivem.
      await page.waitForTimeout(250);
      await page.evaluate(() => document.readyState);
      return;
    } catch (error) {
      if (attempt === 1) throw error;
    }
  }
}

/**
 * Navega para interações sem aguardar fontes ou atividade de rede irrelevantes.
 * As asserções do teste aguardam o conteúdo/controle específico da rota.
 */
export async function gotoInteractive(page: Page, path: string): Promise<void> {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoResilient(page, path);
}

export async function gotoStable(page: Page, path: string): Promise<void> {
  await page.emulateMedia({ reducedMotion: "reduce" });

  // Pré-decide o consentimento de cookies: o banner é fixo no rodapé, cobre
  // conteúdo e intercepta cliques, tornando as capturas não determinísticas.
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "pescaoferta_cookie_consent",
      JSON.stringify({
        essential: true,
        preferences: true,
        analytics: false,
        marketing: false,
        version: 1,
        decidedAt: "2026-01-01T00:00:00.000Z",
      }),
    );
  });

  await gotoResilient(page, path);
  await page
    .waitForLoadState("networkidle", { timeout: NETWORK_IDLE_WAIT_TIMEOUT_MS })
    .catch(() => {
      // HMR pode impedir networkidle; nesse caso a estabilização continua.
    });
  // Espera o `load`: em cold start o Vite pode disparar um reload de
  // otimização de dependências, destruindo o contexto durante os scripts
  // de estabilização abaixo.
  await page.addStyleTag({ content: DETERMINISTIC_CSS });

  // Rola a página inteira para disparar lazy loading e observers de entrada,
  // depois volta ao topo para uma captura consistente.
  await page.evaluate(async () => {
    const step = window.innerHeight;
    const total = document.body.scrollHeight;
    for (let y = 0; y < total; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    window.scrollTo(0, 0);
  });

  // Aguarda imagens decodificadas para evitar espaços em branco na captura.
  await page.evaluate(async () => {
    const images = Array.from(document.images);
    // A rolagem rápida de viewport extremo pode passar antes do limiar de
    // lazy loading do navegador. Força todas as imagens da captura a iniciar.
    images.forEach((image) => {
      image.loading = "eager";
    });

    await Promise.all(
      images.map(
        (image) =>
          new Promise<void>((resolve) => {
            const finish = () => {
              image.removeEventListener("load", finish);
              image.removeEventListener("error", finish);
              resolve();
            };

            if (image.complete) {
              resolve();
              return;
            }

            image.addEventListener("load", finish, { once: true });
            image.addEventListener("error", finish, { once: true });

            // Close the race where the image completes between the first check
            // and registration of the load/error handlers.
            if (image.complete) finish();
          }),
      ),
    );
  });

  // Fontes externas podem terminar depois do evento `load`; aguarde a troca de
  // fallback sem deixar uma rede lenta consumir o timeout inteiro do teste.
  await page.evaluate(async (timeoutMs) => {
    if (document.fonts.status === "loaded") return;
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs)),
    ]);
  }, FONT_READY_TIMEOUT_MS);

  // Congela qualquer animação ainda ativa via Web Animations API. O CSS acima
  // cobre a maioria dos casos, mas marquees recriados após hidratação podem
  // reiniciar e impedir a estabilização da captura.
  await page.evaluate(() => {
    document.getAnimations().forEach((animation) => {
      animation.currentTime = 0;
      animation.pause();
    });
  });

  await page.waitForTimeout(500);
}
