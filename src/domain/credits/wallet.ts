/**
 * CARTEIRA DE CRÉDITOS — regras puras.
 * O saldo é calculado a partir de entradas guardadas no navegador:
 * `quest:<id>` (conquista registrada) e `redeem:<item>:<custo>` (resgate).
 * Sem valor financeiro; um ledger no servidor substitui esta fonte no futuro.
 */

export type QuestId = "signup" | "email" | "whatsapp" | "instagram";

export interface QuestRule {
  readonly id: QuestId;
  readonly reward: number;
  /** false quando a ação ainda não tem destino configurado. */
  readonly available: boolean;
}

/** Conquistas cumpridas pelo simples fato de a conta estar aberta e confirmada. */
const ACCOUNT_QUESTS: readonly QuestId[] = ["signup", "email"];

const questEntry = (id: QuestId) => `quest:${id}`;
const redemptionPrefix = (itemKey: string) => `redeem:${itemKey}:`;

export function redemptionEntry(itemKey: string, cost: number): string {
  return `${redemptionPrefix(itemKey)}${cost}`;
}

export function buildWallet<Rule extends QuestRule>({
  quests,
  signedIn,
  entries,
}: {
  quests: readonly Rule[];
  signedIn: boolean;
  entries: readonly string[];
}) {
  const stored = new Set(entries);
  const list = quests.map((quest) => ({
    ...quest,
    done:
      signedIn &&
      quest.available &&
      (ACCOUNT_QUESTS.includes(quest.id) || stored.has(questEntry(quest.id))),
  }));
  const earned = list.reduce((sum, quest) => sum + (quest.done ? quest.reward : 0), 0);
  const spent = signedIn
    ? entries.reduce((sum, entry) => {
        const cost = entry.startsWith("redeem:") ? Number(entry.split(":").at(-1)) : 0;
        return sum + (Number.isInteger(cost) && cost > 0 ? cost : 0);
      }, 0)
    : 0;

  return {
    quests: list,
    earned,
    balance: Math.max(0, earned - spent),
    totalAvailable: list.reduce((sum, quest) => sum + (quest.available ? quest.reward : 0), 0),
  };
}

export type RedemptionPlan =
  | { status: "already" }
  | { status: "insufficient"; missing: number }
  | { status: "ok"; entry: string };

export function planRedemption({
  entries,
  balance,
  itemKey,
  cost,
}: {
  entries: readonly string[];
  balance: number;
  itemKey: string;
  cost: number;
}): RedemptionPlan {
  if (entries.some((entry) => entry.startsWith(redemptionPrefix(itemKey)))) {
    return { status: "already" };
  }
  if (balance < cost) return { status: "insufficient", missing: cost - balance };
  return { status: "ok", entry: redemptionEntry(itemKey, cost) };
}

/** Resgate de vários itens de uma vez: ou o saldo cobre todos, ou nenhum é cobrado. */
export function planBulkRedemption({
  entries,
  balance,
  items,
}: {
  entries: readonly string[];
  balance: number;
  items: readonly { itemKey: string; cost: number }[];
}) {
  const pending = items.filter(
    ({ itemKey }) => !entries.some((entry) => entry.startsWith(redemptionPrefix(itemKey))),
  );
  const total = pending.reduce((sum, item) => sum + item.cost, 0);
  if (balance < total) {
    return { status: "insufficient" as const, total, missing: total - balance };
  }
  return {
    status: "ok" as const,
    total,
    entries: pending.map((item) => redemptionEntry(item.itemKey, item.cost)),
  };
}

export { questEntry };
