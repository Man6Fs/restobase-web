"use client";

import {
  createContext,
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
}

const PublicSiteContext = createContext<PublicSiteContextValue | null>(null);

export function PublicSiteProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<PublicSiteConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
          setError("No se pudo cargar la información del restaurante.");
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
  }, []);

  const value = useMemo<PublicSiteContextValue>(
    () => ({ config, loading, error }),
    [config, loading, error],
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
