import { Check, Instagram, Mail, MessageCircle, UserRound } from "lucide-react";
import { Link } from "@tanstack/react-router";

import type { QuestId } from "@/domain/credits/wallet";
import { useWallet } from "@/hooks/use-wallet";
import { cn } from "@/lib/utils";

import { Coin } from "./parts";
import { useRedeem } from "./redeem-context";

const QUEST_COPY: Record<QuestId, { title: string; hint: string; icon: typeof Mail }> = {
  signup: { title: "Criar sua conta", hint: "Leva 30 segundos", icon: UserRound },
  email: {
    title: "Ativar sua conta",
    hint: "Abra o link por e-mail e informe seu WhatsApp",
    icon: Mail,
  },
  whatsapp: {
    title: "Entrar no grupo do WhatsApp",
    hint: "Achados do dia no seu celular",
    icon: MessageCircle,
  },
  instagram: { title: "Seguir no Instagram", hint: "@toliso", icon: Instagram },
};

/** Conquistas que dão créditos. `onlyPending` mostra só o que ainda dá para fazer. */
export function QuestList({ onlyPending = false }: { onlyPending?: boolean }) {
  const wallet = useWallet();
  const { openSignUp } = useRedeem();
  const quests = onlyPending
    ? wallet.quests.filter((quest) => !quest.done && quest.available)
    : wallet.quests;

  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[var(--ink)]">
      {quests.map((quest) => {
        const copy = QUEST_COPY[quest.id];
        const Icon = copy.icon;
        const label = `${copy.title}: ganhar ${quest.reward} créditos`;

        return (
          <li key={quest.id} className={cn("qst", quest.done && "qst--done")}>
            <span className="qst__ic">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="qst__t">
              <strong>{copy.title}</strong>
              <span>{copy.hint}</span>
            </span>
            {quest.done ? (
              <span className="qst__go">
                <Check className="size-4" aria-hidden /> Feito
              </span>
            ) : !quest.available ? (
              <span className="qst__go !bg-[var(--tint)] !font-semibold !text-[var(--ink-soft)]">
                {quest.id === "email" ? "Prazo encerrado" : "Em breve"}
              </span>
            ) : wallet.signedIn && quest.id === "email" ? (
              <Link to="/confirmar-email" className="qst__go min-h-11" aria-label={label}>
                +{quest.reward} <Coin />
              </Link>
            ) : wallet.signedIn && quest.href ? (
              <a
                className="qst__go min-h-11"
                href={quest.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                onClick={() => wallet.claimQuest(quest.id)}
              >
                +{quest.reward} <Coin />
              </a>
            ) : (
              <button
                type="button"
                className="qst__go min-h-11 cursor-pointer border-0"
                aria-label={label}
                onClick={openSignUp}
              >
                +{quest.reward} <Coin />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
