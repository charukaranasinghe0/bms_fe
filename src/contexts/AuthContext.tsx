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
import type { User } from "@/interfaces/user";
import api, { setAccessToken } from "@/services/axios";

type AuthContextValue = {
  user: User | null;
  token: string | null;
  ready: boolean;
  login: (username: string, password: string) => Promise<void>;
  setUser: (user: User | null) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const TOKEN_KEY = "bakery_access_token";
const USER_KEY  = "bakery_user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUserState] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // Restore from localStorage on mount
  useEffect(() => {
    // localStorage is only available client-side
    if (typeof window === "undefined") {
      setReady(true);
      return;
    }
    try {
      const storedToken = localStorage.getItem(TOKEN_KEY);
      const storedUser  = localStorage.getItem(USER_KEY);
      if (storedToken && storedUser) {
        const parsed = JSON.parse(storedUser) as User;
        setAccessToken(storedToken);
        setToken(storedToken);
        setUserState(parsed);
      }
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } finally {
      setReady(true);
    }
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const res = await api.post<{ accessToken: string; user: { id: string; username: string; role: string } }>(
      "/auth/login",
      { username, password }
    );
    const { accessToken, user: userData } = res.data;
    const authUser: User = {
      id: userData.id,
      name: userData.username,
      role: userData.role as User["role"],
      email: undefined,
      profilePic: null,
    };
    setAccessToken(accessToken);
    setToken(accessToken);
    setUserState(authUser);
    localStorage.setItem(TOKEN_KEY, accessToken);
    localStorage.setItem(USER_KEY, JSON.stringify(authUser));
  }, []);

  const setUser = useCallback((u: User | null) => {
    setUserState(u);
    if (u) localStorage.setItem(USER_KEY, JSON.stringify(u));
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // ignore — clear local state regardless
    }
    setAccessToken(null);
    setToken(null);
    setUserState(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    router.push("/auth");
  }, [router]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, token, ready, login, setUser, logout }),
    [user, token, ready, login, setUser, logout]
  );

  // Always render children — let each page/component handle the loading state
  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
