import { Moon, Sun } from "lucide-react";

import { useSiteTheme } from "@/hooks/use-site-theme";

export function SiteThemeToggle() {
  const { theme, toggleTheme } = useSiteTheme();
  const isDark = theme === "dark";
  const Icon = isDark ? Sun : Moon;

  return (
    <div className="theme-solaris fixed bottom-[calc(var(--site-mobile-nav-height)_+_env(safe-area-inset-bottom)_+_1rem)] left-4 z-40 md:bottom-5 sm:left-5">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? "Ativar modo claro" : "Ativar modo escuro"}
        aria-pressed={isDark}
        title={isDark ? "Ativar modo claro" : "Ativar modo escuro"}
        className="grid size-11 place-items-center rounded-full border border-border bg-card/95 text-foreground shadow-float backdrop-blur transition hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:size-12"
      >
        <Icon className="size-5" strokeWidth={2} aria-hidden />
      </button>
    </div>
  );
}
