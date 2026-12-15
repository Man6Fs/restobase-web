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
import { useRouter } from "next/navigation";
import { fetchAuthMe, logoutRequest } from "../services/authService";
import type { ApiSessionItem, AuthUser, NavModule } from "../types";
import { hasPermission } from "../utils/permissions";

interface AuthContextValue {
  user: AuthUser | null;
  modules: NavModule[];
  session: ApiSessionItem | null;
  loading: boolean;
  can: (permission: string) => boolean;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
  redirectOnUnauthorized?: boolean;
}

export function AuthProvider({
  children,
  redirectOnUnauthorized = true,
}: AuthProviderProps) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [modules, setModules] = useState<NavModule[]>([]);
  const [session, setSession] = useState<ApiSessionItem | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshSession = useCallback(async () => {
    try {
      const response = await fetchAuthMe();
      setUser(response.data.user);
      setModules(response.data.modules);
      setSession(response.data.session);
    } catch {
      setUser(null);
      setModules([]);
      setSession(null);

      if (redirectOnUnauthorized) {
        router.replace("/login");
      }
    } finally {
      setLoading(false);
    }
  }, [redirectOnUnauthorized, router]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialSession(): Promise<void> {
      try {
        const response = await fetchAuthMe();
        if (cancelled) {
          return;
        }
        setUser(response.data.user);
        setModules(response.data.modules);
        setSession(response.data.session);
      } catch {
        if (cancelled) {
          return;
        }
        setUser(null);
        setModules([]);
        setSession(null);

        if (redirectOnUnauthorized) {
          router.replace("/login");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadInitialSession();

    return () => {
      cancelled = true;
    };
  }, [redirectOnUnauthorized, router]);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      setUser(null);
      setModules([]);
      setSession(null);
      router.replace("/login");
    }
  }, [router]);

  const can = useCallback(
    (permission: string): boolean => hasPermission(user, permission),
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      modules,
      session,
      loading,
      can,
      refreshSession,
      logout,
    }),
    [user, modules, session, loading, can, refreshSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe utilizarse dentro de AuthProvider.");
  }

  return context;
}
