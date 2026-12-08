import { ExternalLink, Search, Store } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface HowItWorksStep {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
  highlight: string;
}

export const HOW_IT_WORKS_STEPS: readonly HowItWorksStep[] = [
  {
    id: "buscar",
    icon: Search,
    title: "Busque um produto",
    description: "Digite o que você está procurando.",
    highlight: "A busca pública não exige cadastro.",
  },
  {
    id: "conferir",
    icon: ExternalLink,
    title: "Confira na loja",
    description:
      "Verifique preço, frete, disponibilidade, validade e condições diretamente com a loja.",
    highlight: "Os valores e o estoque podem mudar.",
  },
  {
    id: "decidir",
    icon: Store,
    title: "Decida na loja",
    description: "A compra é concluída no site ou aplicativo da loja responsável.",
    highlight: "Pagamento, entrega e garantia são tratados pela loja.",
  },
];
