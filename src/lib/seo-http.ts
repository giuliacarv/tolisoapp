/**
 * CONTROLES HTTP SSR PARA CONTRATO DE STATUS E HEADERS DE SEO (T02 / T04)
 * ---------------------------------------------------------------------------
 * Usa `createIsomorphicFn` do TanStack Start para executar no servidor SSR e
 * virar no-op seguro no bundle de cliente.
 */

import { createIsomorphicFn } from "@tanstack/react-start";
import { setResponseHeader, setResponseStatus } from "@tanstack/react-start/server";

/**
 * Marca falhas transitórias de backend/catálogo no SSR como HTTP 503 com
 * `Retry-After`, `Cache-Control: no-store` e `X-Robots-Tag: noindex, nofollow`.
 * Evita mascarar erro de backend como 404 falso ou 200 vazio (T02).
 */
export const markSsrBackendUnavailable = createIsomorphicFn()
  .server((retryAfterSeconds = 60) => {
    try {
      setResponseStatus(503);
      setResponseHeader("Retry-After", String(retryAfterSeconds));
      setResponseHeader("Cache-Control", "no-store");
      setResponseHeader("X-Robots-Tag", "noindex, nofollow");
    } catch {
      // Fora de contexto de requisição HTTP (ex.: testes unitários).
    }
  })
  .client(() => {
    // No-op no cliente.
  });

/**
 * Reforça o cabeçalho HTTP `X-Robots-Tag` no SSR quando a política unificada
 * decide `noindex` para a rota atual (ex.: oferta simbólica, expirada, busca ou hub vazio).
 */
export const applySsrRobotsHeader = createIsomorphicFn()
  .server((directive: "noindex, follow" | "noindex, nofollow") => {
    try {
      setResponseHeader("X-Robots-Tag", directive);
    } catch {
      // Fora de contexto de requisição HTTP.
    }
  })
  .client(() => {
    // No-op no cliente.
  });
