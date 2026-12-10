"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, tokenStore } from "@/lib/api";
import type { User } from "@/lib/types";

type RegisterPayload = {
  name: string;
  email: string;
  phone: string;
  password: string;
  password_confirmation: string;
};

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (login: string, password: string, remember: boolean) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Saat aplikasi dibuka, cek apakah token tersimpan masih valid
  useEffect(() => {
    const init = async () => {
      if (tokenStore.get()) {
        try {
          const res = await api<{ user: User }>("/me");
          setUser(res.user);
        } catch {
          tokenStore.clear();
        }
      }
      setLoading(false);
    };
    init();
  }, []);

  const login = useCallback(async (login: string, password: string, remember: boolean) => {
    const res = await api<{ user: User; token: string }>("/login", {
      method: "POST",
      body: { login, password },
    });
    tokenStore.set(res.token, remember);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const res = await api<{ user: User; token: string }>("/register", {
      method: "POST",
      body: payload,
    });
    tokenStore.set(res.token, true);
    setUser(res.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api("/logout", { method: "POST" });
    } catch {
      // abaikan: token mungkin sudah tidak valid
    }
    tokenStore.clear();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipakai di dalam <AuthProvider>");
  return ctx;
}
