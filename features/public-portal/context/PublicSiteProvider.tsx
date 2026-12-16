"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { fetchPublicSiteConfig } from "../services/publicPortalService";
import type { PublicSiteConfig } from "../types";

interface PublicSiteContextValue {
  config: PublicSiteConfig | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

const PublicSiteContext = createContext<PublicSiteContextValue | null>(null);

export function PublicSiteProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<PublicSiteConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const retry = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadConfig(): Promise<void> {
      try {
        const response = await fetchPublicSiteConfig();
        if (cancelled) {
          return;
        }
        setConfig(response.data);
        setError(null);
      } catch {
        if (!cancelled) {
          setError(
            "No pudimos cargar la información del restaurante. Verifica tu conexión e intenta nuevamente.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadConfig();

    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const value = useMemo<PublicSiteContextValue>(
    () => ({ config, loading, error, retry }),
    [config, loading, error, retry],
  );

  return (
    <PublicSiteContext.Provider value={value}>
      {children}
    </PublicSiteContext.Provider>
  );
}

export function usePublicSite(): PublicSiteContextValue {
  const context = useContext(PublicSiteContext);
  if (!context) {
    throw new Error(
      "usePublicSite debe utilizarse dentro de PublicSiteProvider.",
    );
  }

  return context;
}
