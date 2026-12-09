import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Cpu,
  FileSliders,
  Globe2,
  Inbox,
  Megaphone,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  Tag,
} from "lucide-react";

export type SettingsSectionId =
  | "geral"
  | "editorial"
  | "lojas"
  | "fontes"
  | "afiliados"
  | "categorias"
  | "captura"
  | "distribuicao"
  | "vitrine"
  | "ia"
  | "custos"
  | "sistema";

export interface SettingsSectionMeta {
  readonly id: SettingsSectionId;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly group: "Workspace" | "Catálogo" | "Automação" | "Operação";
  readonly icon: LucideIcon;
  readonly keywords: readonly string[];
}

export const SETTINGS_SECTIONS: readonly SettingsSectionMeta[] = [
  {
    id: "geral",
    label: "Geral e aparência",
    shortLabel: "Geral",
    description: "Perfil, permissões, tema claro/escuro e mapa dos módulos do painel.",
    group: "Workspace",
    icon: SlidersHorizontal,
    keywords: [
      "perfil",
      "tema",
      "escuro",
      "claro",
      "conta",
      "sessão",
      "papel",
      "sandbox",
      "módulos",
    ],
  },
  {
    id: "editorial",
    label: "Curadoria e publicação",
    shortLabel: "Curadoria",
    description: "Padrões aplicados a novos rascunhos, validade e janela de revisão.",
    group: "Workspace",
    icon: FileSliders,
    keywords: ["rascunho", "revisão", "validade", "slug", "tipo", "produto", "oferta", "padrão"],
  },
  {
    id: "lojas",
    label: "Lojas e fontes",
    shortLabel: "Lojas",
    description: "Domínios oficiais, afiliação, frete, janela de revisão e autorização.",
    group: "Catálogo",
    icon: Store,
    keywords: ["loja", "domínio", "afiliado", "frete", "autorização", "extração", "parceiro"],
  },
  {
    id: "fontes",
    label: "Acesso a fontes",
    shortLabel: "Fontes",
    description: "Registre capacidades e evidências antes de integrar uma fonte.",
    group: "Automação",
    icon: Globe2,
    keywords: ["awin", "mercado livre", "feed", "api", "acesso", "direitos", "evidência"],
  },
  {
    id: "afiliados",
    label: "Integrações de afiliados",
    shortLabel: "Afiliados",
    description: "Configure os provedores e teste a geração de links.",
    group: "Automação",
    icon: Globe2,
    keywords: ["shopee", "mercado livre", "afiliados", "api", "homologação"],
  },
  {
    id: "categorias",
    label: "Categorias",
    shortLabel: "Categorias",
    description: "Taxonomia oficial da vitrine pública e dos fluxos de classificação.",
    group: "Catálogo",
    icon: Tag,
    keywords: ["categoria", "taxonomia", "ícone", "vitrine", "catálogo"],
  },
  {
    id: "captura",
    label: "Captura e bookmarklet",
    shortLabel: "Captura",
    description: "Preferências da fila, escudo determinístico e captura 1-clique no navegador.",
    group: "Automação",
    icon: Inbox,
    keywords: ["captura", "bookmarklet", "escudo", "ssrf", "fila", "extração", "html"],
  },
  {
    id: "distribuicao",
    label: "Distribuição e canais",
    shortLabel: "Distribuição",
    description:
      "URL pública, marca SEO, hashtags e textos base para WhatsApp, Telegram e Instagram.",
    group: "Automação",
    icon: Send,
    keywords: ["whatsapp", "telegram", "instagram", "seo", "hashtags", "url", "divulgação"],
  },
  {
    id: "vitrine",
    label: "Faixa da home",
    shortLabel: "Faixa da home",
    description:
      "Frase da faixa animada da home ou, por padrão, os produtos publicados mais recentes.",
    group: "Workspace",
    icon: Megaphone,
    keywords: ["faixa", "ticker", "ribbon", "home", "frase", "vitrine", "letreiro"],
  },
  {
    id: "ia",
    label: "IA e modelos LLM",
    shortLabel: "IA / LLM",
    description: "Provedor ativo no servidor, cotas diárias, orçamento USD e teste de conexão.",
    group: "Automação",
    icon: Cpu,
    keywords: [
      "ia",
      "llm",
      "gemini",
      "groq",
      "ollama",
      "openai",
      "openrouter",
      "conexão",
      "modelo",
    ],
  },
  {
    id: "custos",
    label: "Custos e telemetria",
    shortLabel: "Custos",
    description: "Parâmetros financeiros opcionais e indicadores medidos de operação.",
    group: "Operação",
    icon: BarChart3,
    keywords: ["custo", "hora", "infraestrutura", "câmbio", "telemetria", "eficiência", "métricas"],
  },
  {
    id: "sistema",
    label: "Sistema e segurança",
    shortLabel: "Sistema",
    description: "Ambiente, política de mídia, cabeçalhos, auditoria recente e exportação segura.",
    group: "Operação",
    icon: ShieldCheck,
    keywords: [
      "segurança",
      "mídia",
      "upload",
      "auditoria",
      "exportar",
      "json",
      "supabase",
      "ambiente",
    ],
  },
];

export const VALID_SETTINGS_SECTION_IDS = new Set<string>(SETTINGS_SECTIONS.map((s) => s.id));

export function parseSettingsSection(raw: unknown): SettingsSectionId {
  if (typeof raw === "string" && VALID_SETTINGS_SECTION_IDS.has(raw)) {
    return raw as SettingsSectionId;
  }
  return "geral";
}

export interface SettingsFeedback {
  readonly kind: "error" | "success";
  readonly message: string;
}
