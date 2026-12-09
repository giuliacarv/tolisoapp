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
import { RedeemProvider } from "@/components/brand/redeem-provider";
import { CookieBanner } from "@/components/legal/cookie-banner";
import { NotFoundPage } from "@/components/not-found-page";
import { AccountCache } from "@/components/auth/account-cache";
import { GlobalHeader, MobileSiteNavigation } from "@/components/home3/global-navigation";
import { SITE_NAME, SITE_THEME_COLOR, SOCIAL_IMAGE_ALT, SOCIAL_IMAGE_URL } from "@/config/site";

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="theme-solaris sol-inner-page flex min-h-dvh items-center justify-center bg-background px-4 py-12 text-foreground">
      <div className="sol-card w-full max-w-md p-8 text-center sm:p-10">
        <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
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
      { name: "theme-color", content: SITE_THEME_COLOR },
      { name: "author", content: SITE_NAME },
      {
        name: "robots",
        content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:locale", content: "pt_BR" },
      { property: "og:type", content: "website" },
      { property: "og:image", content: SOCIAL_IMAGE_URL },
      { property: "og:image:secure_url", content: SOCIAL_IMAGE_URL },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: SOCIAL_IMAGE_ALT },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: SOCIAL_IMAGE_URL },
      { name: "twitter:image:alt", content: SOCIAL_IMAGE_ALT },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,200..800&family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.png", type: "image/png", sizes: "512x512" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundPage,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const publicTheme = !/^\/admin(?:\/|$)/.test(pathname);

  return (
    <html lang="pt-BR" className={publicTheme ? "t-feira" : undefined}>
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
  const isAdminPage = /^\/admin(?:\/|$)/.test(pathname);
  const accountPage =
    /^\/(?:entrar|criar-conta|confirmar-email|recuperar-senha|redefinir-senha|minha-conta|auth)(?:\/|$)/.test(
      pathname,
    );

  return (
    <QueryClientProvider client={queryClient}>
      <AccountCache />
      <RedeemProvider>
        {!isAdminPage ? (
          <>
            <a
              href="#page-main"
              className="fixed left-4 top-4 z-[100] -translate-y-[200%] rounded-full bg-primary px-4 py-3 text-sm font-bold text-primary-foreground focus-visible:translate-y-0"
            >
              Pular para o conteúdo principal
            </a>
            <GlobalHeader />
            <div
              id="page-main"
              tabIndex={-1}
              className="min-h-[calc(100dvh-var(--site-header-height)-var(--site-mobile-nav-height)-env(safe-area-inset-bottom))] pb-[calc(var(--site-mobile-nav-height)_+_env(safe-area-inset-bottom))] lg:pb-0"
            >
              {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
              <Outlet />
            </div>
            <MobileSiteNavigation />
          </>
        ) : (
          /* Admin remains on its existing independent shell. */
          <Outlet />
        )}
        {/* Topo: evita cobrir botões de ação (footers de modal / bottom-sheet). */}
        <Toaster
          position="top-center"
          offset={
            isAdminPage
              ? "calc(var(--header-h) + 0.75rem)"
              : "calc(var(--site-header-height) + 0.75rem)"
          }
        />
        {/* Banner provisório: controla apenas preferências locais, sem carregar rastreadores. */}
        {!isAdminPage ? <CookieBanner inline={accountPage} /> : null}
      </RedeemProvider>
    </QueryClientProvider>
  );
}
