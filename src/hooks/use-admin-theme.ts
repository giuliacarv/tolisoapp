import { useCallback, useEffect, useState } from "react";
import { migrateLegacyStorageKeys } from "@/lib/legacy-storage-migration";

export type AdminTheme = "light" | "dark";

const STORAGE_KEY = "pescaoferta-admin-theme";
const SYNC_EVENT = "pescaoferta-admin-theme-change";

function readInitialClientTheme(): AdminTheme {
  if (typeof window === "undefined") return "light";
  try {
    migrateLegacyStorageKeys();
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "dark" || stored === "light") return stored;
    if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) return "dark";
  } catch {
    // storage indisponível
  }
  return "light";
}

export function useAdminTheme() {
  const [theme, setThemeState] = useState<AdminTheme>("light");

  useEffect(() => {
    const initial = readInitialClientTheme();
    setThemeState(initial);
    document.documentElement.dataset.adminTheme = initial;

    const onSync = (event: Event) => {
      const next = (event as CustomEvent<AdminTheme>).detail;
      if (next === "dark" || next === "light") {
        setThemeState(next);
        document.documentElement.dataset.adminTheme = next;
      }
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && (event.newValue === "dark" || event.newValue === "light")) {
        setThemeState(event.newValue);
        document.documentElement.dataset.adminTheme = event.newValue;
      }
    };

    window.addEventListener(SYNC_EVENT, onSync);
    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener(SYNC_EVENT, onSync);
      window.removeEventListener("storage", onStorage);
      delete document.documentElement.dataset.adminTheme;
    };
  }, []);

  const setTheme = useCallback((next: AdminTheme) => {
    setThemeState(next);
    if (typeof document !== "undefined") {
      document.documentElement.dataset.adminTheme = next;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      window.dispatchEvent(new CustomEvent<AdminTheme>(SYNC_EVENT, { detail: next }));
    } catch {
      // storage indisponível
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [setTheme, theme]);

  return { theme, setTheme, toggleTheme };
}
