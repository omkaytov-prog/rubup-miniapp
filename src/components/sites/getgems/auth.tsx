"use client";

/**
 * Demo-only auth for the local getgems clone.
 *
 * This deliberately collects NO credentials: there is no password or code
 * field, nothing is sent anywhere, and "logging in" only flips a cosmetic flag
 * stored in localStorage. Real Telegram authorization happens on the genuine
 * getgems.io, which the modal links to. This keeps the clone a study copy and
 * never a credential-collecting imitation.
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type DemoUser = { name: string; address: string };

type AuthState = {
  user: DemoUser | null;
  loginOpen: boolean;
  openLogin: () => void;
  closeLogin: () => void;
  loginDemo: () => void;
  logout: () => void;
};

const DEMO_USER: DemoUser = { name: "Demo User", address: "UQDemo000000000000000000000000000000000jZsL" };
const KEY = "gg-clone-demo-auth";

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DemoUser | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);

  useEffect(() => {
    // Read the cosmetic flag after hydration (localStorage is client-only).
    const t = setTimeout(() => {
      try {
        if (localStorage.getItem(KEY) === "1") setUser(DEMO_USER);
      } catch {
        /* storage may be unavailable */
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loginOpen,
      openLogin: () => setLoginOpen(true),
      closeLogin: () => setLoginOpen(false),
      loginDemo: () => {
        setUser(DEMO_USER);
        setLoginOpen(false);
        try {
          localStorage.setItem(KEY, "1");
        } catch {
          /* ignore */
        }
      },
      logout: () => {
        setUser(null);
        try {
          localStorage.removeItem(KEY);
        } catch {
          /* ignore */
        }
      },
    }),
    [user, loginOpen],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
