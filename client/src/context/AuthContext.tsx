import { queryClient } from "@/lib/queryClient";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import * as authApi from "@/lib/auth";

type User = {
  id: string;
  email: string;
  createdAt: string | Date;
};

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  register: (email: string, password: string) => Promise<User>;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<User | null>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const [connection, setConnection] = useState<"checking" | "ready" | "offline">("checking");
  const [attempt, setAttempt] = useState(0);

  const refresh = async () => {
    try {
      const me = await authApi.getCurrentUser();
      setUser(me);
      return me;
    } catch {
      setUser(null);
      return null;
    }
  };

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const me = await authApi.getCurrentUser();
        if (mounted) {
          setUser(me);
          setConnection("ready");
        }
      } catch {
        if (mounted) setConnection("offline");
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [attempt]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      refresh,
      register: async (email, password) => {
        setLoading(true);
        try {
          const u = await authApi.register(email, password);
          setUser(u);
          return u;
        } finally {
          setLoading(false);
        }
      },
      login: async (email, password) => {
        setLoading(true);
        try {
          const u = await authApi.login(email, password);
          setUser(u);
          return u;
        } finally {
          setLoading(false);
        }
      },
      logout: async () => {
        setLoading(true);
        try {
          await authApi.logout();
          queryClient.clear();
          setUser(null);
        } finally {
          setLoading(false);
        }
      },
    }),
    [user, loading]
  );

  if (connection !== "ready") {
    const checking = connection === "checking";
    return (
      <main className="grid min-h-[100dvh] place-items-center bg-black p-6 text-white">
        <section className="max-w-sm" aria-live="polite">
          <p className="mb-3 text-xs font-bold tracking-widest text-orange-400">DRD FITNESS</p>
          <h1 className="text-2xl font-bold">
            {checking ? "Connecting…" : "Account service unavailable"}
          </h1>
          {!checking && <>
            <p className="my-4 text-zinc-300">We couldn’t reach the server. Signing in and creating an account are temporarily unavailable.</p>
            <button className="w-full rounded-xl bg-orange-500 py-3 font-semibold text-black"
              onClick={() => {
                setLoading(true);
                setConnection("checking");
                setAttempt(n => n + 1);
              }}>Try again</button>
          </>}
        </section>
      </main>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
