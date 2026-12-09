import { createServerFn } from "@tanstack/react-start";

import { DEFAULT_HOME_TICKER, parseHomeTickerConfig } from "@/domain/home/ticker";

import { accountClient, accountConfiguration } from "./account.server";
import { readOperationsState } from "./admin-store.server";

/**
 * Lê só a configuração pública da faixa da home. Em produção usa a RPC `home_ticker`
 * (db/home-ticker-public.sql); sem ela, ou em qualquer falha, volta ao padrão
 * (produtos recentes) — a faixa nunca quebra a home.
 */
export const getHomeTicker = createServerFn({ method: "GET" }).handler(async () => {
  try {
    if (accountConfiguration().kind === "missing") {
      const state = await readOperationsState();
      return parseHomeTickerConfig(state.workspaceSettings?.vitrine);
    }
    const { data, error } = await accountClient().rpc("home_ticker");
    if (error) return DEFAULT_HOME_TICKER;
    return parseHomeTickerConfig(data);
  } catch {
    return DEFAULT_HOME_TICKER;
  }
});
