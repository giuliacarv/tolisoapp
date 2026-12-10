import { describe, expect, it } from "vitest";

import {
  MAX_STORED_EVENTS,
  compactOperationsState,
  createInitialLocalState,
} from "@/services/admin-store.server";

describe("Compactação do estado administrativo", () => {
  it("limita a trilha de eventos e remove idempotência vencida, mantendo a recente", () => {
    const now = Date.parse("2026-12-09T12:00:00.000Z");
    const state = createInitialLocalState();
    state.events = Array.from({ length: MAX_STORED_EVENTS + 50 }, (_, i) => ({
      id: `evt_${i}`,
    })) as unknown as typeof state.events;
    state.idempotency = {
      velha: { payloadHash: "a", response: {}, createdAt: "2026-11-01T00:00:00.000Z" },
      recente: { payloadHash: "b", response: {}, createdAt: "2026-12-08T00:00:00.000Z" },
    };

    compactOperationsState(state, now);

    expect(state.events).toHaveLength(MAX_STORED_EVENTS);
    expect(state.events[0].id).toBe("evt_0");
    expect(Object.keys(state.idempotency)).toEqual(["recente"]);
  });
});
