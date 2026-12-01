import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { type ReactNode } from "react";

import appCss from "../styles.css?url";
import { Toaster } from "@/components/ui/sonner";
import { CookieBanner } from "@/components/legal/cookie-banner";
import { NotFoundPage } from "@/components/not-found-page";
import { AccountCache } from "@/components/auth/account-cache";

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="theme-solaris sol-inner-page flex min-h-dvh items-center justify-center bg-background px-4 py-12 text-foreground">
      <div className="sol-card w-full max-w-md p-8 text-center sm:p-10">
        <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-primary">
          Erro inesperado
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.02em] text-foreground">
          Não foi possível carregar esta página
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Algo deu errado do nosso lado. Tente novamente ou volte para o início.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="sol-pill text-sm"
          >
            Tentar novamente
          </button>
          <a href="/" className="sol-pill-ghost text-sm">
            Voltar ao início
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "author", content: "EconomizAI" },
      { name: "robots", content: "index, follow" },
      { property: "og:site_name", content: "EconomizAI" },
      { property: "og:locale", content: "pt_BR" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Fraunces:opsz,wght@9..144,300;9..144,400;9..144,500&family=Poppins:wght@400;500;600;700;800&family=Bebas+Neue&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.png", type: "image/png", sizes: "512x512" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
    ],
    scripts: [
      {
        // Aplica o tema antes da primeira pintura para evitar flash de tela clara.
        children: `(function(){try{var s=localStorage.getItem("economizai-theme");var d=s?s==="dark":matchMedia("(prefers-color-scheme: dark)").matches;var r=document.documentElement;r.classList.toggle("dark",d);}catch(e){}})();`,
      },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundPage,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    // The pre-paint theme script sets the root class before React hydrates.
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const accountPage =
    /^\/(?:entrar|criar-conta|recuperar-senha|redefinir-senha|minha-conta)(?:\/|$)/.test(pathname);

  return (
    <QueryClientProvider client={queryClient}>
      <AccountCache />
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      {/* Topo: evita cobrir botões de ação (footers de modal / bottom-sheet). */}
      <Toaster position="top-center" offset="calc(var(--header-h) + 0.75rem)" />
      {/* Banner provisório: controla apenas preferências locais, sem carregar rastreadores. */}
      <CookieBanner inline={accountPage} />
    </QueryClientProvider>
  );
}
