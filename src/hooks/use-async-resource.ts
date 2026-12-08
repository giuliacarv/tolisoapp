import { useQuery, type DataTag, type UseQueryOptions } from "@tanstack/react-query";
import { useCallback, useEffect, useSyncExternalStore } from "react";

import { toUserMessage } from "@/services";

/** Estados obrigatórios de qualquer leitura assíncrona. */
export type ResourceStatus = "loading" | "success" | "error";

export interface AsyncResource<T> {
  data: T | null;
  status: ResourceStatus;
  isLoading: boolean;
  /** Consulta inicial ou nova tentativa em andamento. */
  isFetching: boolean;
  /** Sucesso, porém sem nenhum registro (lista vazia / item não encontrado). */
  isEmpty: boolean;
  /** Mensagem já traduzida para o usuário; `null` quando não há erro. */
  error: string | null;
  /** Reexecuta a consulta (usado pelo botão "Tentar novamente"). */
  refetch: () => void;
}

const noSubscription = () => () => {};

/**
 * `false` no servidor e durante a hidratação. O servidor renderiza "carregando";
 * se o cache já tiver dados quando um trecho hidratar, as duas árvores divergem.
 */
function useHydrated() {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
}

/** Considera vazio: null, undefined e arrays sem itens. */
function isEmptyResult(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  return Array.isArray(value) && value.length === 0;
}

/**
 * Adaptador entre o TanStack Query e o contrato `AsyncResource` usado pela UI.
 *
 * Decisão arquitetural: a UI continua consumindo um objeto pequeno e estável
 * (loading / vazio / erro traduzido). O cache, a deduplicação por chave, o
 * stale-while-revalidate e o descarte de respostas fora de ordem passam a ser
 * responsabilidade do Query — não mais de `useEffect` + refs manuais.
 *
 * Efeito prático: `productService.list()` montado em três seções da home
 * dispara UMA leitura em vez de três, e navegar entre rotas volta instantâneo
 * porque o dado em cache é servido antes da revalidação.
 */
export function useResource<T>(
  /**
   * Aceita exatamente o objeto produzido por `queryOptions(...)`.
   * O `DataTag` na chave é o ponto de inferência de `T` — por isso o contrato
   * permanece rigorosamente tipado, sem `any` e sem asserções.
   */
  options: UseQueryOptions<T, Error, T, readonly unknown[]> & {
    queryKey: DataTag<readonly unknown[], T, Error>;
  },
): AsyncResource<T> {
  const query = useQuery(options);
  const hydrated = useHydrated();
  const queryKey = JSON.stringify(options.queryKey);

  const refetch = useCallback(() => {
    void query.refetch();
  }, [query]);

  useEffect(() => {
    if (!query.error) return;
    // Detalhe técnico fica no console; o usuário recebe mensagem genérica.
    console.error("[useResource]", queryKey, query.error);
  }, [query.error, queryKey]);

  const isPending = !hydrated || query.isPending;
  const isError = hydrated && query.isError;
  const data = (hydrated ? (query.data ?? null) : null) as T | null;

  return {
    data,
    status: isError ? "error" : isPending ? "loading" : "success",
    isLoading: isPending,
    isFetching: query.isFetching,
    isEmpty: hydrated && query.isSuccess && isEmptyResult(query.data),
    error: isError ? toUserMessage(query.error) : null,
    refetch,
  };
}
