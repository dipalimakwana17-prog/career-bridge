import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { authService } from "@/lib/api/services";
import type { User } from "@/lib/api/types";

interface AuthCtx {
  user: User | null;
  ready: boolean;
  setSession: (token: string, user: User) => void;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const account = await authService.me();
        if (active) setUser(account);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setReady(true);
      }
    };
    void load();

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        if (active) {
          setUser(null);
          setReady(true);
        }
        return;
      }
      if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        window.setTimeout(() => {
          if (!active) return;
          authService.me().then((account) => {
            if (active) setUser(account);
          }).catch(() => {
            if (active) setUser(null);
          });
        }, 0);
      }
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  return (
    <Ctx.Provider
      value={{
        user,
        ready,
        setSession: (_token, account) => setUser(account),
        logout: async () => {
          const { error } = await supabase.auth.signOut();
          if (error) throw new Error(error.message);
          setUser(null);
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth must be used within AuthProvider");
  return c;
}

export const dashboardPath = (role: User["role"]) =>
  role === "candidate" ? "/candidate" : role === "recruiter" ? "/recruiter" : "/admin";
